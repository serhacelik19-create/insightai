import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
    OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
    OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "qwen/qwen3-next-80b-a3b-instruct:free")
    SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-key-change-me-in-production")
    ALGORITHM = "HS256"
    DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://localhost/insightai_db")
    COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
    COOKIE_SAMESITE = os.getenv("COOKIE_SAMESITE", "lax")
    CORS_ORIGINS = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",") if origin.strip()]
    ACCESS_TOKEN_EXPIRE_HOURS = int(os.getenv("ACCESS_TOKEN_EXPIRE_HOURS", "24"))

    @property
    def has_openrouter(self) -> bool:
        return bool(self.OPENROUTER_API_KEY and not self.OPENROUTER_API_KEY.startswith("your_"))

    @property
    def has_gemini(self) -> bool:
        return bool(self.GEMINI_API_KEY and not self.GEMINI_API_KEY.startswith("your_"))

    @property
    def has_ai_key(self) -> bool:
        return self.has_openrouter or self.has_gemini

settings = Settings()
