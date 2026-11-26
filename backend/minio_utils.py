from minio import Minio
from minio.error import S3Error
import os
from dotenv import load_dotenv

load_dotenv()

# Mengambil konfigurasi dari file .env yang sudah kita buat sebelumnya
MINIO_ENDPOINT = os.getenv("MINIO_ENDPOINT", "localhost:9000")
MINIO_ACCESS_KEY = os.getenv("MINIO_ACCESS_KEY", "admin")
MINIO_SECRET_KEY = os.getenv("MINIO_SECRET_KEY", "password123")
MINIO_BUCKET_NAME = os.getenv("MINIO_BUCKET_NAME", "produk-umkm")

# Inisialisasi MinIO Client
minio_client = Minio(
    MINIO_ENDPOINT,
    access_key=MINIO_ACCESS_KEY,
    secret_key=MINIO_SECRET_KEY,
    secure=False  # False karena kita menggunakan http lokal (bukan https)
)

def init_minio():
    """Fungsi untuk mengecek dan membuat 'ember' (bucket) tempat menyimpan foto"""
    try:
        found = minio_client.bucket_exists(MINIO_BUCKET_NAME)
        if not found:
            minio_client.make_bucket(MINIO_BUCKET_NAME)
            
            # Buat bucket ini bisa diakses publik secara baca (agar foto bisa tampil di Frontend)
            policy = f"""{{
                "Version": "2012-10-17",
                "Statement": [
                    {{
                        "Effect": "Allow",
                        "Principal": "*",
                        "Action": ["s3:GetObject"],
                        "Resource": ["arn:aws:s3:::{MINIO_BUCKET_NAME}/*"]
                    }}
                ]
            }}"""
            minio_client.set_bucket_policy(MINIO_BUCKET_NAME, policy)
            print(f"✅ Bucket MinIO '{MINIO_BUCKET_NAME}' berhasil dibuat dan di-setting publik!")
        else:
            print(f"✅ Bucket MinIO '{MINIO_BUCKET_NAME}' sudah siap digunakan.")
    except S3Error as err:
        print(f"❌ Error saat inisialisasi MinIO: {err}")

import uuid
from fastapi import UploadFile

def upload_foto_ke_minio(file: UploadFile) -> str:
    """Menerima file gambar dan mengembalikan URL publiknya"""
    try:
        # 1. Buat nama file unik agar tidak tertimpa jika ada file bernama sama
        file_extension = file.filename.split(".")[-1]
        unique_filename = f"{uuid.uuid4()}.{file_extension}"
        
        # 2. Dapatkan ukuran file untuk syarat MinIO
        file.file.seek(0, 2)
        file_size = file.file.tell()
        file.file.seek(0)
        
        # 3. Lempar file ke dalam bucket MinIO
        minio_client.put_object(
            bucket_name=MINIO_BUCKET_NAME,
            object_name=unique_filename,
            data=file.file,
            length=file_size,
            content_type=file.content_type
        )
        
        # 4. Buat URL publik yang bisa diakses langsung oleh browser/Next.js
        file_url = f"http://{MINIO_ENDPOINT}/{MINIO_BUCKET_NAME}/{unique_filename}"
        return file_url
        
    except Exception as e:
        print(f"❌ Error saat upload ke MinIO: {e}")
        return None