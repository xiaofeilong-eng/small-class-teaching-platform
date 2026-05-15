import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getDashboardData(teacherId?: string) {
  const [examCount, resourceCount, studentCount, masteryTotal] = await Promise.all([
    prisma.examSession.count(),
    prisma.resource.count(),
    prisma.student.count(),
    prisma.knowledgeMastery.count(),
  ]);

  // 薄弱知识点数（未掌握率>30%的知识点）
  const weakKps = await prisma.knowledgeMastery.groupBy({
    by: ['kpId'],
    _count: { id: true },
    where: { masteryLevel: 'not_mastered' },
  });
  const totalKps = await prisma.knowledgeMastery.groupBy({
    by: ['kpId'],
    _count: { id: true },
  });
  let weakCount = 0;
  const kpTotalMap: Record<number,number> = {};
  for (const t of totalKps) kpTotalMap[t.kpId] = t._count.id;
  for (const w of weakKps) {
    if (w._count.id / (kpTotalMap[w.kpId] || 1) > 0.3) weakCount++;
  }

  // 进步率：所有班级最近一次考试均分 vs 首次考试均分
  const sessions = await prisma.examSession.findMany({
    where: { testType: 'comprehensive' },
    orderBy: { testDate: 'asc' },
    include: { papers: true },
  });
  let progressRate = 0;
  if (sessions.length >= 2) {
    const classExams = new Map<number, any[]>();
    for (const s of sessions) {
      if (!classExams.has(s.classId)) classExams.set(s.classId, []);
      classExams.get(s.classId)!.push(s);
    }
    const rates: number[] = [];
    for (const [_, exams] of classExams) {
      if (exams.length < 2) continue;
      const first = exams[0], last = exams[exams.length - 1];
      const getScores = async (e: any) => {
        if (!e.papers?.[0]) return [];
        const ans = await prisma.studentAnswer.findMany({ where: { question: { paperId: e.papers[0].id } } });
        const ss: Record<number,number> = {};
        for (const a of ans) ss[a.studentId] = (ss[a.studentId] || 0) + Number(a.actualScore || 0);
        return Object.values(ss);
      };
      const fS = await getScores(first), lS = await getScores(last);
      const fM = fS.length ? fS.reduce((a,b)=>a+b,0)/fS.length : 0;
      const lM = lS.length ? lS.reduce((a,b)=>a+b,0)/lS.length : 0;
      if (fM > 0) rates.push((lM - fM) / fM * 100);
    }
    progressRate = rates.length ? +(rates.reduce((a,b)=>a+b,0)/rates.length).toFixed(1) : 0;
  }

  // 最近成绩趋势（最近10场综合测试均分，按日期）
  const recentSessions = sessions.slice(-10);
  const trend: Array<{ date: string; avgScore: number; passRate: number }> = [];
  for (const s of recentSessions) {
    if (!s.papers?.[0]) continue;
    const ans = await prisma.studentAnswer.findMany({ where: { question: { paperId: s.papers[0].id } } });
    const ss: Record<number,number> = {};
    for (const a of ans) ss[a.studentId] = (ss[a.studentId] || 0) + Number(a.actualScore || 0);
    const scores = Object.values(ss);
    const max = Number(s.papers[0].totalScore) || 10;
    trend.push({
      date: s.testDate.toISOString().split('T')[0],
      avgScore: scores.length ? +(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1) : 0,
      passRate: scores.length ? +((scores.filter(x=>x>=max*0.6).length/scores.length)*100).toFixed(0) : 0,
    });
  }

  // 班级薄弱知识点Top5
  const weakList = await prisma.knowledgeMastery.findMany({
    where: { masteryLevel: { in: ['not_mastered', 'basic'] } },
    include: { kp: true },
    take: 200,
  });
  const kpWeak: Record<number, { name: string; count: number }> = {};
  for (const w of weakList) {
    if (!kpWeak[w.kpId]) kpWeak[w.kpId] = { name: w.kp.name, count: 0 };
    kpWeak[w.kpId].count++;
  }
  const top5Weak = Object.values(kpWeak).sort((a,b) => b.count - a.count).slice(0, 5);

  // 最近操作记录
  const recentSessionsList = await prisma.examSession.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { subject: true, grade: true, class: true },
  });
  const recentActivities = recentSessionsList.map(s => ({
    date: s.createdAt.toISOString().split('T')[0],
    action: `创建${s.grade.name}${s.class.name} ${s.subject.name}考试`,
    name: s.name,
  }));

  return {
    stats: {
      examCount,
      resourceCount,
      weakCount,
      progressRate,
      studentCount,
    },
    trend,
    top5Weak,
    recentActivities,
  };
}
