from fastapi import FastAPI, APIRouter, Depends, UploadFile, status, Request
from fastapi.responses import JSONResponse 
import os
from helpers.config import get_settings, Setting
from controllers import DataController, ProjectController, ProcessController, NLPController
import aiofiles
from models import AssetStatus, AssetType, ResponseSignal
from starlette.concurrency import run_in_threadpool
import logging

from models.db_schemes import DataChunk, Asset, Project, User
from .schemes.data import FileResponse, FilesResponse, ProcessRequest
from .dependencies import get_current_project, get_current_user, project_not_found_exception
from models.ProjectModel import ProjectModel
from models.ChunkModel import ChunkModel
from models.AssetModel import AssetModel


logger = logging.getLogger('uvicorn.error')


data_router = APIRouter(
    prefix="/api/v1/data",
    tags=["api_v1", "data"],
    dependencies=[Depends(get_current_user)]
)

@data_router.get("/files")
async def list_files(request: Request, current_user: User = Depends(get_current_user)) -> FilesResponse:
    """The user's project and its files, oldest first. Creates the project the first time."""

    project_model = await ProjectModel.create_instance(
        db_client=request.app.state.db_client
    )
    asset_model = await AssetModel.creat_instance(
        db_client=request.app.state.db_client
    )

    project = await project_model.get_or_create_own_project(owner_id=current_user.id)
    assets = await asset_model.get_all_project_assets(
        asset_project_id=project.id,
        asset_type=AssetType.FILE.value
    )

    return FilesResponse(
        project_id=project.id,
        files=[describe_file(asset) for asset in assets]
    )


def describe_file(asset: Asset) -> FileResponse:
    config = asset.asset_config or {}
    return FileResponse(
        id=str(asset.id),
        # Files uploaded before the name was kept: the stored name without its random start.
        name=config.get("name") or asset.asset_name.split("_", 1)[-1],
        size=asset.asset_size,
        status=config.get("status", AssetStatus.UPLOADED.value),
        error=config.get("error")
    )


@data_router.post("/upload/{project_id}")
async def uploadData(request: Request, project_id: int, file: UploadFile, app_setting: Setting = Depends(get_settings), current_user: User = Depends(get_current_user)):

    project_model = await ProjectModel.create_instance(
        db_client=request.app.state.db_client
    )

    project = await project_model.get_project_or_create_one(
        project_id=project_id,
        owner_id=current_user.id
    )

    if project is None:
        raise project_not_found_exception()

    data_controller = DataController()
    # validate the file properties
    is_valid, result_signal = data_controller.validate_uploaded_file(file=file)
 
    if not is_valid:
        return JSONResponse(
            status_code = status.HTTP_400_BAD_REQUEST,
            content = {
                "signal": result_signal
            }
        )

    project_dir_path = ProjectController().get_porject_path(project_id=project_id)    

    file_path, file_id = data_controller.generate_unique_filepath(
        orig_file_name=file.filename,
        project_id=project_id
    )

    try:
        async with aiofiles.open(file_path, "wb") as f:
            while chunk := await file.read(app_setting.FILE_DEFAULT_CHUNK_SIZE):
                await f.write(chunk)

    except Exception as e:

        logger.error(f"Error while uploading file: {e}")
        
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content = {
                "signal": ResponseSignal.FILE_UPLOAD_FAILED.value
            }
        )
        
    # store asset into database    
    asset_model  = await AssetModel.creat_instance(
        db_client=request.app.state.db_client
    )
    
    asset_resource = Asset(
        asset_project_id=project.id,
        asset_type=AssetType.FILE.value,
        asset_name=file_id,
        asset_size=os.path.getsize(file_path),
        asset_config={"name": file.filename, "status": AssetStatus.UPLOADED.value}
    )
    
    asset_record = await asset_model.create_asset(asset=asset_resource)

    return JSONResponse(
            content = {
                "signal": ResponseSignal.FILE_UPLOAD_SUCCESS.value,
                "file_id": str(asset_record.id),
            }
        )
    
    
@data_router.post("/process/{project_id}")
async def process_project(request: Request, project_id: int, process_request: ProcessRequest, project: Project = Depends(get_current_project)):
    
    chunk_size = process_request.chunk_size   
    chunk_overlap = process_request.overlap_size
    do_reset = process_request.do_reset

    asset_model  = await AssetModel.creat_instance(
        db_client=request.app.state.db_client
    )
    
    chunk_model = await ChunkModel.create_instance(
        db_client=request.app.state.db_client
    )

    nlp_controller = NLPController(
       vector_db_client=request.app.state.vector_db_client,
       generation_client=request.app.state.generation_client,
       embedding_client=request.app.state.embedding_client,
       template_parser=request.app.state.template_parser
    )

    project_file_ids = {}
    if process_request.file_id:
        asset_record = await asset_model.get_project_file(
            asset_project_id=project.id,
            file_id=process_request.file_id
        )
        if asset_record is None:
            return JSONResponse(
                status_code = status.HTTP_400_BAD_REQUEST,
                content = {
                    "signal": ResponseSignal.NO_FILE_FOUND_FOR_THIS_ID.value
                }
            )
            
        project_file_ids = {
            asset_record.id: asset_record.asset_name
        }
        
    else:
        project_files = await asset_model.get_all_project_assets(
            asset_project_id=project.id,
            asset_type=AssetType.FILE.value
        )
        
        project_file_ids = {
            record.id: record.asset_name
            for record in project_files
        }    
    
    if len(project_file_ids) == 0:
        return JSONResponse(
            status_code = status.HTTP_400_BAD_REQUEST,
            content = {
                "signal": ResponseSignal.NO_FIELS_ERROR.value
            }
        )
    
    process_controller = ProcessController(project_id=project_id)

    no_of_chunks = 0
    no_of_files = 0
    problem = None


    if do_reset == 1:
        collection_name = nlp_controller.create_collection_name(project_id=project_id)
        _ = await request.app.state.vector_db_client.delete_collection(collection_name=collection_name)
        
        deleted_count = await chunk_model.delete_chunks_by_project_id(
            project_id=project.id
        )
        logger.info(f"Deleted {deleted_count} chunks for project {project_id} before processing.")

        # The reset is for the whole project, so its other files have to be processed again too.
        all_files = await asset_model.get_all_project_assets(
            asset_project_id=project.id,
            asset_type=AssetType.FILE.value
        )
        await asset_model.update_config(
            asset_ids=[record.id for record in all_files],
            status=AssetStatus.UPLOADED.value,
            error=None
        )

    for asset_id, file_id in project_file_ids.items():

        # Already processed. Doing it again would add the same text twice.
        existing_chunks = await chunk_model.get_total_chunk_count(
            project_id=project.id,
            asset_id=asset_id
        )
        if existing_chunks > 0:
            no_of_chunks += existing_chunks
            no_of_files += 1
            continue

        file_chunks, problem_with_file = await run_in_threadpool(
            process_controller.read_chunks,
            file_id=file_id,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap
        )

        # One bad file does not stop the others.
        if problem_with_file:
            problem = problem_with_file
            logger.info(f"Could not process file {file_id}: {problem.value}")
            await asset_model.update_config(
                asset_ids=[asset_id],
                status=AssetStatus.FAILED.value,
                error=problem.value
            )
            continue

        file_chunks_records = [
            DataChunk(
                chunk_text=chunk.page_content,
                chunk_metadata=chunk.metadata ,
                chunk_order=i + 1,
                chunk_project_id=project.id,
                chunk_asset_id=asset_id
            )
            for i, chunk in enumerate(file_chunks)
        ]

        no_of_chunks += await chunk_model.insert_chunks(
            chunks=file_chunks_records
        )
        no_of_files += 1
        await asset_model.update_config(
            asset_ids=[asset_id],
            status=AssetStatus.READ.value,
            error=None
        )

    if no_of_files == 0 and problem:
        return JSONResponse(
            status_code = status.HTTP_400_BAD_REQUEST,
            content = {
                "signal": problem.value
            }
        )

    return JSONResponse(
        content = {
            "signal": ResponseSignal.PROCESSING_SUCCESS.value,
            "inserted_chunks": no_of_chunks,
            "proccessed_file" : no_of_files
        }
    )