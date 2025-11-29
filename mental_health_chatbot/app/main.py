# app/main.py (updated with authentication)
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
import uvicorn
import logging
from datetime import datetime
import asyncio

from .config import settings
from .models import mental_health_model
from .database import db_manager
from .utils import generate_response
from .auth_models import UserCreate, UserLogin, UserResponse, Token, MessageCreate, MessageResponse, ThreadCreate, ThreadResponse, ThreadWithMessages
from .auth_utils import get_password_hash, verify_password, create_access_token, verify_token

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware first, before any other middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],  # Allow all methods
    allow_headers=["*"],  # Allow all headers
)

app.add_middleware(TrustedHostMiddleware, allowed_hosts=["*"])

# Security
security = HTTPBearer()

# Dependency to get current user
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    email = verify_token(credentials.credentials)
    if email is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = db_manager.get_user_by_email(email)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user

# ----------------------------
# Models (existing + auth)
# ----------------------------

class ChatRequest(BaseModel):
    session_id: str
    user_text: str
    top_k: Optional[int] = None
    sim_threshold: Optional[float] = None

class ChatResponse(BaseModel):
    type: str
    answer: Optional[str]
    question: Optional[str]
    score: Optional[float]
    intent: Optional[str]
    intent_score: Optional[float]
    alternative_matches: Optional[int] = 0
    retrieval_matches: Optional[int] = 0
    suggestion: Optional[str] = None
    error: Optional[str] = None

class BatchChatRequest(BaseModel):
    requests: List[ChatRequest]

class BatchChatResponse(BaseModel):
    responses: List[ChatResponse]

# ----------------------------
# Authentication Routes
# ----------------------------

@app.post("/register", response_model=Token)
async def register(user_data: UserCreate):
    existing_user = db_manager.get_user_by_email(user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    user_dict = user_data.dict()
    # Use corrected password hashing
    user_dict["password"] = get_password_hash(user_data.password)
    user_dict["created_at"] = datetime.utcnow()

    user_id = db_manager.create_user(user_dict)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not create user"
        )

    access_token = create_access_token(data={"sub": user_data.email})

    user_response = UserResponse(
        id=user_id,
        email=user_data.email,
        full_name=user_data.full_name,
        created_at=user_dict["created_at"]
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=user_response
    )

@app.post("/login", response_model=Token)
async def login(login_data: UserLogin):
    user = db_manager.get_user_by_email(login_data.email)
    if not user or not verify_password(login_data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    access_token = create_access_token(data={"sub": login_data.email})

    user_response = UserResponse(
        id=str(user["_id"]),
        email=user["email"],
        full_name=user["full_name"],
        created_at=user["created_at"]
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=user_response
    )

@app.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=str(current_user["_id"]),
        email=current_user["email"],
        full_name=current_user["full_name"],
        created_at=current_user["created_at"]
    )


@app.post("/threads", response_model=ThreadResponse)
async def create_thread(
    thread_data: ThreadCreate, 
    current_user: dict = Depends(get_current_user)
):
    """Create a new conversation thread"""
    try:
        thread_id = db_manager.create_thread(str(current_user["_id"]), thread_data.dict())
        if not thread_id:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not create thread"
            )
        
        # Return the created thread
        threads = db_manager.get_user_threads(str(current_user["_id"]), limit=1)
        if threads:
            return threads[0]
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Thread created but could not be retrieved"
            )
            
    except Exception as e:
        logger.exception(f"Create thread error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

@app.get("/threads", response_model=List[ThreadResponse])
async def get_user_threads(
    skip: int = 0,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Get all threads for the current user"""
    try:
        threads = db_manager.get_user_threads(str(current_user["_id"]), limit=limit, skip=skip)
        return threads
    except Exception as e:
        logger.exception(f"Get threads error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

@app.get("/threads/{thread_id}", response_model=ThreadWithMessages)
async def get_thread(
    thread_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific thread with all its messages"""
    try:
        thread = db_manager.get_thread_with_messages(thread_id, str(current_user["_id"]))
        if not thread:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Thread not found"
            )
        return thread
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Get thread error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

@app.post("/messages", response_model=dict)
async def create_message(
    message_data: MessageCreate,
    current_user: dict = Depends(get_current_user)
):
    """Send a message in a thread (creates new thread if thread_id not provided)"""
    try:
        user_id = str(current_user["_id"])
        thread_id = message_data.thread_id
        
        # Create new thread if no thread_id provided
        if not thread_id:
            thread_id = db_manager.create_thread(user_id, {"title": "New Conversation"})
            if not thread_id:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Could not create thread"
                )
        
        # Verify thread belongs to user - use get_thread_with_messages to get full thread info
        thread = db_manager.get_thread_with_messages(thread_id, user_id, limit=1)
        if not thread:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Thread not found"
            )
        
        # Add user message to thread
        user_message_id = db_manager.add_message_to_thread(thread_id, {
            "content": message_data.content,
            "is_user": True,
            "metadata": {}
        })
        
        if not user_message_id:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not save user message"
            )
        
        # Generate AI response using existing chat logic
        chat_response = generate_response(
            message_data.content,
            model=mental_health_model,
            top_k=settings.top_k_retrieval,
            sim_threshold=settings.similarity_threshold,
        )
        
        # Add AI response to thread
        ai_message_id = db_manager.add_message_to_thread(thread_id, {
            "content": chat_response.get("answer", "I'm here to help."),
            "is_user": False,
            "metadata": {
                "response_type": chat_response.get("type"),
                "intent": chat_response.get("intent"),
                "similarity_score": chat_response.get("score")
            }
        })
        
        # Update thread title with first message if it's the first message
        # Check if there are any existing messages (excluding the ones we just added)
        existing_messages = len(thread.get("messages", []))
        if existing_messages == 0:  # This is the first message
            # Use first few words of first message as title
            title = message_data.content[:50] + "..." if len(message_data.content) > 50 else message_data.content
            db_manager.update_thread_title(thread_id, user_id, title)
        
        return {
            "thread_id": thread_id,
            "user_message_id": user_message_id,
            "ai_message_id": ai_message_id,
            "response": chat_response
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Create message error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )
    

@app.put("/threads/{thread_id}/title")
async def update_thread_title(
    thread_id: str,
    title_data: dict,  # {"title": "New title"}
    current_user: dict = Depends(get_current_user)
):
    """Update thread title"""
    try:
        success = db_manager.update_thread_title(
            thread_id, 
            str(current_user["_id"]), 
            title_data.get("title", "Updated Conversation")
        )
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Thread not found or not authorized"
            )
            
        return {"status": "success", "message": "Title updated"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Update thread title error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

@app.delete("/threads/{thread_id}")
async def delete_thread(
    thread_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a thread and all its messages"""
    try:
        success = db_manager.delete_thread(thread_id, str(current_user["_id"]))
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Thread not found or not authorized"
            )
            
        return {"status": "success", "message": "Thread deleted"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Delete thread error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

# ----------------------------
# Existing Routes (now protected)
# ----------------------------

@app.on_event("startup")
async def startup_event():
    logger.info("🚀 Starting Mental Health Chatbot API...")
    try:
        success = mental_health_model.load_models()
        if not success:
            logger.error("❌ Failed to load models")
    except asyncio.CancelledError:
        logger.warning("Startup cancelled (asyncio.CancelledError)")
    except Exception as e:
        logger.exception(f"❌ Unexpected error during startup: {e}")

@app.get("/")
async def root():
    return {
        "status": "healthy",
        "service": settings.app_name,
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "sbert_loaded": mental_health_model.sbert is not None,
        "faiss_loaded": mental_health_model.faiss_index is not None,
        "faiss_vectors": mental_health_model.faiss_index.ntotal if mental_health_model.faiss_index else 0,
        "questions_count": len(mental_health_model.questions),
        "answers_count": len(mental_health_model.answers),
        "intent_classifier_loaded": mental_health_model.intent_clf is not None,
        "timestamp": datetime.now().isoformat(),
    }

# Update the existing /chat endpoint to use threads
@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest, current_user: dict = Depends(get_current_user)):
    try:
        if not request.user_text.strip():
            return ChatResponse(type="error", answer="Please enter a message.")

        if not mental_health_model.loaded:
            return ChatResponse(type="error", answer="Service is loading. Try again soon.")

        # Generate AI response
        response_data = generate_response(
            request.user_text,
            model=mental_health_model,
            top_k=request.top_k or settings.top_k_retrieval,
            sim_threshold=request.sim_threshold or settings.similarity_threshold,
        )

        # Store interaction in thread system
        try:
            from bson import ObjectId
            # Use session_id as thread_id for backward compatibility
            thread_id = request.session_id
            
            # Check if thread exists, create if not
            thread = db_manager.get_thread_with_messages(thread_id, str(current_user["_id"]), limit=1)
            if not thread:
                thread_id = db_manager.create_thread(str(current_user["_id"]), {
                    "title": request.user_text[:50] + "..." if len(request.user_text) > 50 else request.user_text
                })
            
            # Add messages to thread
            if thread_id:
                db_manager.add_message_to_thread(thread_id, {
                    "content": request.user_text,
                    "is_user": True,
                    "metadata": {}
                })
                
                db_manager.add_message_to_thread(thread_id, {
                    "content": response_data.get("answer", ""),
                    "is_user": False,
                    "metadata": {
                        "response_type": response_data.get("type"),
                        "intent": response_data.get("intent"),
                        "similarity_score": response_data.get("score")
                    }
                })
                
        except Exception as e:
            logger.exception(f"Thread logging failed: {e}")

        return ChatResponse(**{
            "type": response_data.get("type", "fallback"),
            "answer": response_data.get("answer"),
            "question": response_data.get("question"),
            "score": response_data.get("score"),
            "intent": response_data.get("intent"),
            "intent_score": response_data.get("intent_score"),
            "alternative_matches": response_data.get("alternative_matches", 0),
            "retrieval_matches": response_data.get("retrieval_matches", 0),
            "suggestion": response_data.get("suggestion"),
            "error": None
        })

    except Exception as e:
        logger.exception(f"❌ Chat endpoint error: {e}")
        return ChatResponse(type="error", answer="An error occurred. Try again.", error=str(e))
    

@app.post("/batch_chat", response_model=BatchChatResponse)
async def batch_chat_endpoint(batch_request: BatchChatRequest, current_user: dict = Depends(get_current_user)):
    responses = []
    try:
        if not mental_health_model.loaded:
            raise HTTPException(status_code=503, detail="Service is initializing.")

        for req in batch_request.requests:
            resp = generate_response(
                req.user_text,
                model=mental_health_model,
                top_k=req.top_k or settings.top_k_retrieval,
                sim_threshold=req.sim_threshold or settings.similarity_threshold,
            )

            try:
                from bson import ObjectId
                user_session_id = f"{str(current_user['_id'])}_{req.session_id}"
                db_manager.log_interaction(user_session_id, req.user_text, resp)
            except Exception:
                logger.exception("Batch logging failed")

            responses.append(ChatResponse(**{
                "type": resp.get("type", "fallback"),
                "answer": resp.get("answer"),
                "question": resp.get("question"),
                "score": resp.get("score"),
                "intent": resp.get("intent"),
                "intent_score": resp.get("intent_score"),
                "alternative_matches": resp.get("alternative_matches", 0),
                "retrieval_matches": resp.get("retrieval_matches", 0),
                "suggestion": resp.get("suggestion"),
                "error": None
            }))

        return BatchChatResponse(responses=responses)

    except Exception as e:
        logger.exception("❌ Batch error")
        raise HTTPException(status_code=500, detail=str(e))
    

@app.get("/dashboard/stats")
async def get_user_stats(current_user: dict = Depends(get_current_user)):
    """Get user statistics for dashboard"""
    try:
        user_id = str(current_user["_id"])
        
        # Get user's threads count
        threads = db_manager.get_user_threads(user_id)
        total_threads = len(threads)
        
        # Get total messages
        total_messages = sum(thread.get('message_count', 0) for thread in threads)
        
        # Get recent activity (threads updated in last 7 days)
        recent_activity = 0
        for thread in threads:
            if thread.get('updated_at'):
                # Convert string timestamp to datetime if needed
                updated_at = thread['updated_at']
                if isinstance(updated_at, str):
                    updated_at = datetime.fromisoformat(updated_at.replace('Z', '+00:00'))
                if (datetime.utcnow() - updated_at).days < 7:
                    recent_activity += 1
        
        return {
            "total_threads": total_threads,
            "total_messages": total_messages,
            "recent_activity": recent_activity,
            "joined_date": current_user.get("created_at")
        }
    except Exception as e:
        logger.exception(f"Dashboard stats error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.get("/dashboard/progress")
async def get_weekly_progress(current_user: dict = Depends(get_current_user)):
    """Get weekly message activity"""
    try:
        # This would require additional database queries to track weekly progress
        # For now, return mock data or implement based on your needs
        return {
            "weekly_data": [
                {"day": "Mon", "messages": 5},
                {"day": "Tue", "messages": 3},
                {"day": "Wed", "messages": 7},
                {"day": "Thu", "messages": 2},
                {"day": "Fri", "messages": 6},
                {"day": "Sat", "messages": 4},
                {"day": "Sun", "messages": 1}
            ]
        }
    except Exception as e:
        logger.exception(f"Progress data error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.get("/dashboard/tips")
async def get_wellness_tips():
    """Get wellness tips"""
    return {
        "tips": [
            "Practice deep breathing for 5 minutes daily",
            "Take regular breaks during work",
            "Stay hydrated and maintain a balanced diet",
            "Connect with loved ones regularly",
            "Get enough sleep and maintain a consistent schedule"
        ]
    }

if __name__ == "__main__":
    uvicorn.run("app.main:app", host=settings.host, port=settings.port, reload=settings.debug)