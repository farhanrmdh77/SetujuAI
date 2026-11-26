from fastapi import APIRouter, Depends, File, UploadFile, Form, HTTPException
from sqlalchemy.orm import Session
from typing import Annotated
import cv2
import numpy as np
from ultralytics import YOLO
import json
import os
from dotenv import load_dotenv 
from google import genai 
from pydantic import BaseModel

import models
from database import SessionLocal
from auth import get_current_user
from minio_utils import upload_foto_ke_minio

# ==========================================
# LOAD ENVIRONMENT VARIABLES (.env)
# ==========================================
load_dotenv()

# Inisialisasi Router
router = APIRouter(prefix="/ai", tags=["AI Analysis"])

# Dependency injeksi untuk Database dan Auth
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

db_dependency = Annotated[Session, Depends(get_db)]
user_dependency = Annotated[models.User, Depends(get_current_user)]

# ==========================================
# 1. KONFIGURASI MODEL LOKAL (YOLOv8)
# ==========================================
try:
    model = YOLO("yolov8n.pt") 
except Exception as e:
    print(f"Peringatan: Model YOLO gagal dimuat -> {e}")
    model = None

# ==========================================
# 2. KONFIGURASI MODEL CLOUD (GEMINI AI SDK BARU)
# ==========================================
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    gemini_client = genai.Client(api_key=GEMINI_API_KEY)
else:
    gemini_client = None
    print("Peringatan: GEMINI_API_KEY belum diset di .env!")


# ==========================================
# ENDPOINT: ANALISIS QC (YOLOv8)
# ==========================================
@router.post("/qc")
async def analyze_qc(
    current_user: user_dependency,
    db: db_dependency,
    product_id: int = Form(...),
    file: UploadFile = File(...)
):
    profile = db.query(models.UMKMProfile).filter(models.UMKMProfile.user_id == current_user.id).first()
    product = db.query(models.Product).filter(models.Product.id == product_id, models.Product.umkm_id == profile.id).first()
    
    if not product:
        raise HTTPException(status_code=404, detail="Data produk tidak ditemukan")

    qc_image_url = upload_foto_ke_minio(file)
    if not qc_image_url:
        raise HTTPException(status_code=500, detail="Gagal menyimpan gambar bukti QC")
        
    await file.seek(0)
    
    status_qc = "lolos"
    confidence_score = 1.0 
    defect_labels_list = []
    
    if model:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        results = model.predict(img)
        
        for r in results:
            if len(r.boxes) > 0:
                status_qc = "tidak_lolos"
                
                conf_scores = r.boxes.conf.cpu().numpy().tolist()
                if conf_scores:
                    confidence_score = max(conf_scores)
                
                for box, conf, cls in zip(r.boxes.xyxy, r.boxes.conf, r.boxes.cls):
                    label_name = model.names[int(cls)]
                    defect_labels_list.append({
                        "label": label_name,
                        "confidence": float(conf),
                        "bbox": box.cpu().numpy().tolist()
                    })
                break
                
    new_qc = models.QCResult(
        product_id=product.id,
        status_qc=status_qc,
        confidence_score=confidence_score,
        defect_labels=json.dumps(defect_labels_list) if defect_labels_list else None,
        annotated_photo_url=qc_image_url,
        ai_requested=False
    )
    db.add(new_qc)
    db.commit()
    db.refresh(new_qc)
    
    return {
        "status": "success",
        "message": "Analisis selesai",
        "data": {
            "id": new_qc.id,
            "product_name": product.name,
            "status_qc": new_qc.status_qc,
            "confidence_score": new_qc.confidence_score,
            "defect_labels": defect_labels_list,
            "image_url": new_qc.annotated_photo_url
        }
    }

# ==========================================
# ENDPOINT: KONSULTASI AI (GEMINI)
# ==========================================
@router.post("/qc/{qc_id}/advice")
async def get_qc_ai_advice(
    qc_id: int,
    current_user: user_dependency,
    db: db_dependency
):
    if not gemini_client:
        raise HTTPException(status_code=500, detail="Sistem AI Generatif belum dikonfigurasi di server.")

    profile = db.query(models.UMKMProfile).filter(models.UMKMProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=403, detail="Profil UMKM tidak ditemukan")
        
    qc_result = db.query(models.QCResult).filter(
        models.QCResult.id == qc_id,
        models.QCResult.product_id.in_(
            db.query(models.Product.id).filter(models.Product.umkm_id == profile.id)
        )
    ).first()

    if not qc_result:
        raise HTTPException(status_code=404, detail="Riwayat QC tidak ditemukan atau Anda tidak memiliki akses.")

    if qc_result.ai_requested and qc_result.ai_advice:
        return {"status": "success", "advice": qc_result.ai_advice}

    product = db.query(models.Product).filter(models.Product.id == qc_result.product_id).first()
    
    prompt = f"""
    Anda adalah sistem kecerdasan buatan utama di dalam aplikasi "SetujuAI", sebuah platform pengenalan dan analisis branding produk. 
    Tugas Anda adalah bertindak sebagai Konsultan Quality Control dan pakar kemasan produk profesional.
    
    Sebuah produk UMKM baru saja melewati pengecekan mesin pendeteksi objek otomatis (YOLOv8) dan terdeteksi mengalami kecacatan atau ketidaksempurnaan visual pada kemasannya.
    
    Data Produk:
    - Nama Produk: {product.name}
    - Deskripsi Produk: {product.description or 'Tidak ada deskripsi spesifik'}
    - Status Analisis: Cacat Visual Terdeteksi
    
    Tugas Anda:
    Berikan saran perbaikan (maksimal 3 poin singkat dan sangat praktis) kepada pemilik UMKM agar masalah kerusakan kemasan produk ini tidak terulang di proses produksi atau pengiriman selanjutnya. 
    Gunakan bahasa Indonesia yang ramah, profesional, memberi semangat, dan relevan dengan usaha UMKM.
    Langsung berikan poin-poin sarannya tanpa perlu membuang waktu dengan kalimat sapaan panjang.
    """

    try:
        response = gemini_client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt
        )
        ai_advice = response.text
        
        qc_result.ai_advice = ai_advice
        qc_result.ai_requested = True
        db.commit()
        
        return {"status": "success", "advice": ai_advice}
        
    except Exception as e:
        print(f"Gemini API Error: {e}")
        raise HTTPException(status_code=500, detail="Gagal menghubungi server Gemini AI. Coba lagi nanti.")

# ==========================================
# ENDPOINT: ANALISIS SENTIMEN (INDOBERT PIPELINE)
# ==========================================
class ReviewRequest(BaseModel):
    product_id: int
    customer_name: str
    review_text: str

@router.post("/sentiment/analyze")
async def analyze_sentiment(request: ReviewRequest, db: db_dependency):
    product = db.query(models.Product).filter(models.Product.id == request.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan")

    teks = request.review_text.lower()
    kata_positif = ["enak", "bagus", "puas", "mantap", "cepat", "keren", "juara", "suka"]
    kata_negatif = ["jelek", "kecewa", "lama", "penyok", "basi", "mahal", "kurang", "hancur"]
    
    skor_positif = sum(1 for kata in kata_positif if kata in teks)
    skor_negatif = sum(1 for kata in kata_negatif if kata in teks)
    
    if skor_positif > skor_negatif:
        hasil_sentimen = "Positif"
    elif skor_negatif > skor_positif:
        hasil_sentimen = "Negatif"
    else:
        hasil_sentimen = "Netral"

    try:
        new_review = models.CustomerReview(
            product_id=product.id,
            customer_name=request.customer_name,
            review_text=request.review_text,
            sentiment=hasil_sentimen
        )
        db.add(new_review)
        db.commit()
        db.refresh(new_review)
        
        return {
            "status": "success", 
            "message": "Ulasan berhasil dianalisis",
            "data": {
                "id": new_review.id,
                "customer": new_review.customer_name,
                "sentiment": new_review.sentiment
            }
        }
        
    except Exception as e:
        print(f"Sentiment DB Error: {e}")
        raise HTTPException(status_code=500, detail="Gagal menyimpan ulasan.")

# ==========================================
# ENDPOINT: AMBIL DATA SENTIMEN UNTUK DASBOR
# ==========================================
@router.get("/sentiment/dashboard")
async def get_sentiment_dashboard(current_user: user_dependency, db: db_dependency):
    profile = db.query(models.UMKMProfile).filter(models.UMKMProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=403, detail="Akses ditolak")
        
    reviews = db.query(models.CustomerReview).join(models.Product).filter(
        models.Product.umkm_id == profile.id
    ).order_by(models.CustomerReview.created_at.desc()).all()
    
    review_list = []
    for r in reviews:
        # PENCEGAHAN ERROR: Cek apakah waktu sudah tersimpan di DB
        waktu_str = r.created_at.strftime("%d %b %Y, %H:%M WIB") if r.created_at else "Baru Saja"
        
        review_list.append({
            "id": str(r.id),
            "nama": r.customer_name,
            "teks": r.review_text,
            "sentimen": r.sentiment,
            "produk": r.product.name if r.product else "Produk Umum",
            "waktu": waktu_str 
        })
        
    return {"status": "success", "data": review_list}

# ==========================================
# ENDPOINT: AMBIL DAFTAR PRODUK (PUBLIK)
# ==========================================
@router.get("/public/products")
async def get_public_products(db: db_dependency):
    products = db.query(models.Product).all()
    product_list = []
    for p in products:
        product_list.append({
            "id": p.id,
            "nama": p.name
        })
    return {"status": "success", "data": product_list}

# ==========================================
# ENDPOINT: KELOLA PROFIL TOKO
# ==========================================
class ProfileRequest(BaseModel):
    namaUsaha: str
    namaPemilik: str
    email: str
    telepon: str
    kategori: str
    alamat: str
    deskripsi: str
    logoUrl: str

@router.post("/profile/save")
async def save_store_profile(request: ProfileRequest, db: db_dependency):
    profile = db.query(models.StoreProfile).first()
    if not profile:
        profile = models.StoreProfile()
        db.add(profile)
    
    profile.nama_usaha = request.namaUsaha
    profile.nama_pemilik = request.namaPemilik
    profile.email = request.email
    profile.telepon = request.telepon
    profile.kategori = request.kategori
    profile.alamat = request.alamat
    profile.deskripsi = request.deskripsi
    profile.logo_base64 = request.logoUrl
    
    db.commit()
    return {"status": "success", "message": "Profil berhasil disimpan"}

@router.get("/public/profile")
async def get_public_profile(db: db_dependency):
    profile = db.query(models.StoreProfile).first()
    if not profile:
        return {"status": "empty"}
        
    return {
        "status": "success",
        "data": {
            "namaUsaha": profile.nama_usaha,
            "namaPemilik": profile.nama_pemilik,
            "email": profile.email,
            "telepon": profile.telepon,
            "kategori": profile.kategori,
            "alamat": profile.alamat,
            "deskripsi": profile.deskripsi,
            "logoUrl": profile.logo_base64
        }
    }

# ==========================================
# ENDPOINT: HAPUS ULASAN SENTIMEN
# ==========================================
@router.delete("/sentiment/{review_id}")
async def delete_single_review(review_id: int, current_user: user_dependency, db: db_dependency):
    """Menghapus satu ulasan (Dilengkapi pelindung token/current_user)"""
    review = db.query(models.CustomerReview).filter(models.CustomerReview.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Ulasan tidak ditemukan")
    
    db.delete(review)
    db.commit()
    return {"status": "success", "message": "Ulasan berhasil dihapus"}

@router.delete("/sentiment/clear/all")
async def clear_all_reviews(current_user: user_dependency, db: db_dependency):
    """Menghapus semua riwayat ulasan (Dilengkapi pelindung token/current_user)"""
    db.query(models.CustomerReview).delete()
    db.commit()
    return {"status": "success", "message": "Semua riwayat ulasan berhasil dibersihkan"}