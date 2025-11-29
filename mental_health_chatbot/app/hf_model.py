
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
import torch

class HFModel:
    
    def __init__(self, model_name="google/flan-t5-large", device: str = None):
       
        self.device = device or ("cuda" if torch.cuda.is_available() else "cpu")

        # Load tokenizer
        self.tokenizer = AutoTokenizer.from_pretrained(model_name)

        # Load model
        self.model = AutoModelForSeq2SeqLM.from_pretrained(
            model_name,
            device_map="auto" if self.device.startswith("cuda") else None,
            torch_dtype=torch.float16 if self.device.startswith("cuda") else torch.float32
        )
        self.model.to(self.device)
        self.model.eval()  # set model to evaluation mode

    def generate(self, prompt: str, max_new_tokens: int = 200, temperature: float = 0.7, top_p: float = 0.9) -> str:
        """
        Generate text based on a prompt.

        Args:
            prompt (str): Input text prompt.
            max_new_tokens (int): Maximum number of tokens to generate.
            temperature (float): Sampling temperature (0.0 = deterministic).
            top_p (float): Nucleus sampling probability.

        Returns:
            str: Generated text.
        """
        # Tokenize input
        inputs = self.tokenizer(prompt, return_tensors="pt").to(self.device)

        # Generate output without gradient tracking
        with torch.no_grad():
            outputs = self.model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                temperature=temperature,
                top_p=top_p,
                do_sample=True,
                pad_token_id=self.tokenizer.eos_token_id,
                eos_token_id=self.tokenizer.eos_token_id
            )

        # Decode and return text
        return self.tokenizer.decode(outputs[0], skip_special_tokens=True)
