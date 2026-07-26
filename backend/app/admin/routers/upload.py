import os
import shutil
from pathlib import Path
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Request
import cloudinary
import cloudinary.uploader
from app.config import get_settings
from app.dependencies import get_current_user
from app.database import get_db

settings = get_settings()
router = APIRouter(prefix="/upload", tags=["admin-upload"])

UPLOAD_DIR = Path("static/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.post("")
async def upload_file(
    request: Request,
    file: UploadFile = File(...),
    user = Depends(get_current_user)
):
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.content_type}")

    # Fallback to local storage directly since Cloudinary signature fails
    try:
        import uuid
        ext = file.filename.split('.')[-1] if '.' in file.filename else 'png'
        # Prefix the filename with the merchant ID so we know who owns it!
        new_filename = f"{user.merchant_id}_{uuid.uuid4().hex}.{ext}"
        file_path = UPLOAD_DIR / new_filename
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        base_url = str(request.base_url).rstrip('/')
        url = f"{base_url}/static/uploads/{new_filename}"
        
        return {"url": url, "public_id": new_filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@router.get("")
async def list_media(
    request: Request,
    db = Depends(get_db),
    user = Depends(get_current_user)
):
    from sqlalchemy.future import select
    from app.models.product import ProductImage, Product
    
    media_list = []
    seen_urls = set()
    base_url = str(request.base_url).rstrip('/')

    # 1. Get standalone uploaded files from static/uploads for this merchant
    prefix = f"{user.merchant_id}_"
    if UPLOAD_DIR.exists():
        import datetime
        for file_path in UPLOAD_DIR.iterdir():
            if file_path.name.startswith(prefix):
                url = f"{base_url}/static/uploads/{file_path.name}"
                if url in seen_urls: continue
                seen_urls.add(url)
                
                ext = file_path.name.split(".")[-1].upper() if "." in file_path.name else "IMG"
                size_kb = round(file_path.stat().st_size / 1024)
                size_str = f"{size_kb} KB" if size_kb < 1024 else f"{(size_kb/1024):.1f} MB"
                date_str = datetime.datetime.fromtimestamp(file_path.stat().st_mtime).strftime("%Y-%m-%d")

                media_list.append({
                    "id": file_path.name,
                    "url": url,
                    "name": file_path.name,
                    "size": size_str,
                    "format": ext,
                    "date": date_str
                })

    # 2. Get legacy product images from DB (if any were uploaded elsewhere or historically)
    query = (
        select(ProductImage.url, ProductImage.id, ProductImage.product_id)
        .join(Product, Product.id == ProductImage.product_id)
        .where(Product.merchant_id == user.merchant_id)
        .order_by(ProductImage.id.desc())
    )
    result = await db.execute(query)
    rows = result.all()
    
    for row in rows:
        if row.url in seen_urls:
            continue
        seen_urls.add(row.url)
        
        filename = row.url.split("/")[-1]
        ext = filename.split(".")[-1].upper() if "." in filename else "IMG"
        
        media_list.append({
            "id": str(row.id),
            "url": row.url,
            "name": filename,
            "size": "—", 
            "format": ext,
            "date": "—" 
        })
        
    return media_list
