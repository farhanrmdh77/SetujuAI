from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import Annotated
import jwt

import models
import schemas
import security
from database import SessionLocal

# Membuat router dengan awalan /auth
router = APIRouter(prefix="/auth", tags=["Authentication"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

db_dependency = Annotated[Session, Depends(get_db)]

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# Endpoint POST /auth/register
@router.post("/register", response_model=schemas.UserResponse)
def register_user(user: schemas.UserCreate, db: db_dependency):
    existing_user = db.query(models.User).filter(models.User.email == user.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email sudah terdaftar")
    
    hashed_pw = security.get_password_hash(user.password)
    
    # 1. Simpan Kredensial ke Tabel Users
    new_user = models.User(email=user.email, hashed_password=hashed_pw)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # 2. Simpan Nama Usaha ke Tabel UMKMProfile, dihubungkan dengan user_id
    new_profile = models.UMKMProfile(
        user_id=new_user.id,
        business_name=user.business_name
    )
    db.add(new_profile)
    db.commit()
    
    # 3. Kembalikan gabungan data agar Frontend bisa membacanya
    return {
        "id": new_user.id,
        "email": new_user.email,
        "business_name": new_profile.business_name
    }

# Endpoint POST /auth/login
@router.post("/login", response_model=schemas.Token)
def login_user(form_data: Annotated[OAuth2PasswordRequestForm, Depends()], db: db_dependency):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password salah",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = security.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

# Middleware
def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], db: db_dependency):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sesi telah habis atau token tidak valid",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, security.SECRET_KEY, algorithms=[security.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception
        
    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise credentials_exception
    return user

# Endpoint GET /auth/me untuk mengambil data profil ke Dashboard
@router.get("/me", response_model=schemas.UserResponse)
def read_users_me(current_user: Annotated[models.User, Depends(get_current_user)], db: db_dependency):
    # Cari profil usaha yang terkait dengan user ini
    profile = db.query(models.UMKMProfile).filter(models.UMKMProfile.user_id == current_user.id).first()
    
    # Gabungkan data untuk dikirim kembali ke Dashboard Frontend
    return {
        "id": current_user.id,
        "email": current_user.email,
        "business_name": profile.business_name if profile else None
    }