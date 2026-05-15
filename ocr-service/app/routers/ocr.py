import os
import uuid
import logging
from typing import List
from fastapi import APIRouter, UploadFile, File, Form
from fastapi.responses import JSONResponse

from app.config import UPLOAD_DIR
from app.services.paddle_ocr import recognize_image, recognize_batch
from app.models.ocr_schemas import OcrResult, BatchOcrResponse

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/recognize", response_model=OcrResult)
async def recognize_single(file: UploadFile = File(...)):
    """
    识别单张试卷照片
    """
    # 保存上传文件
    ext = os.path.splitext(file.filename or "image.jpg")[1]
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)

    try:
        result = recognize_image(filepath)
        return result
    except Exception as e:
        logger.exception("OCR识别失败")
        return JSONResponse(
            status_code=500,
            content={"error": f"识别失败: {str(e)}"},
        )


@router.post("/recognize-batch", response_model=BatchOcrResponse)
async def recognize_batch_endpoint(files: List[UploadFile] = File(...)):
    """
    批量识别多张试卷照片
    """
    filepaths = []
    for file in files:
        ext = os.path.splitext(file.filename or "image.jpg")[1]
        filename = f"{uuid.uuid4().hex}{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)
        content = await file.read()
        with open(filepath, "wb") as f:
            f.write(content)
        filepaths.append(filepath)

    results = recognize_batch(filepaths)

    return BatchOcrResponse(
        total=len(files),
        completed=len([r for r in results if r.student_id]),
        results=results,
    )


@router.get("/health")
async def health_check():
    """检查OCR服务健康状态"""
    try:
        from app.services.paddle_ocr import get_ocr
        get_ocr()
        return {"status": "ok", "model_loaded": True}
    except Exception as e:
        return {"status": "error", "message": str(e)}
