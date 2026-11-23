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

    # AWS Bedrock
    AWS_REGION: str = "ap-south-1"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    BEDROCK_MODEL_ID: str = "anthropic.claude-3-sonnet-20240229-v1:0"

    # Backend API
    BACKEND_API_URL: str = "http://localhost:3000"
    BACKEND_API_KEY: str = ""

    # AI Config
    MAX_TOKENS: int = 2048
    TEMPERATURE: float = 0.3
    CONFIDENCE_THRESHOLD: float = 0.7

    # RAG Config
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200
    TOP_K_RESULTS: int = 5

    @property
    def database_url(self) -> str:
        return f"postgresql://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
