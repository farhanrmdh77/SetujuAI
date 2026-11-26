import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv

load_dotenv()

# Mengambil URL Database dari .env
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL")

# Engine adalah inti koneksi SQLAlchemy ke database
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# SessionLocal digunakan untuk membuat sesi database di setiap request
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class untuk semua model tabel kita
Base = declarative_base()