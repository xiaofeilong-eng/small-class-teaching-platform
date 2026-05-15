FROM python:3.10-slim

WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# 安装 Python 依赖
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 预下载 PaddleOCR 模型 (可选，加速首次启动)
RUN python -c "from paddleocr import PaddleOCR; ocr = PaddleOCR(lang='ch', use_angle_cls=True)" 2>/dev/null || true

# 复制应用代码
COPY app/ ./app/

EXPOSE 5001

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "5001"]
