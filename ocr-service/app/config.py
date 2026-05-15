import os

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

# OCR 配置
OCR_LANG = "ch"
OCR_USE_ANGLE_CLS = True
OCR_USE_GPU = os.getenv("OCR_USE_GPU", "false").lower() == "true"
OCR_DET_THRESH = 0.3
