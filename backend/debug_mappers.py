from app.database import Base
from app.models.user import User, Role, UserRole, RefreshToken
from app.models.product import Category, Product, ProductImage
from sqlalchemy.orm import configure_mappers

try:
    configure_mappers()
    print("Mappers configured successfully!")
except Exception as e:
    import traceback
    traceback.print_exc()
