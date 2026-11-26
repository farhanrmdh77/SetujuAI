from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os
import uvicorn

import models
from database import engine

# Import inisialisasi MinIO
from minio_utils import init_minio 

# Import semua router
from auth import router as auth_router
from ai_router import router as ai_inference_router
from products import router as products_router  # <-- IMPORT ROUTER PRODUK BARU

load_dotenv()

# Membuat semua tabel di PostgreSQL jika belum ada
models.Base.metadata.create_all(bind=engine)

# Pemicu pengecekan bucket MinIO saat server menyala
init_minio()

app = FastAPI(title="UMKM Setuju API")

# Pengaturan CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://192.168.100.39:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Daftarkan semua router ke dalam sistem FastAPI
app.include_router(auth_router)
app.include_router(ai_inference_router)
app.include_router(products_router)  # <-- DAFTARKAN ROUTER PRODUK KE SISTEM

@app.get("/")
def read_root():
    return {"status": "success", "message": "Backend FastAPI Berhasil Berjalan!"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)