from fastapi import APIRouter, Depends, File, UploadFile, Form, HTTPException
from sqlalchemy.orm import Session
from typing import Annotated

import models
import schemas
from database import SessionLocal
from auth import get_current_user
from minio_utils import upload_foto_ke_minio

# Buat router khusus jalur /products
router = APIRouter(prefix="/products", tags=["Products Management"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

db_dependency = Annotated[Session, Depends(get_db)]
user_dependency = Annotated[models.User, Depends(get_current_user)]

@router.post("/", response_model=schemas.ProductResponse)
def create_product(
    current_user: user_dependency, # Hanya user yang login (punya token) yang bisa akses
    db: db_dependency,
    name: str = Form(...),
    description: str = Form(None),
    file: UploadFile = File(...)
):
    # 1. Cari data UMKM Profile milik user ini
    profile = db.query(models.UMKMProfile).filter(models.UMKMProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Profil UMKM tidak ditemukan. Silakan login ulang.")

    # 2. Upload foto ke MinIO
    image_url = upload_foto_ke_minio(file)
    if not image_url:
        raise HTTPException(status_code=500, detail="Gagal mengunggah foto ke penyimpanan.")

    # 3. Simpan data produk ke PostgreSQL
    new_product = models.Product(
        umkm_id=profile.id,
        name=name,
        description=description,
        image_url=image_url
    )
    db.add(new_product)
    db.commit()
    db.refresh(new_product)

    return new_product

@router.get("/", response_model=list[schemas.ProductResponse])
def get_products(
    current_user: user_dependency,
    db: db_dependency
):
    """Mengambil seluruh daftar produk milik user yang sedang login"""
    
    # 1. Cari profil UMKM user
    profile = db.query(models.UMKMProfile).filter(models.UMKMProfile.user_id == current_user.id).first()
    if not profile:
        return [] # Jika belum ada profil, kembalikan daftar kosong

    # 2. Ambil semua produk yang umkm_id-nya cocok dengan profil user
    products = db.query(models.Product).filter(models.Product.umkm_id == profile.id).all()
    
    return products

from fastapi import HTTPException

@router.delete("/{product_id}")
def delete_product(
    product_id: int, 
    current_user: user_dependency, 
    db: db_dependency
):
    """Menghapus produk berdasarkan ID-nya"""
    # 1. Pastikan profil UMKM-nya ada
    profile = db.query(models.UMKMProfile).filter(models.UMKMProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=403, detail="Tidak memiliki akses")
    
    # 2. Cari produknya
    product = db.query(models.Product).filter(models.Product.id == product_id, models.Product.umkm_id == profile.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan")
        
    # 3. Hapus dari database
    db.delete(product)
    db.commit()
    return {"status": "success", "message": "Produk berhasil dihapus"}