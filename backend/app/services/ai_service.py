from groq import Groq
from app.config import get_settings

settings = get_settings()

class AIService:
    @staticmethod
    def _get_client():
        if not settings.GROQ_API_KEY:
            return None
        return Groq(api_key=settings.GROQ_API_KEY)
        
    @staticmethod
    def generate_product_description(name: str, category: str, keywords: str) -> str:
        client = AIService._get_client()
        if not client:
            return "AI feature disabled (No API Key)"
            
        prompt = f"Write a compelling e-commerce product description for a '{name}' in the '{category}' category. Keywords: {keywords}. Keep it under 100 words and make it engaging."
        
        try:
            chat_completion = client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model="mixtral-8x7b-32768",
            )
            return chat_completion.choices[0].message.content
        except Exception as e:
            print(f"Groq API Error: {e}")
            return f"Product description for {name}"
        
    @staticmethod
    def summarize_order(order_items: list, total: float) -> str:
        client = AIService._get_client()
        if not client:
            return "AI feature disabled (No API Key)"
            
        items_str = ", ".join([f"{item['quantity']}x {item['name']}" for item in order_items])
        prompt = f"Summarize this e-commerce order in a friendly tone for the merchant dashboard: Total NGN {total}, Items: {items_str}."
        
        try:
            chat_completion = client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model="mixtral-8x7b-32768",
            )
            return chat_completion.choices[0].message.content
        except Exception as e:
            print(f"Groq API Error: {e}")
            return "Order summary unavailable."
