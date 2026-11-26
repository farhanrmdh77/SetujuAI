from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

# ==========================================
# 1. SCHEMAS UNTUK AUTH & USER
# ==========================================
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    business_name: str  # Diterima dari form Frontend

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    business_name: Optional[str] = None
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# ==========================================
# 2. SCHEMAS UNTUK PRODUK
# ==========================================
class ProductBase(BaseModel):
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None

class ProductCreate(ProductBase):
    pass

class ProductResponse(ProductBase):
    id: int
    umkm_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# ==========================================
# 3. SCHEMAS UNTUK QC RESULT & REVIEW
# ==========================================
class QCResultBase(BaseModel):
    product_id: int
    status_qc: str = "processing"
    confidence_score: Optional[float] = None
    annotated_photo_url: Optional[str] = None

class QCResultResponse(QCResultBase):
    id: int
    inspected_at: datetime

    class Config:
        from_attributes = True

class ReviewBase(BaseModel):
    product_id: int
    reviewer_name: Optional[str] = None
    review_text: str
    rating: Optional[int] = None

class ReviewResponse(ReviewBase):
    id: int
    imported_at: datetime

    class Config:
        from_attributes = True