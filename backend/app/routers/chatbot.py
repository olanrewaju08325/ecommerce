from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.services.ai_service import AIService

router = APIRouter(prefix="/chatbot", tags=["chatbot"])

class ChatRequest(BaseModel):
    message: str
    
class ChatResponse(BaseModel):
    response: str

@router.post("", response_model=ChatResponse)
async def chat_with_bot(request: ChatRequest):
    client = AIService._get_client()
    if not client:
        return {"response": "I am currently offline. Please contact support."}
        
    system_prompt = "You are a helpful AI assistant for a modern e-commerce SaaS platform. The platform provides a multi-tenant API-first headless e-commerce backend. Answer questions concisely and friendly."
    
    try:
        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": request.message}
            ],
            model="llama-3.3-70b-versatile",
        )
        return {"response": chat_completion.choices[0].message.content}
    except Exception as e:
        return {"response": "Sorry, I am having trouble connecting right now."}
