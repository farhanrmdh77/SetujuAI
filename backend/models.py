from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Boolean, Float
from sqlalchemy.sql import func
from database import Base
from sqlalchemy.orm import relationship

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class UMKMProfile(Base):
    __tablename__ = "umkm_profiles"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    business_name = Column(String, nullable=False)
    description = Column(Text)
    # Ditambahkan sektor industri untuk mendukung analisis berbagai macam produk umum
    sektor_industri = Column(String, nullable=True) 
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    umkm_id = Column(Integer, ForeignKey("umkm_profiles.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    image_url = Column(String)  
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class QCResult(Base):
    """Murni hasil deteksi cacat YOLOv8. Tidak menyimpan apa pun dari AI Generatif."""
    __tablename__ = "qc_results"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    status_qc = Column(String, nullable=False, default="processing")  
    confidence_score = Column(Float, nullable=True)  
    defect_labels = Column(Text, nullable=True)  
    annotated_photo_url = Column(String, nullable=True)  
    ai_advice = Column(Text, nullable=True)  
    ai_requested = Column(Boolean, default=False, nullable=False)
    inspected_at = Column(DateTime(timezone=True), server_default=func.now())

class BrandingAssessment(Base):
    """Skor branding/analisis produk dari AI Generatif — terpisah dari deteksi cacat YOLOv8."""
    __tablename__ = "branding_assessments"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    branding_score = Column(Float, nullable=False)
    ai_feedback = Column(Text, nullable=False)  
    model_version = Column(String, nullable=True)  
    assessed_at = Column(DateTime(timezone=True), server_default=func.now())

class CorrectiveAction(Base):
    """Tabel referensi statis — bukan transaksional. Lookup by jenis_cacat."""
    __tablename__ = "corrective_actions"
    id = Column(Integer, primary_key=True, index=True)
    sektor = Column(String, nullable=True, index=True) 
    jenis_cacat = Column(String, nullable=False, index=True) 
    saran_dasar = Column(Text, nullable=False)
    estimasi_waktu = Column(String)

class Review(Base):
    __tablename__ = "reviews"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    reviewer_name = Column(String, nullable=True)
    review_text = Column(Text, nullable=False)
    rating = Column(Integer, nullable=True)  
    source = Column(String, nullable=True)  
    review_date = Column(DateTime(timezone=True), nullable=True)  
    imported_at = Column(DateTime(timezone=True), server_default=func.now())

class SentimentResult(Base):
    __tablename__ = "sentiment_results"
    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("reviews.id"), unique=True, nullable=False, index=True)
    sentiment_label = Column(String, nullable=False)  
    confidence_score = Column(Float, nullable=False)
    model_version = Column(String, nullable=True)  

class WhatsappLog(Base):
    __tablename__ = "whatsapp_logs"
    id = Column(Integer, primary_key=True, index=True)
    umkm_id = Column(Integer, ForeignKey("umkm_profiles.id"), nullable=False, index=True) 
    nomor_pelanggan = Column(String, nullable=False, index=True)
    pesan_masuk = Column(Text, nullable=False)
    sentimen_terdeteksi = Column(String, nullable=False)
    sentiment_score = Column(Float, nullable=True) 
    balasan_otomatis = Column(Text, nullable=False)
    template_used = Column(String, nullable=True)  
    received_at = Column(DateTime(timezone=True), server_default=func.now())
    replied_at = Column(DateTime(timezone=True), nullable=True)

class Notification(Base):
    """Tabel fitur notifikasi in-scope."""
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    umkm_id = Column(Integer, ForeignKey("umkm_profiles.id"), nullable=False, index=True)
    type = Column(String, nullable=False)  
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class CustomerReview(Base):
    __tablename__ = "customer_reviews"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    customer_name = Column(String, index=True)
    review_text = Column(Text)
    sentiment = Column(String) 
    created_at = Column(DateTime(timezone=True), server_default=func.now()) 
    
    product = relationship("Product")

class StoreProfile(Base):
    __tablename__ = "store_profiles"
    id = Column(Integer, primary_key=True, index=True)
    nama_usaha = Column(String)
    nama_pemilik = Column(String)
    email = Column(String)
    telepon = Column(String)
    kategori = Column(String)
    alamat = Column(Text)
    deskripsi = Column(Text)
    logo_base64 = Column(Text) 