import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = Router();
router.use(authMiddleware);

const SYSTEM_PROMPT = '你是一位拥有20年教学经验的中国乡镇小学教研员。你擅长分析小学生学习数据，撰写教学诊断报告。你的语言风格亲切、朴实、实用，适合乡镇小学教师阅读。报告中只使用学号（不出现学生姓名），保护学生隐私。报告应包含具体可操作的教学建议。';

// 获取数据库中的活跃AI厂商配置
async function getActiveAIConfig() {
  return prisma.apiProvider.findFirst({ where: { isActive: true } });
}

// 统一调用AI
async function callAI(prompt: string) {
  const provider = await getActiveAIConfig();

  // 优先用数据库配置
  if (provider) {
    const response = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${provider.apiKey}` },
      body: JSON.stringify({
        model: provider.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7, max_tokens: 2000,
      }),
      signal: AbortSignal.timeout(30000),
    });
    const data = await response.json() as any;
    if (data?.choices?.[0]?.message?.content) {
      return data.choices[0].message.content;
    }
    throw new Error(data?.error?.message || 'AI返回格式异常');
  }

  // 降级：AI微服务
  const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:5002';
  const response = await fetch(`${aiServiceUrl}/api/ai/class-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  const data = await response.json() as { report: string };
  return data.report || '报告生成失败';
}

// ==================== 班级报告 ====================
router.post('/class-report', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.body;
    const session = await prisma.examSession.findUnique({
      where: { id: sessionId },
      include: { subject: true, grade: true, class: true, papers: { include: { questions: true } } },
    });
    if (!session || !session.papers[0]) { res.status(404).json({ error: '考试数据不存在' }); return; }

    const paper = session.papers[0];
    const answers = await prisma.studentAnswer.findMany({ where: { question: { paperId: paper.id } } });

    const studentScores: Record<number, number> = {};
    for (const a of answers) {
      if (!studentScores[a.studentId]) studentScores[a.studentId] = 0;
      studentScores[a.studentId] += Number(a.actualScore || 0);
    }
    const scores = Object.values(studentScores);
    const maxScore = Number(paper.totalScore) || 100;
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    const passRate = scores.length > 0 ? scores.filter((s) => s >= maxScore * 0.6).length / scores.length * 100 : 0;
    const excellentRate = scores.length > 0 ? scores.filter((s) => s >= maxScore * 0.9).length / scores.length * 100 : 0;

    const perQuestion = paper.questions.map((q) => {
      const qAnswers = answers.filter((a) => a.questionId === q.id);
      const avgQ = qAnswers.length > 0 ? qAnswers.reduce((s, a) => s + Number(a.actualScore || 0), 0) / qAnswers.length : 0;
      return { sortOrder: q.sortOrder, content: q.content.substring(0, 30), correctRate: Math.round((avgQ / Number(q.maxScore)) * 10000) / 100, maxScore: Number(q.maxScore) };
    });

    const classStudents = await prisma.student.findMany({ where: { classId: session.classId } });
    const studentIds = classStudents.map((s) => s.id);
    const mastery = await prisma.knowledgeMastery.findMany({
      where: { studentId: { in: studentIds }, subjectId: session.subjectId, source: 'auto' },
      include: { kp: true },
    });
    const kpStats: Record<number, { name: string; notMastered: number; total: number }> = {};
    for (const m of mastery) {
      if (!kpStats[m.kpId]) kpStats[m.kpId] = { name: m.kp.name, notMastered: 0, total: 0 };
      kpStats[m.kpId].total++;
      if (m.masteryLevel === 'not_mastered' || m.masteryLevel === 'basic') kpStats[m.kpId].notMastered++;
    }
    const weakPoints = Object.values(kpStats)
      .map((s) => ({ ...s, weakRate: Math.round((s.notMastered / s.total) * 100) }))
      .sort((a, b) => b.weakRate - a.weakRate).slice(0, 5);

    const prompt = `基于以下数据生成一份教学分析报告：

班级：${session.grade.name}${session.class.name}
学科：${session.subject.name}
考试：${session.name}
平均分：${Math.round(avgScore * 100) / 100}（满分${maxScore}）
及格率：${Math.round(passRate * 100) / 100}%
优秀率：${Math.round(excellentRate * 100) / 100}%

薄弱知识点Top5：
${weakPoints.map((p) => `- ${p.name}: ${p.weakRate}%未掌握`).join('\n')}

各题得分率：
${perQuestion.map((q) => `- 第${q.sortOrder}题(${q.content}): ${q.correctRate}% (满分${q.maxScore}分)`).join('\n')}

请生成报告，包括：
1. 整体情况概述
2. 各知识模块掌握分析
3. 重点薄弱环节及可能原因
4. 针对性教学建议（3-5条，具体可操作）
5. 需要重点关注的学生特征（仅学号）`;

    try {
      const report = await callAI(prompt);
      res.json({ report, stats: { avgScore: Math.round(avgScore * 100) / 100, passRate: Math.round(passRate * 100) / 100, excellentRate: Math.round(excellentRate * 100) / 100, maxScore, weakPoints } });
    } catch {
      const fallback = generateFallbackReport({ grade: session.grade.name, className: session.class.name, subject: session.subject.name, sessionName: session.name, avgScore, passRate, excellentRate, maxScore, weakPoints, perQuestion });
      res.json({ report: fallback, stats: { avgScore, passRate, excellentRate, maxScore, weakPoints } });
    }
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ==================== 学生报告 ====================
router.post('/student-report', async (req: Request, res: Response) => {
  try {
    const { studentId, subjectId } = req.body;
    const student = await prisma.student.findUnique({ where: { id: studentId }, include: { grade: true, class: true } });
    if (!student) { res.status(404).json({ error: '学生不存在' }); return; }

    const mastery = await prisma.knowledgeMastery.findMany({
      where: { studentId, ...(subjectId ? { subjectId } : {}) },
      include: { kp: true, subject: true },
    });
    const weakPoints = mastery.filter((m) => m.masteryLevel === 'not_mastered' || m.masteryLevel === 'basic')
      .map((m) => ({ name: m.kp.name, level: m.masteryLevel === 'not_mastered' ? '未掌握' : '初步掌握', subject: m.subject.name }));
    const subjects = [...new Set(mastery.map((m) => m.subject.name))].map((name) => ({
      subject: name,
      strength: mastery.filter((m) => m.subject.name === name && (m.masteryLevel === 'proficient' || m.masteryLevel === 'intermediate')).length + '个知识点掌握良好',
    }));

    const prompt = `基于以下数据为该学生生成个人学习建议：

学号：${student.studentNo}
年级班级：${student.grade.name}${student.class.name}

各学科知识掌握情况：
${subjects.map((s) => `- ${s.subject}: ${s.strength}`).join('\n')}

主要薄弱知识点：
${weakPoints.slice(0, 5).map((w) => `- ${w.subject} - ${w.name}: ${w.level}`).join('\n')}

请生成个性化的学习建议，包括：
1. 学习现状总结
2. 重点提升方向
3. 具体学习建议（3-5条）
4. 推荐的学习资源类型`;

    try {
      const report = await callAI(prompt);
      res.json({ report, student: { studentNo: student.studentNo, grade: student.grade.name, className: student.class.name } });
    } catch {
      res.json({
        report: `## ${student.studentNo} 学习报告\n\n### 已识别的薄弱知识点：\n${weakPoints.map((w) => `- ${w.subject} - ${w.name}: ${w.level}`).join('\n')}\n\n> 注：AI服务暂不可用，请检查AI厂商配置。`,
        student: { studentNo: student.studentNo, grade: student.grade.name, className: student.class.name },
      });
    }
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

function generateFallbackReport(data: any): string {
  const weakText = data.weakPoints.map((w: any, i: number) => `${i + 1}. ${w.name} — ${w.weakRate}%`).join('\n');
  return `# ${data.grade}${data.className} ${data.subject} 学情分析报告

## 整体情况
- 考试：${data.sessionName}
- 平均分：${data.avgScore}（满分${data.maxScore || 100}）
- 及格率：${data.passRate}%
- 优秀率：${data.excellentRate}%

## 薄弱知识点Top5
${weakText}

## 教学建议
1. 针对薄弱知识点设计专项练习
2. 利用资源库中匹配的教学资源辅助教学
3. 对薄弱学生进行个别辅导
4. 下次考试时重点关注以上知识点
5. 建议使用分层教学策略，因材施教

> 此报告由系统自动生成。如需AI智能分析，请在「AI厂商管理」中配置大模型API Key。`;
}

// ==================== AI学习路径规划 ====================
router.post('/learning-path', async (req: Request, res: Response) => {
  try {
    const { studentId, subjectId } = req.body;
    if (!studentId) { res.status(400).json({ error: '请提供学生ID' }); return; }

    const student = await prisma.student.findUnique({ where: { id: studentId }, include: { grade: true, class: true } });
    if (!student) { res.status(404).json({ error: '学生不存在' }); return; }

    // 获取知识掌握度
    const mastery = await prisma.knowledgeMastery.findMany({
      where: { studentId, ...(subjectId ? { subjectId } : {}) },
      include: { kp: true, subject: true },
      orderBy: [{ masteryLevel: 'asc' }],
    });

    const levelOrder: Record<string, number> = { not_mastered: 1, basic: 2, intermediate: 3, proficient: 4 };
    const weakKps = mastery.filter(m => levelOrder[m.masteryLevel] <= 2).slice(0, 10);
    const strongKps = mastery.filter(m => levelOrder[m.masteryLevel] >= 3);

    // 判断学生类型
    const totalKps = mastery.length;
    const proficientCount = mastery.filter(m => m.masteryLevel === 'proficient').length;
    const notMasteredCount = mastery.filter(m => m.masteryLevel === 'not_mastered').length;
    let studentType = '中等生';
    if (proficientCount > totalKps * 0.6) studentType = '优等生';
    else if (notMasteredCount > totalKps * 0.3 || (totalKps > 0 && proficientCount === 0)) studentType = '学困生';

    // 获取知识点关联
    let correlations: any[] = [];
    if (subjectId) {
      const corrData = await prisma.knowledgeMastery.findMany({
        where: { subjectId, kp: { isLeaf: true } },
        select: { studentId: true, kpId: true, masteryLevel: true },
      });
      // 简化关联计算：仅统计弱项知识点的共现
      const weakKpIds = new Set(weakKps.map(k => k.kpId));
      const relatedKps = new Map<number, number>();
      for (const c of corrData) {
        if (!weakKpIds.has(c.kpId)) {
          const count = relatedKps.get(c.kpId) || 0;
          relatedKps.set(c.kpId, count + (levelOrder[c.masteryLevel] || 0));
        }
      }
      correlations = Array.from(relatedKps.entries())
        .sort((a, b) => a[1] - b[1])
        .slice(0, 5);
    }

    // AI生成学习路径
    const weakList = weakKps.map(k => `${k.subject.name}-${k.kp.name}(${k.masteryLevel === 'not_mastered' ? '未掌握' : '初步掌握'})`).join('、');
    const strongList = strongKps.slice(0, 3).map(k => k.kp.name).join('、');
    const prompt = `为该学生生成个性化学习路径规划：

学号：${student.studentNo}  年级：${student.grade.name}${student.class.name}
学生类型：${studentType}
已掌握知识点：${strongList || '暂无'}
薄弱知识点(按严重程度排序)：${weakList}
${correlations.length > 0 ? '与薄弱点相关的知识点：' + correlations.map(c => `KpId:${c[0]}`).join('、') : ''}

请生成以下JSON格式的学习路径（只返回JSON，不要其他内容）：
{
  "studentType": "${studentType}",
  "overallAdvice": "总体学习建议(100字内)",
  "steps": [
    {
      "order": 1,
      "kpName": "知识点名称",
      "reason": "为什么先学这个(关联分析)",
      "suggestedActions": ["行动1", "行动2"],
      "estimatedTime": "2天"
    }
  ]
}
要求：
1. 最多5个步骤，按优先级排序
2. 学困生从最基础的知识点开始，优等生可安排拓展内容
3. 考虑知识点关联：先修复前置知识再攻坚后续知识
4. suggestedActions要具体可执行，包含：观看视频/完成练习/请教老师/做笔记等
5. 语言朴实，适合乡镇小学教师和家长阅读`;

    try {
      const report = await callAI(prompt);
      // 尝试解析JSON，失败则返回原始文本
      try {
        const json = JSON.parse(report.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());
        res.json({ learningPath: { ...json, source: 'ai' }, student: { studentNo: student.studentNo, grade: student.grade.name, className: student.class.name } });
      } catch {
        res.json({ learningPath: { studentType, overallAdvice: report, steps: [], source: 'ai' }, student: { studentNo: student.studentNo, grade: student.grade.name, className: student.class.name } });
      }
    } catch {
      // 降级：本地生成学习路径
      const steps = weakKps.slice(0, 5).map((k, i) => ({
        order: i + 1,
        kpName: k.kp.name,
        kpId: k.kpId,
        subjectName: k.subject.name,
        reason: i === 0 ? '最薄弱的基础知识点，优先攻克' : `第${i + 1}个薄弱点，建议在掌握前置知识后学习`,
        suggestedActions: ['观看国家中小学智慧教育平台对应微课', '完成教材配套练习', '请老师当面指导答疑'],
        estimatedTime: '2-3天',
        masteryLevel: k.masteryLevel === 'not_mastered' ? '未掌握' : '初步掌握',
      }));
      res.json({
        learningPath: {
          studentType, source: 'fallback',
          overallAdvice: `该生共有${weakKps.length}个薄弱知识点需要重点关注。${studentType === '学困生' ? '建议从最基础的知识点开始，每天安排30分钟专项练习。' : '建议按关联顺序逐个攻克薄弱点。'}`,
          steps,
        },
        student: { studentNo: student.studentNo, grade: student.grade.name, className: student.class.name },
      });
    }
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

export default router;
