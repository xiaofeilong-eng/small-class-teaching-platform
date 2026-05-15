"""
DeepSeek API 客户端
用于生成教学分析报告
"""
import logging
from openai import OpenAI
from app.config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """你是一位拥有20年教学经验的中国乡镇小学教研员。
你擅长分析小学生学习数据，撰写教学诊断报告。
你的语言风格亲切、朴实、实用，适合乡镇小学教师阅读。
报告中只使用学号（不出现学生姓名），保护学生隐私。
报告应包含具体可操作的教学建议。"""


def get_client() -> OpenAI:
    return OpenAI(api_key=DEEPSEEK_API_KEY, base_url=DEEPSEEK_BASE_URL)


def generate_class_report(data: dict) -> str:
    """
    生成班级学情分析报告
    data 包含:
    - grade, class_name, subject, session_name
    - avg_score, pass_rate, excellent_rate
    - weak_points: [{name, weak_rate}]
    - per_question: [{sortOrder, correctRate, content}]
    - comparison: 与上次考试对比
    """
    client = get_client()

    prompt = f"""基于以下数据生成一份教学分析报告：

班级：{data.get('grade', '')}{data.get('class_name', '')}
学科：{data.get('subject', '')}
考试：{data.get('session_name', '')}
平均分：{data.get('avg_score', 0)}
及格率：{data.get('pass_rate', 0)}%
优秀率：{data.get('excellent_rate', 0)}%

薄弱知识点Top5：
{chr(10).join([f"- {p['name']}: {p['weak_rate']}%未掌握" for p in data.get('weak_points', [])])}

各题得分率：
{chr(10).join([f"- 第{q['sortOrder']}题({q['content'][:20]}): {q['correctRate']}%" for q in data.get('per_question', [])])}

请生成报告，包括：
1. 整体情况概述（1句话总结）
2. 各知识模块掌握分析
3. 重点薄弱环节及可能原因
4. 针对性教学建议（3-5条，具体可操作）
5. 需要重点关注的3-5名学生特征（仅用学号描述）"""

    try:
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            temperature=0.7,
            max_tokens=2000,
        )
        return response.choices[0].message.content or "报告生成失败"
    except Exception as e:
        logger.exception("AI报告生成失败")
        return f"报告生成失败: {str(e)}\n\n请确保DEEPSEEK_API_KEY已正确配置。"


def generate_student_report(data: dict) -> str:
    """
    生成学生个人学习报告
    """
    client = get_client()

    prompt = f"""基于以下数据为该学生生成个人学习建议：

学号：{data.get('student_no', '')}
年级班级：{data.get('grade', '')}{data.get('class_name', '')}

各学科知识掌握情况：
{chr(10).join([f"- {s.get('subject', '')}: {s.get('strength', '')}" for s in data.get('subjects', [])])}

主要薄弱知识点：
{chr(10).join([f"- {w.get('name', '')}: 掌握等级 {w.get('level', '')}" for w in data.get('weak_points', [])])}

请生成个性化的学习建议，包括：
1. 学习现状总结
2. 重点提升方向
3. 具体学习建议（3-5条）
4. 推荐的学习资源类型"""

    try:
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            temperature=0.7,
            max_tokens=1500,
        )
        return response.choices[0].message.content or "报告生成失败"
    except Exception as e:
        logger.exception("AI报告生成失败")
        return f"报告生成失败: {str(e)}"
