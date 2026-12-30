from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # App
    APP_NAME: str = "BNF Helpdesk AI Engine"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Database (for vector store)
    DB_HOST: str = "localhost"
    DB_PORT: int = 5432
    DB_NAME: str = "bnf_helpdesk"
    DB_USER: str = "postgres"
    DB_PASSWORD: str = "postgres"
    DB_SSL: bool = False

    # AWS Bedrock
    AWS_REGION: str = "ap-south-1"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_SESSION_TOKEN: str = ""  # Required for temporary credentials (ASIA...)

    # Model Configuration
    # Development: Use Nova Micro (cheap, high RPM, supports tools)
    # Production: Use Claude Haiku/Sonnet (better reasoning)
    BEDROCK_MODEL_ID: str = "in.anthropic.claude-haiku-4-5-20251001-v1:0"

    # Available models (for reference):
    # - apac.amazon.nova-micro-v1:0  (Dev: cheapest, ~100 RPM, tools ✓)
    # - apac.amazon.nova-lite-v1:0   (Dev: cheap, ~50 RPM, tools ✓)
    # - apac.amazon.nova-pro-v1:0    (Prod: capable, ~20 RPM, tools ✓)
    # - in.anthropic.claude-haiku-4-5-20251001-v1:0  (Prod: best reasoning, 10 RPM)

    # Backend API
    BACKEND_API_URL: str = "http://localhost:3000"
    BACKEND_API_KEY: str = ""

    # LLM Settings
    MAX_TOKENS: int = 4096
    TEMPERATURE: float = 0.3
    LLM_TIMEOUT_SECONDS: int = 30
    LLM_MAX_RETRIES: int = 3
    LLM_MAX_CONCURRENT: int = 5  # Max concurrent requests (keep below RPM quota)
    LLM_THREAD_POOL_SIZE: int = 10  # Thread pool for sync->async bridge

    # AI Config
    CONFIDENCE_THRESHOLD: float = 0.7

    # RAG Config
    CHUNK_SIZE: int = 800
    CHUNK_OVERLAP: int = 150
    TOP_K_RESULTS: int = 5
    MIN_SIMILARITY_SCORE: float = 0.3  # Lowered from 0.5 - too strict was filtering out relevant results

    # Embedding Model
    EMBEDDING_MODEL_ID: str = "amazon.titan-embed-text-v2:0"
    EMBEDDING_DIMENSION: int = 1024
    EMBEDDING_MAX_INPUT_TOKENS: int = 8000

    # Reranker (Cohere Rerank - only available in us-east-1)
    RERANKER_ENABLED: bool = True
    RERANKER_MODEL_ID: str = "cohere.rerank-v3-5:0"
    RERANKER_REGION: str = "us-east-1"
    RERANKER_TOP_N: int = 5
    RERANKER_CANDIDATES: int = 15  # Get more candidates from vector search for reranking

    # Prompts
    PROMPT_VERSION: str = "1.0.0"
    PROMPT_DIR: str = "app/prompts"

    # Feature Flags
    AI_ENABLED: bool = True
    RAG_ENABLED: bool = True
    TOOLS_ENABLED: bool = True

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # Worker
    WORKER_STREAM_NAME: str = "knowledge:embedding:jobs"
    WORKER_CONSUMER_GROUP: str = "ai-engine-workers"
    WORKER_BLOCK_TIMEOUT: int = 5000  # ms
    WORKER_MAX_RETRIES: int = 3

    # Status Pub/Sub
    STATUS_CHANNEL_PREFIX: str = "knowledge:document:status"

    @property
    def database_url(self) -> str:
        url = f"postgresql://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
        if self.DB_SSL:
            url += "?sslmode=require"
        return url

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
