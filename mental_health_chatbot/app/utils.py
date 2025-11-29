# app/utils.py

import re
import logging
from typing import Dict
from .models import MentalHealthModel
from .hf_model import HFModel  # updated class name

logger = logging.getLogger(__name__)

# ----------------------------
# Constants
# ----------------------------
INTENT_CONFIDENCE_THRESHOLD = 0.30
FAISS_STRONG_MATCH = 0.45
FAISS_WEAK_MATCH = 0.25

# ----------------------------
# Load HuggingFace model globally (public, free)
# ----------------------------
hf = HFModel("google/flan-t5-large")

# ----------------------------
# Crisis detection
# ----------------------------
CRISIS_PATTERNS = [
    r"kill myself", r"i want to die", r"suicide", r"end my life",
    r"can't go on", r"harm myself", r"wish i was dead",
    r"better off dead", r"end it all"
]
CRISIS_REGEX = [re.compile(p, re.IGNORECASE) for p in CRISIS_PATTERNS]

CRISIS_RESPONSE = """
I'm really concerned about what you're sharing. It sounds like you may be at immediate risk.

🚨 Please reach out for immediate help:
• Suicide Prevention Lifeline (IND): 100
• Crisis Text Line: Text HOME to 741741
• If you're outside the IND, please contact your local emergency number.

You are not alone. I'm here with you. Would you like help finding support?
"""

def detect_crisis(text: str) -> bool:
    if not text:
        return False
    return any(p.search(text) for p in CRISIS_REGEX)

# ----------------------------
# Clean HuggingFace text
# ----------------------------
def clean_hf_text(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r"[^\x00-\x7F]+", " ", text)
    text = text.replace("u00", "").replace("advice.com", "")
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > 0 and text[-1] not in ".!?":
        text += "."
    return text

# ----------------------------
# HuggingFace generators
# ----------------------------
def generate_hf_fallback(user_text: str) -> str:
    prompt = f"""
You are a supportive mental health assistant.
Respond with deep empathy, emotional warmth, and comforting guidance.

User message: "{user_text}"

Write a gentle, encouraging response.
Avoid giving medical advice. Do not mention that you are an AI.
"""
    raw = hf.generate(prompt, max_new_tokens=250, temperature=0.7, top_p=0.9)
    return clean_hf_text(raw)

def generate_hf_intent(intent: str, user_text: str) -> str:
    prompt = f"""
You are a mental health assistant.

Intent: "{intent}"
User: "{user_text}"

Create a supportive, thoughtful, and kind response.
"""
    raw = hf.generate(prompt, max_new_tokens=220, temperature=0.7, top_p=0.9)
    return clean_hf_text(raw)

def generate_hf_blended(retrieved_answer: str, user_text: str) -> str:
    prompt = f"""
You are a mental health assistant.

User message: "{user_text}"

Below is a possible answer. Rewrite it naturally, empathetically,
and therapeutically. Expand the response if needed.

Answer to blend:
"{retrieved_answer}"
"""
    raw = hf.generate(prompt, max_new_tokens=250, temperature=0.7, top_p=0.9)
    return clean_hf_text(raw)

# ----------------------------
# Main response pipeline
# ----------------------------
def generate_response(user_text: str, model: MentalHealthModel,
                      top_k: int = 3, sim_threshold: float = 0.55) -> Dict:

    original_text = user_text
    user_text = model.preprocess_text(user_text)

    # 1. Crisis detection
    if detect_crisis(original_text):
        return {
            "type": "crisis",
            "answer": CRISIS_RESPONSE,
            "question": original_text,
            "intent": "crisis",
            "intent_score": 1.0,
            "retrieval_matches": 0,
        }

    # 2. Intent classification
    intent, intent_score = model.predict_intent(user_text)
    intent_score = float(intent_score) if intent_score else 0.0
    trusted_intent = intent if intent_score >= INTENT_CONFIDENCE_THRESHOLD else None

    # 3. FAISS retrieval
    hits = model.retrieve_answers(user_text, top_k=top_k)
    best = hits[0] if hits else None
    best_score = best["score"] if best else 0.0

    # 4A. Very strong similarity → return DB answer
    if best and best_score >= max(sim_threshold, FAISS_STRONG_MATCH):
        return {
            "type": "retrieval",
            "answer": best["answer"],
            "question": best["question"],
            "score": best_score,
            "intent": trusted_intent or intent,
            "intent_score": intent_score,
            "retrieval_matches": len(hits),
        }

    # 4B. Good intent, weak FAISS → generate intent response
    if trusted_intent and best_score < FAISS_WEAK_MATCH:
        return {
            "type": "intent",
            "answer": generate_hf_intent(trusted_intent, original_text),
            "question": original_text,
            "score": None,
            "intent": trusted_intent,
            "intent_score": intent_score,
            "retrieval_matches": len(hits),
        }

    # 4C. Weak intent + weak FAISS → fallback HF
    if best_score < FAISS_WEAK_MATCH:
        return {
            "type": "fallback",
            "answer": generate_hf_fallback(original_text),
            "question": original_text,
            "score": None,
            "intent": intent,
            "intent_score": intent_score,
            "retrieval_matches": len(hits),
        }

    # 4D. Moderate FAISS → blend with HF
    if best:
        return {
            "type": "blended",
            "answer": generate_hf_blended(best["answer"], original_text),
            "question": best["question"],
            "score": best_score,
            "intent": intent,
            "intent_score": intent_score,
            "retrieval_matches": len(hits),
        }

    # 4E. Final fallback
    return {
        "type": "fallback",
        "answer": generate_hf_fallback(original_text),
        "question": original_text,
        "intent": intent,
        "intent_score": intent_score,
    }
