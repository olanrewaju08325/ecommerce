from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.models.user import User
from app.schemas.user import LoginSchema, TokenSchema
from app.services.auth_service import create_access_token, create_refresh_token, verify_password

router = APIRouter(prefix="/auth", tags=["admin-auth"])

@router.post("/login", response_model=TokenSchema)
async def admin_login(
    login_data: LoginSchema, 
    db: AsyncSession = Depends(get_db)
):
    # Find user by email across all merchants
    result = await db.execute(select(User).where(User.email == login_data.email))
    users = result.scalars().all()
    
    if not users:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
        
    # Verify the password against the found users
    for user in users:
        if verify_password(login_data.password, user.hashed_password):
            if not user.is_active:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user")
                
            access_token = create_access_token(data={"sub": str(user.id)})
            refresh_token = await create_refresh_token(db, user.id)
            
            return {
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "bearer"
            }
            
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
