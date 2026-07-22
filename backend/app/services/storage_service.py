import cloudinary
import cloudinary.uploader
from app.config import get_settings

settings = get_settings()

class StorageService:
    @staticmethod
    def upload_image(file_data: bytes, folder: str = "ecommerce") -> str:
        """
        Uploads an image to Cloudinary and returns the secure URL.
        """
        if not settings.CLOUDINARY_URL:
            return ""
            
        result = cloudinary.uploader.upload(file_data, folder=folder)
        return result.get("secure_url")
