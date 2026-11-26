import os
from dotenv import load_dotenv
from google import genai

# 1. Paksa baca file .env
load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
print("Kunci yang terbaca:", api_key[:10] if api_key else "KOSONG")

# 2. Hubungkan ke Gemini menggunakan Client baru
try:
    client = genai.Client(api_key=api_key)

    # 3. Tes kirim sapaan (Kita gunakan model gemini-2.5-flash terbaru)
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents='Halo Gemini, balas pesan ini dengan 1 kalimat penyemangat untuk aplikasi SetujuAI UMKM!'
    )
    print("\n=== RESPON GEMINI BERHASIL ===")
    print(response.text)
except Exception as e:
    print("\n=== TERJADI KENDALA ===")
    print(e)