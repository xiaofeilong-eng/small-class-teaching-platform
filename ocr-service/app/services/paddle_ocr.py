"""
PaddleOCR 3.0 封装服务
支持：印刷体中文、手写中文、表格检测、版面分析
"""
import logging
from typing import List, Optional
from paddleocr import PaddleOCR

from app.config import OCR_LANG, OCR_USE_ANGLE_CLS, OCR_USE_GPU, OCR_DET_THRESH
from app.models.ocr_schemas import OcrResult, OcrQuestion, OcrAnswer

logger = logging.getLogger(__name__)

# 全局单例
_ocr_instance: Optional[PaddleOCR] = None


def get_ocr() -> PaddleOCR:
    """获取 PaddleOCR 实例（懒加载单例）"""
    global _ocr_instance
    if _ocr_instance is None:
        logger.info("初始化 PaddleOCR (lang=%s, gpu=%s)...", OCR_LANG, OCR_USE_GPU)
        _ocr_instance = PaddleOCR(
            use_angle_cls=OCR_USE_ANGLE_CLS,
            lang=OCR_LANG,
            use_gpu=OCR_USE_GPU,
            det_db_thresh=OCR_DET_THRESH,
            rec_batch_num=6,
            show_log=False,
        )
        logger.info("PaddleOCR 初始化完成")
    return _ocr_instance


def recognize_image(image_path: str) -> OcrResult:
    """
    识别单张试卷图片
    返回：学号、题目列表、答案列表
    """
    ocr = get_ocr()
    result = ocr.ocr(image_path, cls=True)

    if not result or not result[0]:
        return OcrResult(raw_text="未识别到文字")

    # 收集所有识别到的文本行
    all_lines = []
    for line_group in result:
        for line in line_group:
            bbox, (text, confidence) = line
            all_lines.append({
                "text": text,
                "confidence": confidence,
                "bbox": bbox,
                "center_y": (bbox[0][1] + bbox[2][1]) / 2,
            })

    if not all_lines:
        return OcrResult(raw_text="未识别到文字")

    # 按垂直位置排序
    all_lines.sort(key=lambda l: l["center_y"])

    # 提取学号（通常在顶部）
    student_id = None
    for line in all_lines[:3]:
        text = line["text"]
        # 匹配学号模式（数字串）
        import re
        id_match = re.search(r'(\d{6,12})', text)
        if id_match:
            student_id = id_match.group(1)
            break

    # 提取问答区域
    raw_text = "\n".join([l["text"] for l in all_lines])
    avg_confidence = sum(l["confidence"] for l in all_lines) / len(all_lines) if all_lines else 0

    # 尝试分析题目和答案
    questions, answers = parse_qa_pairs(all_lines)

    return OcrResult(
        student_id=student_id,
        questions=questions,
        answers=answers,
        overall_confidence=round(avg_confidence, 4),
        raw_text=raw_text,
    )


def parse_qa_pairs(lines: list) -> tuple:
    """
    从识别文本行中解析题目和答案
    简单启发式：
    - 包含"题"、"问"、题号 等 → 题目
    - 手写区域、数字 → 答案
    """
    questions = []
    answers = []
    q_num = 0

    for i, line in enumerate(lines):
        text = line["text"]
        conf = line["confidence"]

        # 判断是否为题目行
        if any(kw in text for kw in ["题", "、", ".", "．", "（", "）", "问"]):
            q_num += 1
            # 尝试提取分值
            import re
            score_match = re.search(r'[（(](\d+)\s*分[)）]', text)
            max_score = float(score_match.group(1)) if score_match else None

            questions.append(OcrQuestion(
                question_number=q_num,
                content=text,
                max_score=max_score,
                confidence=round(conf, 4),
            ))
        else:
            # 可能是答案
            answers.append(OcrAnswer(
                question_number=q_num if q_num > 0 else 1,
                student_answer=text,
                confidence=round(conf, 4),
            ))

    return questions, answers


def recognize_batch(image_paths: List[str]) -> List[OcrResult]:
    """批量识别多张试卷"""
    results = []
    for path in image_paths:
        try:
            result = recognize_image(path)
            results.append(result)
        except Exception as e:
            logger.error("识别失败 %s: %s", path, str(e))
            results.append(OcrResult(raw_text=f"识别失败: {str(e)}"))
    return results
