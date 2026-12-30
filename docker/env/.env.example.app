APP_NAME="mini-RAG"
APP_VERSION="0.1"
APP_ENV="development"

FILE_ALLOWED_TYPES=["text/plain", "application/pdf"]
FILE_MAX_SIZE=50
FILE_DEFAULT_CHUNK_SIZE=512000

MONGODB_URL="mongodb://admin:admin@localhost:27017/"
MONGODB_DATABASE="mini-rag"

GENERATION_BACKEND="COHERE"
EMBEDDING_BACKEND="COHERE"

OPEN_AI_KEY=""
OPEND_AI_URL=
COHERE_API_KEY=""

GENERATION_MODEL_ID="command-r7b-12-2024"
EMBEDDING_MODEL_ID="embed-v5.0-fast"
EMBEDDING_MODEL_SIZE=512

INPUT_DEFAULT_MAX_CHARACTERS=1024
GENERATION_DEFAULT_MAX_TOKENS=200
GENERATION_DEFAULT_TEMPERATURE=0.1


# ================ Vector DB Config ======================= #
VECTOR_DB_BACKEND_LITREAL=["QDRANT", "PGVECTOR"]
VECTOR_DB_BACKEND="QDRANT"
VECTOR_DB_NAME="qdrant_db"
VECTOR_DB_URL="http://qdrant:6333"
VECTOR_DB_DISTANCE_METHOD="cosine"
VECTOR_DB_PGVECTOR_INDEX_THRESHOLD=100

# ================= Template config ============= #
PRIMARY_LANG="en"
DEFAULT_LANG="en"

# =================== postgres =================== #

POSTGRES_USERNAME=postgres
POSTGRES_PASSWORD=change_me
POSTGRES_HOST=pgvector
POSTGRES_PORT=5432
POSTGRES_MAIN_DATABASE=minirag

# =================== auth =================== #

# Generate with: python -c "import secrets; print(secrets.token_hex(32))"
SECRET_KEY=
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_MINUTES=60
# The session cookie. false for http, as on your own machine. true on a real server
COOKIE_SECURE=false

# Codes sent by email to verify an account or reset a password
OTP_EXPIRE_MINUTES=5
OTP_LENGTH=6
OTP_MAX_ATTEMPTS=5
OTP_RESEND_SECONDS=60

# =================== email =================== #

# These values are for Mailpit, which shows every email at http://localhost:8025
SMTP_HOST=mailpit
SMTP_PORT=1025
SMTP_USERNAME=
SMTP_PASSWORD=
# true for a real provider, usually on port 587
SMTP_STARTTLS=false
MAIL_FROM=no-reply@minirag.local
