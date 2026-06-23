"""
config.py — Application settings via pydantic-settings
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    app_name: str = "Passyo"
    app_env: str = "development"
    debug: bool = True

    # Security
    secret_key: str = "dev-secret-key-change-in-production-32chars!!"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    # Database
    database_url: str = "sqlite+aiosqlite:///./passyo.db"

    # Email (FastMail)
    mail_username: str = "lyna.larinouna@ensia.edu.dz"
    mail_password: str = "paulocoelho2026"
    mail_from: str = "no-reply@passyo.dz"
    mail_server: str = "smtp.gmail.com"
    mail_port: int = 587
    mail_tls: bool = True
    mail_ssl: bool = False
    mail_from_name: str = "Passyo"

    # Frontend
    frontend_url: str = "http://localhost:3000"

    # HuggingFace RAG
    hf_token: str = ""
    hf_space_id: str = "lyyyyyyyyyyyynnnnnn/patio"

    # Smart Estimator microservice
    estimator_url: str = "http://127.0.0.1:8002"

    # Rate limits
    rate_limit_auth: str = "5/minute"
    rate_limit_api: str = "100/minute"

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def is_development(self) -> bool:
        return self.app_env != "production"

    @property
    def cors_origins(self) -> list[str]:
        origins = [self.frontend_url, "http://localhost:3000", "http://localhost:3001"]
        if self.is_production:
            return [self.frontend_url]
        origins.append("*")
        return origins


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
