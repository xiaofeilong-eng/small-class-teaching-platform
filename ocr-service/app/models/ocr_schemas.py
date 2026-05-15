from pydantic import BaseModel
from typing import List, Optional


class OcrQuestion(BaseModel):
    """单题识别结果"""
    question_number: int
    content: str  # 题干文本
    max_score: Optional[float] = None  # 识别到的分值
    confidence: float = 0.0  # OCR置信度


class OcrAnswer(BaseModel):
    """学生答案识别结果"""
    question_number: int
    student_answer: str  # 学生作答内容
    score: Optional[float] = None  # 识别到的得分
    confidence: float = 0.0


class OcrResult(BaseModel):
    """单份试卷识别结果"""
    student_id: Optional[str] = None  # 识别到的学号
    questions: List[OcrQuestion] = []
    answers: List[OcrAnswer] = []
    overall_confidence: float = 0.0
    raw_text: str = ""


class OcrTaskRequest(BaseModel):
    """OCR任务请求"""
    images: List[str]  # base64 或文件路径列表
    subject: str = ""
    grade: str = ""


class OcrTaskResponse(BaseModel):
    """OCR任务响应"""
    task_id: str
    status: str = "processing"
    results: List[OcrResult] = []


class BatchOcrResponse(BaseModel):
    """批量OCR结果"""
    total: int
    completed: int
    results: List[OcrResult] = []
