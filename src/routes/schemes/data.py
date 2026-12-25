from pydantic import BaseModel
from typing import Optional

from models import AssetStatus


class ProcessRequest(BaseModel):
    file_id: str = None                    # the id that upload returns, or nothing for every file
    chunk_size: Optional[int] = 100
    overlap_size: Optional[int] = 20
    do_reset: Optional[int] = 0            # if i want reset the old chunks for the file


class FileResponse(BaseModel):
    id: str                                # the same id that upload returns
    name: str
    size: int
    status: AssetStatus
    error: Optional[str] = None            # a ResponseSignal, when the status is failed


class FilesResponse(BaseModel):
    project_id: int
    files: list[FileResponse]
