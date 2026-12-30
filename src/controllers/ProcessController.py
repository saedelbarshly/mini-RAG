from .BaseController import BaseController
from .ProjectController import ProjectController
import logging
import os
from langchain_community.document_loaders import TextLoader
from langchain_community.document_loaders import PyMuPDFLoader
from models import ProcessEnum, ResponseSignal
from typing import List
from dataclasses import dataclass

logger = logging.getLogger("uvicorn.error")

@dataclass
class Document:
    page_content: str
    metadata: dict
class ProcessController(BaseController):
    
    def __init__(self, project_id: int):
        super().__init__()
        
        self.project_id = project_id
        self.project_path = ProjectController().get_porject_path(project_id=project_id)
        
    
    def get_file_extension(self,file_id: str):
        return os.path.splitext(file_id)[-1].lower()
    
    def get_file_path(self, file_id: str):
        return os.path.join(
            self.project_path,
            file_id
        )

    def is_file_exists(self, file_id: str):
        return os.path.isfile(self.get_file_path(file_id=file_id))

    def get_file_loader(self, file_id: str):

        file_ext = self.get_file_extension(file_id=file_id)
        file_path = self.get_file_path(file_id=file_id)
        
        if not os.path.exists(file_path):
            return None

        if file_ext == ProcessEnum.TXT.value:
            # "-sig" also accepts the mark that Notepad can put at the start of a UTF-8 file
            return TextLoader(file_path, encoding="utf-8-sig")
        
        if file_ext == ProcessEnum.PDF.value:
            return PyMuPDFLoader(file_path)   
        
        return None
    
    def get_file_content(self, file_id: str):
        loader = self.get_file_loader(file_id=file_id)
        if loader:
            return loader.load()

        return None


    def read_chunks(self, file_id: str, chunk_size: int=100, chunk_overlap: int=20) -> tuple[List[Document], ResponseSignal | None]:
        """
        Read a file and split it into chunks.

        Returns the chunks, or no chunks and the reason. Slow for a long file, so
        call it from a thread.
        """
        try:
            file_content = self.get_file_content(file_id=file_id)
        except Exception as error:
            # TextLoader hides the decoding error inside another one.
            if isinstance(error.__cause__, UnicodeDecodeError):
                return [], ResponseSignal.FILE_NOT_UTF8
            logger.exception(f"Could not read file: {file_id}")
            return [], ResponseSignal.PROCESSING_FAILED

        if file_content is None:
            return [], ResponseSignal.FILE_NOT_FOUND

        chunks = self.process_file_content(
            file_content=file_content,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap
        )
        if not chunks:
            return [], ResponseSignal.FILE_HAS_NO_TEXT

        return chunks, None


    def process_file_content(self, file_content: list, chunk_size: int=100, chunk_overlap: int=20):
        
        file_content_texts = [
            rec.page_content
            for rec in file_content
        ]
        
        file_content_metadata = [
            rec.metadata
            for rec in file_content
        ]
        
        
        chunks = self.process_simpler_splitter(
            texts=file_content_texts,
            metadata=file_content_metadata,
            chunk_size=chunk_size
        )
        
        return chunks
    
    def process_simpler_splitter(self, texts: List[str], metadata: list[dict], chunk_size: int, splitter_tag: str="\n"):
        # Some PDFs contain a zero character, which Postgres can not store.
        full_text = " ".join(texts).replace("\x00", "")
        lines = [doc.strip() for doc in full_text.split(splitter_tag) if len(doc.strip()) > 1]
        
        chunks = []
        current_chunk = ""
        
        for line in lines:
            current_chunk += line + splitter_tag
            if len(current_chunk) >= chunk_size:
                chunks.append(Document(
                    page_content=current_chunk.strip(),
                    metadata={}
                ))
                
                current_chunk = ""
                
        
        # what is left after the last full chunk, if anything
        if current_chunk:
            chunks.append(Document(
                page_content=current_chunk.strip(),
                metadata={}
            ))
        
        return chunks