from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.services.llm_client import generate_class_report, generate_student_report

router = APIRouter()


class ClassReportRequest(BaseModel):
    grade: str = ""
    class_name: str = ""
    subject: str = ""
    session_name: str = ""
    avg_score: float = 0
    pass_rate: float = 0
    excellent_rate: float = 0
    weak_points: List[dict] = []
    per_question: List[dict] = []
    comparison: Optional[str] = None


class StudentReportRequest(BaseModel):
    student_no: str = ""
    grade: str = ""
    class_name: str = ""
    subjects: List[dict] = []
    weak_points: List[dict] = []


@router.post("/class-report")
async def class_report(req: ClassReportRequest):
    """生成班级学情分析报告"""
    try:
        report = generate_class_report(req.model_dump())
        return {"report": report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/student-report")
async def student_report(req: StudentReportRequest):
    """生成学生个人学习报告"""
    try:
        report = generate_student_report(req.model_dump())
        return {"report": report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
