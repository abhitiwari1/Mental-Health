# app/database.py
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from datetime import datetime, timedelta
from typing import Optional, List, Dict
import logging
from .config import settings

logger = logging.getLogger(__name__)


class MongoDBManager:
    def __init__(self):
        self.client: Optional[MongoClient] = None
        self.db = None
        self.collection = None
        self._connect()

    def _connect(self):
        """Connect to MongoDB"""
        try:
            self.client = MongoClient(
                settings.mongodb_url,
                serverSelectionTimeoutMS=5000,
                connectTimeoutMS=5000,
            )

            # Test connection
            self.client.admin.command("ping")

            self.db = self.client[settings.mongodb_db_name]
            self.collection = self.db[settings.mongodb_collection]

            # Create indexes for better performance
            self.collection.create_index([("session_id", ASCENDING)])
            self.collection.create_index([("timestamp", DESCENDING)])
            self.collection.create_index([("session_id", ASCENDING), ("timestamp", DESCENDING)])

            # Initialize collections for threads and messages
            self.initialize_collections()

            logger.info("✅ MongoDB connected successfully")

        except (ConnectionFailure, ServerSelectionTimeoutError) as e:
            logger.error(f"❌ MongoDB connection failed: {e}")
            self.client = None
            self.db = None
            self.collection = None

    def initialize_collections(self):
        """Initialize required collections and indexes"""
        if not self.is_connected():
            logger.warning("⚠️ MongoDB not connected, skipping collection initialization")
            return
        
        try:
            # Create collections if they don't exist
            collections = self.db.list_collection_names()
            
            # Initialize threads collection
            if "threads" not in collections:
                self.db.create_collection("threads")
                logger.info("✅ Created 'threads' collection")
            
            # Initialize messages collection  
            if "messages" not in collections:
                self.db.create_collection("messages")
                logger.info("✅ Created 'messages' collection")
            
            # Initialize users collection
            if "users" not in collections:
                self.db.create_collection("users")
                logger.info("✅ Created 'users' collection")
            
            # Create indexes for threads
            threads_collection = self.db["threads"]
            threads_collection.create_index([("user_id", ASCENDING)])
            threads_collection.create_index([("updated_at", DESCENDING)])
            threads_collection.create_index([("user_id", ASCENDING), ("updated_at", DESCENDING)])
            
            # Create indexes for messages
            messages_collection = self.db["messages"]
            messages_collection.create_index([("thread_id", ASCENDING)])
            messages_collection.create_index([("timestamp", ASCENDING)])
            messages_collection.create_index([("thread_id", ASCENDING), ("timestamp", ASCENDING)])
            
            # Create indexes for users
            users_collection = self.db["users"]
            users_collection.create_index([("email", ASCENDING)], unique=True)
            
            logger.info("✅ All collections and indexes initialized")
            
        except Exception as e:
            logger.exception(f"❌ Collection initialization error: {e}")

    def is_connected(self) -> bool:
        """Check if MongoDB is connected"""
        try:
            if self.client:
                self.client.admin.command("ping")
                return True
            return False
        except Exception:
            return False

    def log_interaction(self, session_id: str, user_text: str, response: dict):
        """Log chat interaction to MongoDB"""
        if not self.is_connected():
            logger.warning("⚠️ MongoDB not connected, skipping log")
            return

        try:
            document = {
                "session_id": session_id,
                "timestamp": datetime.utcnow(),
                "user_text": user_text,
                "response_type": response.get("type"),
                "intent": response.get("intent"),
                "intent_score": response.get("intent_score"),
                "similarity_score": response.get("score"),
                "crisis_detected": response.get("type") == "crisis",
                "response_text": response.get("answer") or response.get("message", ""),
                "metadata": {"user_agent": "api", "version": "1.0.0"},
            }

            result = self.collection.insert_one(document)
            logger.debug(f"📝 Logged interaction with ID: {result.inserted_id}")

        except Exception as e:
            logger.exception(f"❌ MongoDB logging error: {e}")

    def get_session_history(self, session_id: str, limit: int = 10) -> List[Dict]:
        """Get chat history for a session"""
        if not self.is_connected():
            logger.warning("⚠️ MongoDB not connected, returning empty history")
            return []

        try:
            cursor = (
                self.collection.find({"session_id": session_id}, projection={"_id": 0})
                .sort("timestamp", DESCENDING)
                .limit(limit)
            )

            history = list(cursor)
            for item in history:
                if "timestamp" in item and isinstance(item["timestamp"], datetime):
                    item["timestamp"] = item["timestamp"].isoformat()
            return history

        except Exception as e:
            logger.exception(f"❌ MongoDB query error: {e}")
            return []

    def get_session_stats(self, session_id: str) -> Dict:
        """Get statistics for a session"""
        if not self.is_connected():
            return {}

        try:
            pipeline = [
                {"$match": {"session_id": session_id}},
                {
                    "$group": {
                        "_id": "$session_id",
                        "total_messages": {"$sum": 1},
                        "crisis_count": {"$sum": {"$cond": ["$crisis_detected", 1, 0]}},
                        "first_message": {"$min": "$timestamp"},
                        "last_message": {"$max": "$timestamp"},
                        "response_types": {"$push": "$response_type"},
                    }
                },
            ]

            result = list(self.collection.aggregate(pipeline))
            if result:
                stats = result[0]
                response_type_counts = {}
                for rt in stats.get("response_types", []):
                    response_type_counts[rt] = response_type_counts.get(rt, 0) + 1

                return {
                    "session_id": session_id,
                    "total_messages": stats.get("total_messages", 0),
                    "crisis_detections": stats.get("crisis_count", 0),
                    "first_interaction": stats.get("first_message"),
                    "last_interaction": stats.get("last_message"),
                    "response_type_breakdown": response_type_counts,
                }
            return {}

        except Exception as e:
            logger.exception(f"❌ MongoDB stats error: {e}")
            return {}

    def cleanup_old_sessions(self, days: int = 90):
        """Clean up sessions older than specified days"""
        if not self.is_connected():
            return

        try:
            cutoff_date = datetime.utcnow() - timedelta(days=days)
            result = self.collection.delete_many({"timestamp": {"$lt": cutoff_date}})
            logger.info(f"✅ Cleaned up {result.deleted_count} old sessions")
        except Exception as e:
            logger.exception(f"❌ MongoDB cleanup error: {e}")

    def get_database_stats(self) -> Dict:
        """Get database statistics"""
        if not self.is_connected():
            return {"status": "disconnected"}

        try:
            collection_stats = self.db.command("collstats", settings.mongodb_collection)
            return {
                "status": "connected",
                "database": settings.mongodb_db_name,
                "collection": settings.mongodb_collection,
                "total_sessions": len(self.collection.distinct("session_id")),
                "total_messages": self.collection.count_documents({}),
                "storage_size": collection_stats.get("size", 0),
                "index_size": collection_stats.get("totalIndexSize", 0),
            }
        except Exception as e:
            logger.exception(f"❌ MongoDB stats error: {e}")
            return {"status": "error", "error": str(e)}
        
    def create_user(self, user_data: dict):
        """Create a new user"""
        if not self.is_connected():
            return None
            
        try:
            users_collection = self.db["users"]
            result = users_collection.insert_one(user_data)
            return str(result.inserted_id)
        except Exception as e:
            logger.exception(f"❌ User creation error: {e}")
            return None

    def get_user_by_email(self, email: str):
        """Get user by email"""
        if not self.is_connected():
            return None
            
        try:
            users_collection = self.db["users"]
            return users_collection.find_one({"email": email})
        except Exception as e:
            logger.exception(f"❌ User query error: {e}")
            return None

    def get_user_by_id(self, user_id: str):
        """Get user by ID"""
        if not self.is_connected():
            return None
            
        try:
            from bson import ObjectId
            users_collection = self.db["users"]
            return users_collection.find_one({"_id": ObjectId(user_id)})
        except Exception as e:
            logger.exception(f"❌ User query error: {e}")
            return None

    def update_user_session(self, user_id: str, session_data: dict):
        """Update user session data"""
        if not self.is_connected():
            return False
            
        try:
            from bson import ObjectId
            users_collection = self.db["users"]
            users_collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": session_data}
            )
            return True
        except Exception as e:
            logger.exception(f"❌ User update error: {e}")
            return False

    # Thread Management Methods
    def create_thread(self, user_id: str, thread_data: dict) -> Optional[str]:
        """Create a new conversation thread"""
        if not self.is_connected():
            return None
            
        try:
            from bson import ObjectId
            threads_collection = self.db["threads"]
            
            thread_doc = {
                "user_id": ObjectId(user_id),
                "title": thread_data.get("title", "New Conversation"),
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "metadata": thread_data.get("metadata", {}),
                "message_count": 0
            }
            
            result = threads_collection.insert_one(thread_doc)
            return str(result.inserted_id)
        except Exception as e:
            logger.exception(f"❌ Thread creation error: {e}")
            return None

    # In your database.py, update these methods:

    def get_user_threads(self, user_id: str, limit: int = 50, skip: int = 0) -> List[dict]:
        """Get all threads for a user with pagination"""
        if not self.is_connected():
            return []
            
        try:
            from bson import ObjectId
            threads_collection = self.db["threads"]
            messages_collection = self.db["messages"]
            
            # Get threads with user_id in projection
            cursor = threads_collection.find(
                {"user_id": ObjectId(user_id)},
                projection={"_id": 1, "user_id": 1, "title": 1, "created_at": 1, "updated_at": 1, "message_count": 1, "metadata": 1}
            ).sort("updated_at", DESCENDING).skip(skip).limit(limit)
            
            threads = list(cursor)
            
            # Get last message for each thread
            for thread in threads:
                thread_id = thread["_id"]
                last_message = messages_collection.find_one(
                    {"thread_id": thread_id},
                    sort=[("timestamp", DESCENDING)],
                    projection={"_id": 1, "content": 1, "is_user": 1, "timestamp": 1, "thread_id": 1}
                )
                
                # Convert ObjectId fields to strings
                thread["id"] = str(thread["_id"])
                thread["user_id"] = str(thread["user_id"])
                del thread["_id"]
                
                if last_message:
                    last_message["id"] = str(last_message["_id"])
                    last_message["thread_id"] = str(last_message["thread_id"])  # Include thread_id
                    del last_message["_id"]
                    thread["last_message"] = last_message
            
            return threads
        except Exception as e:
            logger.exception(f"❌ Get user threads error: {e}")
            return []

    def get_thread_with_messages(self, thread_id: str, user_id: str, limit: int = 100) -> Optional[dict]:
        """Get a specific thread with all its messages"""
        if not self.is_connected():
            return None
            
        try:
            from bson import ObjectId
            threads_collection = self.db["threads"]
            messages_collection = self.db["messages"]
            
            # Verify thread belongs to user and get thread info
            thread = threads_collection.find_one({
                "_id": ObjectId(thread_id),
                "user_id": ObjectId(user_id)
            })
            
            if not thread:
                return None
            
            # Get messages for this thread - include thread_id in projection
            messages_cursor = messages_collection.find(
                {"thread_id": ObjectId(thread_id)},
                projection={"_id": 1, "content": 1, "is_user": 1, "timestamp": 1, "metadata": 1, "thread_id": 1}
            ).sort("timestamp", ASCENDING).limit(limit)
            
            messages = []
            for msg in messages_cursor:
                # Convert all ObjectId fields to strings
                msg["id"] = str(msg["_id"])
                msg["thread_id"] = str(msg["thread_id"])  # Ensure thread_id is included as string
                del msg["_id"]
                messages.append(msg)
            
            # Prepare thread response with user_id
            thread_data = {
                "id": str(thread["_id"]),
                "user_id": str(thread["user_id"]),
                "title": thread["title"],
                "created_at": thread["created_at"],
                "updated_at": thread["updated_at"],
                "message_count": thread.get("message_count", 0),
                "messages": messages,
                "metadata": thread.get("metadata", {})
            }
            
            return thread_data
        except Exception as e:
            logger.exception(f"❌ Get thread with messages error: {e}")
            return None

    def add_message_to_thread(self, thread_id: str, message_data: dict) -> Optional[str]:
        """Add a message to a thread"""
        if not self.is_connected():
            return None
            
        try:
            from bson import ObjectId
            threads_collection = self.db["threads"]
            messages_collection = self.db["messages"]
            
            # Create message document
            message_doc = {
                "thread_id": ObjectId(thread_id),
                "content": message_data["content"],
                "is_user": message_data["is_user"],
                "timestamp": datetime.utcnow(),
                "metadata": message_data.get("metadata", {})
            }
            
            # Insert message
            result = messages_collection.insert_one(message_doc)
            message_id = str(result.inserted_id)
            
            # Update thread's updated_at and increment message count
            threads_collection.update_one(
                {"_id": ObjectId(thread_id)},
                {
                    "$set": {"updated_at": datetime.utcnow()},
                    "$inc": {"message_count": 1}
                }
            )
            
            return message_id
        except Exception as e:
            logger.exception(f"❌ Add message error: {e}")
            return None

    def update_thread_title(self, thread_id: str, user_id: str, title: str) -> bool:
        """Update thread title"""
        if not self.is_connected():
            return False
            
        try:
            from bson import ObjectId
            threads_collection = self.db["threads"]
            
            result = threads_collection.update_one(
                {
                    "_id": ObjectId(thread_id),
                    "user_id": ObjectId(user_id)
                },
                {
                    "$set": {
                        "title": title,
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            return result.modified_count > 0
        except Exception as e:
            logger.exception(f"❌ Update thread title error: {e}")
            return False

    def delete_thread(self, thread_id: str, user_id: str) -> bool:
        """Delete a thread and all its messages"""
        if not self.is_connected():
            return False
            
        try:
            from bson import ObjectId
            threads_collection = self.db["threads"]
            messages_collection = self.db["messages"]
            
            # Verify thread belongs to user
            thread = threads_collection.find_one({
                "_id": ObjectId(thread_id),
                "user_id": ObjectId(user_id)
            })
            
            if not thread:
                return False
            
            # Delete all messages in the thread
            messages_collection.delete_many({"thread_id": ObjectId(thread_id)})
            
            # Delete the thread
            result = threads_collection.delete_one({"_id": ObjectId(thread_id)})
            
            return result.deleted_count > 0
        except Exception as e:
            logger.exception(f"❌ Delete thread error: {e}")
            return False

    def close_connection(self):
        """Close MongoDB connection"""
        if self.client:
            self.client.close()
            logger.info("✅ MongoDB connection closed")


# Global database instance
db_manager = MongoDBManager()