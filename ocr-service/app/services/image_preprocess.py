import cv2
import numpy as np
from PIL import Image
import io


def preprocess_exam_image(image_data: bytes) -> np.ndarray:
    """
    试卷图像预处理：
    1. 灰度化
    2. 自适应二值化
    3. 去噪
    4. 倾斜校正
    """
    nparr = np.frombuffer(image_data, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        raise ValueError("无法解析图像")

    # 灰度化
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # 自适应二值化
    binary = cv2.adaptiveThreshold(
        gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY, 11, 2
    )

    # 去噪
    denoised = cv2.fastNlMeansDenoising(binary, None, 10, 7, 21)

    return denoised


def detect_layout(image: np.ndarray) -> dict:
    """
    检测试卷布局，返回题目区域、答案区域、学号区域
    使用轮廓检测简单实现
    """
    contours, _ = cv2.findContours(image, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    regions = []
    for cnt in contours:
        x, y, w, h = cv2.boundingRect(cnt)
        if w > 100 and h > 10:  # 过滤小噪点
            regions.append({
                "x": int(x), "y": int(y),
                "width": int(w), "height": int(h),
                "area": int(w * h),
            })

    # 按位置排序（从上到下）
    regions.sort(key=lambda r: r["y"])

    height = image.shape[0]
    top_region = [r for r in regions if r["y"] < height * 0.15]  # 顶部=学号区
    mid_region = [r for r in regions if height * 0.15 <= r["y"] < height * 0.9]  # 中部=题目+答案
    bottom_region = [r for r in regions if r["y"] >= height * 0.9]  # 底部=可能的总分

    return {
        "id_region": top_region,
        "content_regions": mid_region,
        "bottom_region": bottom_region,
        "all_regions": regions,
    }


def get_image_for_ocr(image_data: bytes) -> np.ndarray:
    """获取用于OCR的优化图像"""
    return preprocess_exam_image(image_data)
