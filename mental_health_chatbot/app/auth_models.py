from pydantic import BaseModel, EmailStr, constr
from typing import Optional, List
from datetime import datetime

class UserCreate(BaseModel):
    email: EmailStr
    password: constr(max_length=72)  # optional: enforce bcrypt limit
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class TokenData(BaseModel):
    email: Optional[str] = None

# ----------------------------
# Thread and Message Models
# ----------------------------
class MessageCreate(BaseModel):
    content: str
    thread_id: Optional[str] = None  # If None, creates new thread

class MessageResponse(BaseModel):
    id: str
    thread_id: str
    content: str
    is_user: bool
    timestamp: datetime
    metadata: Optional[dict] = None

class ThreadCreate(BaseModel):
    title: Optional[str] = None
    metadata: Optional[dict] = None

class ThreadResponse(BaseModel):
    id: str
    user_id: str
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: int
    last_message: Optional[MessageResponse] = None
    metadata: Optional[dict] = None

class ThreadWithMessages(BaseModel):
    id: str
    user_id: str
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageResponse]
    metadata: Optional[dict] = None