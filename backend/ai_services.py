import os
import cv2
import base64
from ultralytics import YOLO
from transformers import pipeline

print("Memuat model AI ke dalam memori... (Ini mungkin memakan waktu beberapa detik)")

# Load Model
yolo_model = YOLO("models/best.pt") 
sentiment_analyzer = pipeline(
    "sentiment-analysis",
    model="w11wo/indonesian-roberta-base-sentiment-classifier"
)

def analyze_image(image_path: str):
    # 1. AI YOLOv8 Menganalisis Gambar
    results = yolo_model(image_path, conf=0.1)
    detected_items = []
    
    # 2. Ambil data teks (Nama cacat & Akurasi)
    for r in results:
        for box in r.boxes:
            class_id = int(box.cls[0])
            class_name = yolo_model.names[class_id]
            confidence = round(float(box.conf[0]) * 100, 2)
            detected_items.append({"label": class_name, "confidence": f"{confidence}%"})
            
    # 3. EKSTRAK GAMBAR: Ambil gambar yang sudah ada kotak merahnya (Plot)
    annotated_img = results[0].plot()
    
    # 4. ENCODE: Ubah gambar menjadi format Base64 agar bisa masuk ke dalam JSON
    _, buffer = cv2.imencode('.jpg', annotated_img)
    img_base64 = base64.b64encode(buffer).decode('utf-8')
            
    # Bersihkan file asli di server
    if os.path.exists(image_path):
        os.remove(image_path)
            
    # 5. KEMBALIKAN PAKET LENGKAP (Teks Analitik + Gambar Visual)
    return {
        "status": "success", 
        "model": "YOLOv8-Nano (Base)", 
        "detections": detected_items,
        "image_base64": f"data:image/jpeg;base64,{img_base64}"
    }

def analyze_text(text: str):
    result = sentiment_analyzer(text)
    return {"status": "success", "model": "IndoRoBERTa (Base)", "sentiment": result}