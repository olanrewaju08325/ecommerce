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
    def generate_product_description(name: str, category: str, keywords: str, image_url: str = None) -> str:
        client = AIService._get_client()
        if not client:
            return "AI feature disabled (No API Key)"
            
        prompt = f"Write a compelling, SEO-optimized e-commerce product description for '{name}' in the '{category}' category. Keywords: {keywords}. Format the output in plain text only. Do NOT use any HTML tags, markdown, or formatting blocks. Keep it under 100 words and make it engaging."
        
        messages = []
        if image_url:
            messages = [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": image_url}},
                    ],
                }
            ]
            model = "llama-3.2-11b-vision-preview"
        else:
            messages = [{"role": "user", "content": prompt}]
            model = "llama-3.3-70b-versatile"
        
        try:
            chat_completion = client.chat.completions.create(
                messages=messages,
                model=model,
            )
            return chat_completion.choices[0].message.content
        except Exception as e:
            print(f"Groq API Error: {e}")
            return f"Product description for {name}"

    @staticmethod
    def auto_categorize(name: str, description: str) -> str:
        client = AIService._get_client()
        if not client:
            return "General"
            
        prompt = f"Given the product name '{name}' and description '{description}', suggest a single concise category name (e.g. 'Electronics', 'Men\\'s Clothing', 'Home & Garden'). Reply with ONLY the category name, nothing else."
        
        try:
            chat_completion = client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model="llama-3.1-8b-instant",
                temperature=0.2,
                max_tokens=15,
            )
            return chat_completion.choices[0].message.content.strip()
        except Exception as e:
            print(f"Groq API Error: {e}")
            return "General"
        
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
                model="llama-3.3-70b-versatile",
            )
            return chat_completion.choices[0].message.content
        except Exception as e:
            print(f"Groq API Error: {e}")
            return "Order summary unavailable."
