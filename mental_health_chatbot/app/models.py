# app/models.py
import os
import pickle
import numpy as np
import faiss
import joblib
from sentence_transformers import SentenceTransformer
from typing import List, Dict, Optional, Tuple
import logging
from .config import settings

logger = logging.getLogger(__name__)


class MentalHealthModel:
    def __init__(self):
        self.sbert: Optional[SentenceTransformer] = None
        self.faiss_index: Optional[faiss.Index] = None
        self.questions: List[str] = []
        self.answers: List[str] = []
        self.intent_vectorizer = None
        self.intent_clf = None
        self.loaded: bool = False

    def load_models(self) -> bool:
        """Load all ML models and data"""
        try:
            logger.info("🚀 Loading ML models...")

            # Load SBERT model
            self.sbert = SentenceTransformer(settings.sbert_model)
            logger.info("✅ SBERT model loaded")

            # Load embeddings and FAISS index
            self._load_embeddings()

            # Load intent classifier
            self._load_intent_classifier()

            self.loaded = True
            logger.info("🎉 All models loaded successfully!")
            return True

        except Exception as e:
            logger.exception(f"❌ Failed to load models: {e}")
            self.loaded = False
            return False

    def _load_embeddings(self):
        """Load question/answer embeddings and FAISS index"""
        q_path = os.path.join(settings.data_dir, "question_embedding.pkl")
        a_path = os.path.join(settings.data_dir, "answer_embedding.pkl")
        faiss_path = os.path.join(settings.data_dir, "faiss_q.index")

        if not os.path.exists(q_path):
            raise FileNotFoundError(f"Question embeddings not found at {q_path}")
        if not os.path.exists(a_path):
            raise FileNotFoundError(f"Answer embeddings not found at {a_path}")
        if not os.path.exists(faiss_path):
            raise FileNotFoundError(f"FAISS index not found at {faiss_path}")

        with open(q_path, "rb") as f:
            q_data = pickle.load(f)
        self.questions = q_data.get("questions", [])
        logger.info(f"✅ Questions loaded: {len(self.questions)}")

        with open(a_path, "rb") as f:
            a_data = pickle.load(f)
        self.answers = a_data.get("answers", [])
        logger.info(f"✅ Answers loaded: {len(self.answers)}")

        # Load FAISS index
        self.faiss_index = faiss.read_index(faiss_path)
        logger.info(f"✅ FAISS index loaded with {self.faiss_index.ntotal} vectors")

    def _load_intent_classifier(self):
        """Load intent classification model safely"""
        vec_path = os.path.join(settings.models_dir, "intent_vectorizer.joblib")
        clf_path = os.path.join(settings.models_dir, "intent_clf.joblib")

        logger.info(f"Looking for intent classifier at: {vec_path} and {clf_path}")

        if os.path.exists(vec_path) and os.path.exists(clf_path):
            try:
                self.intent_vectorizer = joblib.load(vec_path)
                self.intent_clf = joblib.load(clf_path)
                logger.info("✅ Intent classifier loaded successfully")
                try:
                    n_features = len(self.intent_vectorizer.get_feature_names_out())
                except Exception:
                    n_features = None
                logger.info(f"   Classes: {getattr(self.intent_clf, 'classes_', None)}")
                logger.info(f"   Features: {n_features}")
            except Exception as e:
                logger.exception(f"❌ Error loading intent classifier: {e}")
                self.intent_vectorizer = None
                self.intent_clf = None
        else:
            logger.warning("⚠️ Intent classifier files not found.")
            logger.debug(f" Vectorizer exists: {os.path.exists(vec_path)}")
            logger.debug(f" Classifier exists: {os.path.exists(clf_path)}")
            self.intent_vectorizer = None
            self.intent_clf = None

    def preprocess_text(self, text: str) -> str:
        """Clean and preprocess text"""
        if not text:
            return ""
        import re

        text = str(text).strip()
        text = re.sub(r"\s+", " ", text)
        return text

    def retrieve_answers(self, query: str, top_k: int = 3) -> List[Dict]:
        """Retrieve similar answers from knowledge base using FAISS"""
        if self.faiss_index is None or not self.sbert:
            return []

        try:
            qvec = self.sbert.encode([self.preprocess_text(query)], convert_to_numpy=True)
            qvec = np.asarray(qvec, dtype=np.float32)  # ensure 2D float32
            faiss.normalize_L2(qvec)
            D, I = self.faiss_index.search(qvec, top_k)

            hits: List[Dict] = []
            for score, idx in zip(D[0], I[0]):
                if idx < 0 or idx >= len(self.questions):
                    continue
                hits.append({
                    "idx": int(idx),
                    "score": float(score),
                    "question": self.questions[idx],
                    "answer": self.answers[idx] if idx < len(self.answers) else "No answer available",
                })
            return hits
        except Exception as e:
            logger.exception(f"❌ Retrieval error: {e}")
            return []

    def predict_intent(self, text: str) -> Tuple[Optional[str], Optional[float]]:
        """Predict intent of user message safely"""
        if self.intent_vectorizer is None or self.intent_clf is None:
            logger.debug("⚠️ Intent prediction skipped: vectorizer or classifier not loaded")
            return None, None
        try:
            xv = self.intent_vectorizer.transform([self.preprocess_text(text)])
            pred = self.intent_clf.predict(xv)[0]
            proba_arr = self.intent_clf.predict_proba(xv)
            proba = float(proba_arr.max()) if proba_arr is not None else None
            return pred, proba
        except Exception as e:
            logger.warning(f"⚠️ Intent prediction skipped: {e}")
            return None, None


# ----------------------------
# Global model instance
# ----------------------------
mental_health_model = MentalHealthModel()
