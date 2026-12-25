from enum import Enum

class ResponseSignal(Enum):
    FILE_VALIDATED_SUCCESS = "file_validated_success"
    FILE_TYPE_NOT_SUPPORTED = "file_type_not_supported"
    FILE_SIZE_EXCEEDED = "file_size_exceeded"
    FILE_UPLOAD_SUCCESS = "file_upload_success"
    FILE_UPLOAD_FAILED = "file_upload_failed"
    FILE_NOT_FOUND = "file_not_found"
    NO_FIELS_ERROR  = "not_found_files"
    NO_FILE_FOUND_FOR_THIS_ID = "no_file_found_for_this_id"

    PROCESSING_SUCCESS  = "Processing_success"
    PROCESSING_FAILED  = "Processing_failed"
    FILE_NOT_UTF8 = "file_not_utf8"
    FILE_HAS_NO_TEXT = "file_has_no_text"
    
    PROJECT_NOT_FOUND = "project_not_found"
    INSERT_INTO_VECTOR_DB_ERROR = "insert_into_vector_db_error"
    INSERT_INTO_VECTOR_DB_SUCCESS = "insert_into_vector_db_success"
    VECTOR_DB_COLLECTION_RETRIVED = "vector_db_collection_retrieved"
    VECTOR_DB_SEARCH_ERROR = "vector_db_search_error"
    VECTOR_DB_SEARCH_SUCCESS = "vector_db_search_success"
    
    RAG_ANSWER_ERROR = "rag_answer_error" 
    RAG_ANSWER_SUCCESS = "rag_answer_success" 
