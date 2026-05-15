from fastapi import APIRouter
from typing import List

router = APIRouter()


@router.post("/recommend-resources")
async def recommend_resources(data: dict):
    """
    基于学生薄弱知识点推荐教学资源
    data = { "weak_kp_ids": [1, 2, 3], "subject_id": 1, "grade_id": 2 }
    """
    # 简单推荐逻辑：基于薄弱知识点匹配资源
    # 实际使用时需要查询数据库
    return {
        "recommendations": [],
        "message": "资源推荐功能需要在主服务中查询数据库实现",
    }
