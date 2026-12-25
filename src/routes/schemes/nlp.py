from pydantic import BaseModel, Field
from typing import Optional


class PushRequest(BaseModel):
    do_reset: Optional[int] = 0            # ignored with file_id, it would remove the other files
    file_id: Optional[str] = None          # index only this file, in steps
    page: int = Field(default=1, ge=1, le=1_000_000)    # with file_id: where to go on, from next_page


class SearchRequest(BaseModel):
    text: str
    limit: Optional[int] = 5