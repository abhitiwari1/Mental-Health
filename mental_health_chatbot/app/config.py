# app/config.py
import os
from pydantic_settings import BaseSettings
from typing import Optional, List

class Settings(BaseSettings):
    # Server settings
    app_name: str = "Mental Health Chatbot API"
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False
    
    # File paths
    base_dir: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_dir: str = os.path.join(base_dir, "data")
    models_dir: str = os.path.join(base_dir, "models")
    
    # Model settings
    sbert_model: str = "all-MiniLM-L6-v2"
    similarity_threshold: float = 0.55
    top_k_retrieval: int = 3
    
    # Database - MongoDB
    mongodb_url: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "mental_health_chatbot"
    mongodb_collection: str = "chat_sessions"
    
    # Authentication
    secret_key: str = "your-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # CORS - Fixed: Added localhost:3001 and other common ports
    cors_origins: List[str] = [
        "http://localhost:3000", 
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ]
    
    class Config:
        env_file = ".env"

settings = Settings()