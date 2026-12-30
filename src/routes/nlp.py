from fastapi import FastAPI, APIRouter, Depends, status, Request
from fastapi.responses import JSONResponse
from .schemes.nlp import PushRequest, SearchRequest
from .dependencies import get_current_project, get_current_user
from models.db_schemes import Project
from models.AssetModel import AssetModel
from models.ChunkModel import ChunkModel
from controllers import NLPController
from models import AssetStatus, AssetType, ResponseSignal
import logging
import json
from tqdm.auto import tqdm


logger = logging.getLogger("uvicorn.error")

INDEX_PAGE_SIZE = 96      # the most texts Cohere embeds in one call
INDEX_PAGES_PER_STEP = 5  # one file is indexed over several requests, so none takes minutes

nlp_router = APIRouter(
    prefix="/api/v1/nlp",
    tags=["api_v1", "nlp"],
    dependencies=[Depends(get_current_user)]
)

@nlp_router.post("/index/push/{project_id}")
async def index_project(request: Request, project_id: int, push_request: PushRequest, project: Project = Depends(get_current_project)):
    """
    Make processed files searchable.

    Without file_id, all of the project at once. With file_id, one step of that
    file: send next_page from the answer back as page, until it is null.
    """
    chunk_model = await ChunkModel.create_instance(
        db_client=request.app.state.db_client
    )

    asset_model = await AssetModel.creat_instance(
        db_client=request.app.state.db_client
    )

    asset = None
    if push_request.file_id:
        asset = await asset_model.get_project_file(
            asset_project_id=project.id,
            file_id=push_request.file_id
        )
        if asset is None:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "signal": ResponseSignal.NO_FILE_FOUND_FOR_THIS_ID.value
                }
            )

    asset_id = asset.id if asset else None
    do_reset = push_request.do_reset if asset is None else 0

    nlp_controller = NLPController(
       vector_db_client=request.app.state.vector_db_client,
       generation_client=request.app.state.generation_client,
       embedding_client=request.app.state.embedding_client,
       template_parser=request.app.state.template_parser
    )
    
    # reset once before indexing, not on every page (that would wipe earlier pages)
    if do_reset:
        _ = await nlp_controller.reset_vector_db_collection(project_id=project.id)

    has_records = True
    page_no = push_request.page if asset else 1
    last_page = page_no + INDEX_PAGES_PER_STEP - 1 if asset else None
    inserted_item_count = 0
    idx = 0
    
    collection_name = nlp_controller.create_collection_name(project_id)
    _ = await request.app.state.vector_db_client.create_collection(
        collection_name=collection_name,
        embedding_size=request.app.state.embedding_client.embedding_size,
        do_reset=do_reset
    )

    # setup batching and progress bar
    total_chunks_count = await chunk_model.get_total_chunk_count(project_id=project_id, asset_id=asset_id)

    if asset and total_chunks_count == 0:
        # it has to be processed first
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={
                "signal": ResponseSignal.INSERT_INTO_VECTOR_DB_ERROR.value
            }
        )

    pbar = tqdm(total=total_chunks_count, desc="vector indexing", position=0)


    while has_records and (last_page is None or page_no <= last_page):
        page_chunks = await chunk_model.get_project_chunk(
            project_id=project.id,
            page_no=page_no,
            page_size=INDEX_PAGE_SIZE,
            asset_id=asset_id
        )
        if len(page_chunks):
            page_no +=1
            
        if not page_chunks or len(page_chunks) == 0:
            has_records = False
            break
        
        chunks_ids = [c.id for c in page_chunks]
        idx += len(page_chunks)
        
        try:
            is_inserted = await nlp_controller.index_into_vector_db(
                project=project,
                chunks=page_chunks,
                do_reset=False,
                chunks_ids=chunks_ids
            )
        except Exception:
            # For example a missing API key, or a rate limit. The log has the details.
            logger.exception(f"Could not index project {project_id}")
            is_inserted = False

        if not is_inserted:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "signal": ResponseSignal.INSERT_INTO_VECTOR_DB_ERROR.value
                }
            )
            
        pbar.update(len(page_chunks))
        inserted_item_count += len(page_chunks)

    is_finished = asset is None or (page_no - 1) * INDEX_PAGE_SIZE >= total_chunks_count

    if is_finished:
        if asset:
            indexed_ids = [asset.id]
        else:
            project_files = await asset_model.get_all_project_assets(
                asset_project_id=project.id,
                asset_type=AssetType.FILE.value
            )
            # The others have no chunks, so there was nothing to index.
            indexed_ids = [
                record.id for record in project_files
                if (record.asset_config or {}).get("status") == AssetStatus.READ.value
            ]
        await asset_model.update_config(asset_ids=indexed_ids, status=AssetStatus.READY.value)

    return JSONResponse(
         content={
                "signal": ResponseSignal.INSERT_INTO_VECTOR_DB_SUCCESS.value,
                "inserted_item_count": inserted_item_count,
                "total_item_count": total_chunks_count,
                "next_page": None if is_finished else page_no
            }
    )
    

@nlp_router.get("/index/info/{project_id}")
async def index_info(request: Request, project: Project = Depends(get_current_project)):
    
    nlp_controller = NLPController(
       vector_db_client=request.app.state.vector_db_client,
       generation_client=request.app.state.generation_client,
       embedding_client=request.app.state.embedding_client,
       template_parser=request.app.state.template_parser
    )
    
    collection_info = await nlp_controller.get_vector_db_collection_info(
        project=project
    )
    
    return JSONResponse(
        content={
            "signal": ResponseSignal.VECTOR_DB_COLLECTION_RETRIVED.value,
            "collection_info": collection_info
        }
    )
    

@nlp_router.post("/index/search/{project_id}")
async def search_index(request: Request, search_request: SearchRequest, project: Project = Depends(get_current_project)):
    
    nlp_controller = NLPController(
       vector_db_client=request.app.state.vector_db_client,
       generation_client=request.app.state.generation_client,
       embedding_client=request.app.state.embedding_client,
       template_parser=request.app.state.template_parser
    )
    
    results = await nlp_controller.search_vector_db_collection(
        project=project, text=search_request.text, limit=search_request.limit
    )
    
    if not results:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={
                "signal": ResponseSignal.VECTOR_DB_SEARCH_ERROR.value
            }
        )
         
    return JSONResponse(
        content={
            "signal": ResponseSignal.VECTOR_DB_SEARCH_SUCCESS.value,
            "results": [ result.dict() for result in results]
        }
    )
    

@nlp_router.post("/index/answer/{project_id}")
async def answer_rag(request: Request, search_request: SearchRequest, project: Project = Depends(get_current_project)):
    
    nlp_controller = NLPController(
       vector_db_client=request.app.state.vector_db_client,
       generation_client=request.app.state.generation_client,
       embedding_client=request.app.state.embedding_client,
       template_parser=request.app.state.template_parser
    )
    
    answer, full_prompt, chat_history = await nlp_controller.answer_rag_question(
        project=project,
        query=search_request.text,
        limit=search_request.limit,
    )
    
    if not answer:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={
                "signal": ResponseSignal.RAG_ANSWER_ERROR.value
            }
        )
        
    return JSONResponse(
        content={
            "signal": ResponseSignal.VECTOR_DB_SEARCH_SUCCESS.value,
            "answer": answer,
            "chat_history": chat_history,
            "full_prompt": full_prompt,
        }
    )
