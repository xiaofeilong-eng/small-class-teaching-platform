import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ==================== 统计工具函数 ====================

function mean(arr: number[]): number {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

function median(arr: number[]): number {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function mode(arr: number[]): number[] {
  const freq: Record<number, number> = {};
  let maxFreq = 0;
  for (const v of arr) { freq[v] = (freq[v] || 0) + 1; maxFreq = Math.max(maxFreq, freq[v]); }
  return Object.entries(freq).filter(([, c]) => c === maxFreq).map(([v]) => Number(v));
}

function variance(arr: number[], m?: number): number {
  if (arr.length < 2) return 0;
  const avg = m ?? mean(arr);
  return arr.reduce((s, v) => s + (v - avg) ** 2, 0) / (arr.length - 1); // 样本方差
}

function stdDev(arr: number[], m?: number): number {
  return Math.sqrt(variance(arr, m));
}

function skewness(arr: number[], m?: number, sd?: number): number {
  if (arr.length < 3) return 0;
  const avg = m ?? mean(arr);
  const s = sd ?? stdDev(arr, avg);
  if (s === 0) return 0;
  const n = arr.length;
  return (n / ((n - 1) * (n - 2))) * arr.reduce((sum, v) => sum + ((v - avg) / s) ** 3, 0);
}

function kurtosis(arr: number[], m?: number, sd?: number): number {
  if (arr.length < 4) return 0;
  const avg = m ?? mean(arr);
  const s = sd ?? stdDev(arr, avg);
  if (s === 0) return 0;
  const n = arr.length;
  const t1 = (n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3));
  const t2 = arr.reduce((sum, v) => sum + ((v - avg) / s) ** 4, 0);
  const t3 = (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
  return t1 * t2 - t3;
}

function percentile(arr: number[], p: number): number {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (idx - lo) * (sorted[hi] - sorted[lo]);
}

// ==================== 分析说明生成器 ====================

interface MethodNote {
  method: string;
  formula: string;
  meaning: string;
  suggestion: string;
}

function sdNote(sd: number, mean: number): MethodNote {
  const cv = mean > 0 ? (sd / mean) * 100 : 0;
  let suggestion = '班级成绩较为集中，教学进度统一。';
  if (cv > 30) suggestion = '班级两极分化严重，建议实施分层教学，对后进生进行个别辅导。';
  else if (cv > 20) suggestion = '存在一定分化，建议关注低分段学生，适当调整教学节奏。';
  return {
    method: '标准差（Standard Deviation）',
    formula: `s = √[Σ(xᵢ - x̄)² / (n - 1)] = ${sd.toFixed(2)}，变异系数 CV = ${cv.toFixed(1)}%`,
    meaning: `标准差衡量成绩离散程度。CV = (标准差/均分)×100%。CV<15%为集中，15-25%为较集中，25-35%为较分散，>35%为严重分散。当前CV=${cv.toFixed(1)}%。`,
    suggestion,
  };
}

function skewnessNote(sk: number): MethodNote {
  let meaning = '成绩分布基本对称，呈正态分布。';
  let suggestion = '教学正常进行，关注两端学生即可。';
  if (sk < -0.5) {
    meaning = `偏度=${sk.toFixed(2)}，负偏态（左偏）。成绩集中在高分段，试卷偏容易或学生整体掌握较好。`;
    suggestion = '可适当提高教学难度，增加挑战性内容。检查是否有满分过多导致天花板效应。';
  } else if (sk > 0.5) {
    meaning = `偏度=${sk.toFixed(2)}，正偏态（右偏）。成绩集中在低分段，试卷偏难或多数学生未掌握核心知识。`;
    suggestion = '建议重新讲解核心知识点，降低教学难度，增加基础练习。检查试卷是否超纲。';
  }
  return {
    method: '偏度（Skewness）',
    formula: `Sk = [n/((n-1)(n-2))] × Σ[(xᵢ - x̄)/s]³ = ${sk.toFixed(2)}`,
    meaning,
    suggestion,
  };
}

function reliabilityNote(alpha: number): MethodNote {
  let level: string, meaning: string, suggestion: string;
  if (alpha >= 0.9) {
    level = '优秀'; meaning = '试卷内部一致性极好，各题测量同一知识领域的稳定性很高。'; suggestion = '试卷质量优秀，可继续使用当前命题方式。';
  } else if (alpha >= 0.8) {
    level = '良好'; meaning = '试卷内部一致性较好，题目整体协调。'; suggestion = '可微调个别区分度低的题目。';
  } else if (alpha >= 0.6) {
    level = '可接受'; meaning = '试卷可接受使用，但存在一些不协调的题目。'; suggestion = '建议检查区分度<0.2的题目，考虑修改或删除。';
  } else {
    level = '不足'; meaning = '试卷内部一致性较差，题目可能测量了不同维度的知识，或存在表述不清。'; suggestion = '建议重新审视试卷结构，检查题目是否围绕同一教学目标。增加题目数量可提升信度。';
  }
  return {
    method: '克隆巴赫α信度系数（Cronbach\'s Alpha）',
    formula: `α = k/(k-1) × [1 - Σsᵢ²/sₜ²] = ${alpha.toFixed(3)}`,
    meaning: `信度等级：${level}。${meaning}（k=题目数，sᵢ²=各题方差，sₜ²=总分方差）`,
    suggestion,
  };
}

function difficultyNote(d: number): { level: string; meaning: string } {
  if (d >= 0.85) return { level: '容易', meaning: '大部分学生答对，适合检测基础知识的掌握。若为选拔性考试可适当增加难度。' };
  if (d >= 0.7) return { level: '适中', meaning: '难度适中，大部分学生能够解答。适合期中/期末考试。' };
  if (d >= 0.4) return { level: '偏难', meaning: '题目有一定挑战性，仅部分学生答对。需确认是否为教学重点。' };
  return { level: '很难', meaning: '仅少数学生答对。检查题目是否超纲、表述不清或涉及未教授内容。' };
}

function discriminationNote(d: number): { level: string; meaning: string; suggestion: string } {
  if (d >= 0.4) return { level: '优秀', meaning: '能很好区分高水平与低水平学生。', suggestion: '保留此题，是高质量的筛选性题目。' };
  if (d >= 0.3) return { level: '良好', meaning: '能较好区分学生水平。', suggestion: '题目质量良好，可保留。' };
  if (d >= 0.2) return { level: '一般', meaning: '区分能力一般，需关注。', suggestion: '检查题目是否表述清晰，选项是否有迷惑性。可修改后保留。' };
  return { level: '差', meaning: '无法区分学生水平，高水平与低水平学生得分接近。', suggestion: '建议修改或删除此题。可能是题目太容易、太难，或答案有争议。' };
}

// ==================== 帮助函数：获取考试成绩 ====================

async function getExamScores(sessionId: number) {
  const paper = await prisma.examPaper.findUnique({
    where: { sessionId },
    include: {
      questions: true,
      session: { include: { subject: true, grade: true, class: true } },
    },
  });
  if (!paper) return null;

  const answers = await prisma.studentAnswer.findMany({
    where: { question: { paperId: paper.id } },
    include: { student: true },
  });

  // 按学生分组
  const studentMap = new Map<number, { student: any; questionScores: Map<number, number>; total: number }>();
  for (const a of answers) {
    if (!studentMap.has(a.studentId)) {
      studentMap.set(a.studentId, { student: a.student, questionScores: new Map(), total: 0 });
    }
    const s = studentMap.get(a.studentId)!;
    s.questionScores.set(a.questionId, Number(a.actualScore || 0));
    s.total += Number(a.actualScore || 0);
  }

  return { paper, answers, studentMap };
}

// ==================== 1. 高级班级统计 ====================

export async function getAdvancedClassStats(sessionId: number) {
  const data = await getExamScores(sessionId);
  if (!data) throw new Error('考试数据不存在');

  const { paper, studentMap } = data;
  const scores = Array.from(studentMap.values()).map((s) => s.total);
  const m = mean(scores);
  const sd = stdDev(scores, m);
  const sk = skewness(scores, m, sd);
  const maxPossible = Number(paper.totalScore) || 100;
  const passLine = maxPossible * 0.6;
  const excellentLine = maxPossible * 0.9;
  const lowLine = maxPossible * 0.3;

  return {
    basic: {
      count: scores.length,
      mean: +m.toFixed(2),
      median: +median(scores).toFixed(2),
      mode: mode(scores).map((v) => +v.toFixed(1)),
      stdDev: +sd.toFixed(2),
      variance: +variance(scores, m).toFixed(2),
      range: { min: Math.min(...scores), max: Math.max(...scores) },
      sum: scores.reduce((a, b) => a + b, 0),
    },
    distribution: {
      skewness: +sk.toFixed(3),
      kurtosis: +kurtosis(scores, m, sd).toFixed(3),
      normality: Math.abs(sk) < 0.5 ? '近似正态分布' : Math.abs(sk) < 1 ? '轻度偏态' : '明显偏态',
    },
    percentiles: {
      p10: +percentile(scores, 10).toFixed(1),
      p25: +percentile(scores, 25).toFixed(1),
      p50: +percentile(scores, 50).toFixed(1),
      p75: +percentile(scores, 75).toFixed(1),
      p90: +percentile(scores, 90).toFixed(1),
    },
    rates: {
      passRate: +((scores.filter((s) => s >= passLine).length / scores.length) * 100).toFixed(1),
      excellentRate: +((scores.filter((s) => s >= excellentLine).length / scores.length) * 100).toFixed(1),
      lowRate: +((scores.filter((s) => s < lowLine).length / scores.length) * 100).toFixed(1),
    },
    scoreDistribution: (() => {
      const bins = 10;
      const binWidth = maxPossible / bins;
      const dist: Array<{ range: string; count: number; percent: number }> = [];
      for (let i = 0; i < bins; i++) {
        const lo = +(i * binWidth).toFixed(0);
        const hi = +((i + 1) * binWidth).toFixed(0);
        const count = scores.filter((s) => s >= lo && (i < bins - 1 ? s < hi : s <= hi)).length;
        dist.push({ range: `${lo}-${hi}`, count, percent: +((count / scores.length) * 100).toFixed(1) });
      }
      return dist;
    })(),
    perQuestion: paper.questions.sort((a, b) => a.sortOrder - b.sortOrder).map((q) => {
      const qScores = Array.from(studentMap.values()).map((s) => s.questionScores.get(q.id) || 0);
      const qm = mean(qScores);
      return {
        questionId: q.id, sortOrder: q.sortOrder, content: q.content.substring(0, 40),
        maxScore: Number(q.maxScore), avgScore: +qm.toFixed(2),
        scoreRate: +((qm / Number(q.maxScore)) * 100).toFixed(1),
        stdDev: +stdDev(qScores, qm).toFixed(2),
      };
    }),
    descriptions: [
      sdNote(sd, m),
      skewnessNote(sk),
    ],
    session: { id: paper.session.id, name: paper.session.name, subject: paper.session.subject.name, grade: paper.session.grade.name, className: paper.session.class.name },
  };
}

// ==================== 2. 题目分析 ====================

export async function getItemAnalysis(sessionId: number) {
  const data = await getExamScores(sessionId);
  if (!data) throw new Error('考试数据不存在');

  const { paper, studentMap } = data;
  const students = Array.from(studentMap.values());
  const scores = students.map((s) => s.total).sort((a, b) => b - a);
  const n = scores.length;
  const highCut = scores[Math.floor(n * 0.27)]; // 高分组阈值（前27%）
  const lowCut = scores[Math.ceil(n * 0.73) - 1]; // 低分组阈值（后27%）

  const highGroup = students.filter((s) => s.total >= highCut);
  const lowGroup = students.filter((s) => s.total <= lowCut);

  // 信度计算：Cronbach's alpha
  const k = paper.questions.length;
  const questionVariances = paper.questions.map((q) => {
    const qScores = students.map((s) => s.questionScores.get(q.id) || 0);
    return variance(qScores);
  });
  const totalVar = variance(scores);
  const alpha = k > 1 ? (k / (k - 1)) * (1 - questionVariances.reduce((a, b) => a + b, 0) / totalVar) : 0;

  const questions = paper.questions.sort((a, b) => a.sortOrder - b.sortOrder).map((q) => {
    const qScores = students.map((s) => s.questionScores.get(q.id) || 0);
    const qm = mean(qScores);
    const difficulty = Number(q.maxScore) > 0 ? qm / Number(q.maxScore) : 0;

    // 区分度：高分组得分率 - 低分组得分率
    const highAvg = highGroup.length > 0
      ? mean(highGroup.map((s) => s.questionScores.get(q.id) || 0)) / Number(q.maxScore)
      : 0;
    const lowAvg = lowGroup.length > 0
      ? mean(lowGroup.map((s) => s.questionScores.get(q.id) || 0)) / Number(q.maxScore)
      : 0;
    const discrimination = highAvg - lowAvg;

    const diffNote = difficultyNote(difficulty);
    const discNote = discriminationNote(discrimination);

    // 得分分布
    const scoreDist: Record<number, number> = {};
    qScores.forEach((s) => { scoreDist[s] = (scoreDist[s] || 0) + 1; });

    return {
      questionId: q.id, sortOrder: q.sortOrder, content: q.content.substring(0, 60),
      questionType: q.questionType, maxScore: Number(q.maxScore),
      difficulty: +difficulty.toFixed(3),
      difficultyLevel: diffNote.level,
      difficultyMeaning: diffNote.meaning,
      discrimination: +discrimination.toFixed(3),
      discriminationLevel: discNote.level,
      discriminationMeaning: discNote.meaning,
      discriminationSuggestion: discNote.suggestion,
      avgScore: +qm.toFixed(2),
      scoreRate: +((qm / Number(q.maxScore)) * 100).toFixed(1),
      stdDev: +stdDev(qScores, qm).toFixed(2),
      scoreDistribution: scoreDist,
    };
  });

  const relNote = reliabilityNote(alpha);

  return {
    session: { id: paper.session.id, name: paper.session.name, subject: paper.session.subject.name },
    questions,
    reliability: {
      alpha: +alpha.toFixed(3),
      level: relNote.meaning.split('。')[0],
      meaning: relNote.meaning,
      suggestion: relNote.suggestion,
    },
    highGroupSize: highGroup.length,
    lowGroupSize: lowGroup.length,
    descriptions: [relNote],
  };
}

// ==================== 3. 学生个体分析 ====================

export async function getStudentAnalysis(studentId: number) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { grade: true, class: true },
  });
  if (!student) throw new Error('学生不存在');

  // 该生所有答题记录
  const allAnswers = await prisma.studentAnswer.findMany({
    where: { studentId },
    include: { question: { include: { paper: { include: { session: { include: { subject: true } } } } } } },
    orderBy: { createdAt: 'desc' },
  });

  // 按考试分组
  const examMap = new Map<number, { session: any; questionScores: Map<number, { score: number; maxScore: number }>; total: number; maxTotal: number }>();
  for (const a of allAnswers) {
    const sid = a.question.paper.sessionId;
    if (!examMap.has(sid)) {
      examMap.set(sid, { session: a.question.paper.session, questionScores: new Map(), total: 0, maxTotal: 0 });
    }
    const e = examMap.get(sid)!;
    e.questionScores.set(a.questionId, { score: Number(a.actualScore || 0), maxScore: Number(a.question.maxScore) });
    e.total += Number(a.actualScore || 0);
    e.maxTotal += Number(a.question.maxScore);
  }

  // 成绩历史
  const scoreHistory = Array.from(examMap.entries()).map(([sid, e]) => {
    // 计算该场次班级均分
    const classPaper = prisma.examPaper.findUnique({ where: { sessionId: sid } });
    return {
      sessionId: sid,
      sessionName: e.session.name,
      date: e.session.testDate.toISOString().split('T')[0],
      subjectName: e.session.subject.name,
      score: e.total,
      maxScore: e.maxTotal,
      scoreRate: e.maxTotal > 0 ? +((e.total / e.maxTotal) * 100).toFixed(1) : 0,
    };
  }).sort((a, b) => a.date.localeCompare(b.date));

  // 逐学科汇总
  const subjectMap = new Map<number, { name: string; scores: number[]; total: number; count: number }>();
  for (const h of scoreHistory) {
    // 简化：直接用 session 的 subjectId
    const entries = Array.from(examMap.entries());
    const entry = entries.find(([, e]) => e.session.name === h.sessionName);
    if (!entry) continue;
    const subjId = entry[1].session.subjectId;
    const subjName = entry[1].session.subject.name;
    if (!subjectMap.has(subjId)) subjectMap.set(subjId, { name: subjName, scores: [], total: 0, count: 0 });
    const sj = subjectMap.get(subjId)!;
    sj.scores.push(h.scoreRate);
    sj.total += h.scoreRate;
    sj.count++;
  }

  const perSubject = Array.from(subjectMap.entries()).map(([id, s]) => ({
    subjectId: id,
    name: s.name,
    avgScoreRate: +(s.total / s.count).toFixed(1),
  }));

  // 知识掌握度雷达
  const mastery = await prisma.knowledgeMastery.findMany({
    where: { studentId },
    include: { kp: true, subject: true },
  });

  const levelCode: Record<string, number> = { not_mastered: 1, basic: 2, intermediate: 3, proficient: 4 };
  const knowledgeRadar = mastery.map((m) => ({
    kpId: m.kpId,
    name: m.kp.name,
    subjectName: m.subject.name,
    masteryLevel: m.masteryLevel,
    code: levelCode[m.masteryLevel] || 0,
    source: m.source,
  }));

  // 强项与薄弱项
  const sorted = [...knowledgeRadar].sort((a, b) => b.code - a.code);
  const strengths = sorted.filter((k) => k.code >= 3).slice(0, 5);
  const weaknesses = sorted.filter((k) => k.code <= 2).sort((a, b) => a.code - b.code).slice(0, 5);

  // 班级排名估算（基于最近一场考试）
  let classRank: any = null;
  const latestExam = scoreHistory[scoreHistory.length - 1];
  if (latestExam) {
    const latestData = await getExamScores(
      Array.from(examMap.entries()).find(([, e]) => e.session.name === latestExam.sessionName)?.[0] || 0,
    );
    if (latestData) {
      const allScores = Array.from(latestData.studentMap.values()).map((s) => s.total).sort((a, b) => b - a);
      const rank = allScores.indexOf(latestExam.score) + 1;
      classRank = {
        rank,
        totalStudents: allScores.length,
        percentile: +((rank / allScores.length) * 100).toFixed(1),
        aboveAvg: latestExam.score > mean(allScores),
        diffFromAvg: +(latestExam.score - mean(allScores)).toFixed(1),
        topPercent: +((rank / allScores.length) * 100).toFixed(0),
      };
    }
  }

  return {
    profile: {
      studentId: student.id,
      studentNo: student.studentNo,
      grade: student.grade.name,
      className: student.class.name,
      totalExams: scoreHistory.length,
      avgScoreRate: scoreHistory.length > 0 ? +(mean(scoreHistory.map((h) => h.scoreRate))).toFixed(1) : 0,
    },
    perSubject,
    scoreHistory,
    knowledgeRadar,
    strengths,
    weaknesses,
    classRank,
    descriptions: [
      { method: '学生画像分析', formula: '', meaning: '综合分析学生在各学科、各知识点的掌握情况，识别优势与薄弱环节。', suggestion: strengths.length > 0 ? `该生强项：${strengths.map((s) => s.name).join('、')}。建议在这些领域提供拓展学习资源。` : '暂无足够数据识别强项。' },
    ],
  };
}

// ==================== 4. 知识点关联分析 ====================

export async function getKnowledgeCorrelation(subjectId: number, gradeId: number) {
  const kps = await prisma.knowledgePoint.findMany({
    where: { subjectId, gradeId, isLeaf: true },
  });
  if (kps.length < 2) return { correlations: [], kps, description: '知识点数量不足，无法计算关联' };

  // 获取该年级所有学生的掌握度
  const students = await prisma.student.findMany({ where: { gradeId } });
  const studentIds = students.map((s) => s.id);
  const mastery = await prisma.knowledgeMastery.findMany({
    where: { studentId: { in: studentIds }, kpId: { in: kps.map((k) => k.id) } },
  });

  // 构建学生×知识点掌握矩阵
  const matrix: Record<number, Record<number, number>> = {};
  for (const m of mastery) {
    if (!matrix[m.studentId]) matrix[m.studentId] = {};
    matrix[m.studentId][m.kpId] = { not_mastered: 1, basic: 2, intermediate: 3, proficient: 4 }[m.masteryLevel] || 0;
  }

  // 计算知识点间的Pearson相关系数
  const correlations: Array<{ kp1: { id: number; name: string }; kp2: { id: number; name: string }; strength: number; direction: string; significance: string }> = [];
  const commonStudents = Object.keys(matrix).length;

  for (let i = 0; i < kps.length; i++) {
    for (let j = i + 1; j < kps.length; j++) {
      const pairs: Array<[number, number]> = [];
      for (const sid of Object.keys(matrix)) {
        const v1 = matrix[Number(sid)][kps[i].id];
        const v2 = matrix[Number(sid)][kps[j].id];
        if (v1 && v2) pairs.push([v1, v2]);
      }
      if (pairs.length < 3) continue;

      const xs = pairs.map((p) => p[0]);
      const ys = pairs.map((p) => p[1]);
      const mx = mean(xs);
      const my = mean(ys);
      const num = xs.reduce((s, x, idx) => s + (x - mx) * (ys[idx] - my), 0);
      const den = Math.sqrt(xs.reduce((s, x) => s + (x - mx) ** 2, 0) * ys.reduce((s, y) => s + (y - my) ** 2, 0));
      const r = den !== 0 ? num / den : 0;
      const absR = Math.abs(r);

      correlations.push({
        kp1: { id: kps[i].id, name: kps[i].name },
        kp2: { id: kps[j].id, name: kps[j].name },
        strength: +r.toFixed(3),
        direction: r > 0 ? '正相关' : r < 0 ? '负相关' : '无相关',
        significance: absR >= 0.7 ? '强' : absR >= 0.4 ? '中等' : absR >= 0.2 ? '弱' : '极弱',
      });
    }
  }

  correlations.sort((a, b) => Math.abs(b.strength) - Math.abs(a.strength));

  return {
    correlations: correlations.slice(0, 20), // 返回Top20
    kps: kps.map((k) => ({ id: k.id, name: k.name })),
    studentCount: commonStudents,
    descriptions: [{
      method: 'Pearson积差相关系数',
      formula: 'r = Σ[(xᵢ - x̄)(yᵢ - ȳ)] / √[Σ(xᵢ - x̄)² × Σ(yᵢ - ȳ)²]',
      meaning: '衡量两个知识点掌握程度之间的线性关联强度。正相关→一个知识点掌握好，另一个也倾向好。负相关→此消彼长。强正相关的知识点可能是递进关系，教学时需按序推进。',
      suggestion: '关注强正相关的知识点对，确保前置知识点扎实后再推进后续教学。',
    }],
  };
}

// ==================== 5. 保留已有简单统计（向后兼容） ====================

export async function getClassStats(sessionId: number) {
  const stats = await getAdvancedClassStats(sessionId);
  return {
    avgScore: stats.basic.mean,
    passRate: stats.rates.passRate,
    excellentRate: stats.rates.excellentRate,
    lowRate: stats.rates.lowRate,
    distribution: stats.scoreDistribution,
    perQuestion: stats.perQuestion,
    totalStudents: stats.basic.count,
    maxPossible: stats.basic.range.max || 100,
    scores: [],
    descriptions: stats.descriptions,
  };
}

export async function getClassWeakPoints(classId: number, subjectId: number) {
  const students = await prisma.student.findMany({ where: { classId } });
  const studentIds = students.map((s) => s.id);
  const mastery = await prisma.knowledgeMastery.findMany({
    where: { studentId: { in: studentIds }, subjectId },
    include: { kp: true },
  });
  const kpStats: Record<number, { name: string; notMastered: number; total: number }> = {};
  for (const m of mastery) {
    if (!kpStats[m.kpId]) kpStats[m.kpId] = { name: m.kp.name, notMastered: 0, total: 0 };
    kpStats[m.kpId].total++;
    if (m.masteryLevel === 'not_mastered' || m.masteryLevel === 'basic') kpStats[m.kpId].notMastered++;
  }
  return Object.entries(kpStats)
    .map(([kpId, stats]) => ({ kpId: Number(kpId), name: stats.name, weakRate: +((stats.notMastered / stats.total) * 100).toFixed(1), total: stats.total }))
    .sort((a, b) => b.weakRate - a.weakRate)
    .slice(0, 10);
}

export async function getStudentMasteryHeatmap(classId: number, subjectId: number) {
  const students = await prisma.student.findMany({ where: { classId }, orderBy: { studentNo: 'asc' } });
  const kps = await prisma.knowledgePoint.findMany({ where: { subjectId, isLeaf: true }, orderBy: { sortOrder: 'asc' } });
  const studentIds = students.map((s) => s.id);
  const mastery = await prisma.knowledgeMastery.findMany({ where: { studentId: { in: studentIds }, kpId: { in: kps.map((k) => k.id) } } });
  const levelMap: Record<string, number> = { not_mastered: 1, basic: 2, intermediate: 3, proficient: 4 };
  const masterMap: Record<string, number> = {};
  for (const m of mastery) masterMap[`${m.studentId}_${m.kpId}`] = levelMap[m.masteryLevel] || 0;
  return {
    students: students.map((s) => ({ id: s.id, studentNo: s.studentNo })),
    kps: kps.map((k) => ({ id: k.id, name: k.name })),
    data: students.map((s) => kps.map((k) => masterMap[`${s.id}_${k.id}`] || 0)),
  };
}

export async function getScoreTrend(classId: number, subjectId: number) {
  const sessions = await prisma.examSession.findMany({
    where: { classId, subjectId },
    orderBy: { testDate: 'asc' },
    include: { papers: true },
  });
  const trends: Array<{ sessionName: string; date: string; testType: string; avgScore: number; passRate: number }> = [];
  for (const session of sessions) {
    if (session.papers.length === 0) continue;
    const answers = await prisma.studentAnswer.findMany({ where: { question: { paperId: session.papers[0].id } } });
    const studentScores: Record<number, number> = {};
    for (const a of answers) { studentScores[a.studentId] = (studentScores[a.studentId] || 0) + Number(a.actualScore || 0); }
    const scores = Object.values(studentScores);
    const maxScore = Number(session.papers[0].totalScore) || 100;
    const avg = scores.length > 0 ? mean(scores) : 0;
    const pass = scores.filter((s) => s >= maxScore * 0.6).length;
    trends.push({ sessionName: session.name, date: session.testDate.toISOString().split('T')[0], testType: session.testType, avgScore: +avg.toFixed(2), passRate: scores.length > 0 ? +((pass / scores.length) * 100).toFixed(1) : 0 });
  }
  return trends;
}

// ==================== 6. 年级对比（专业升级版） ====================
export async function getGradeComparison(gradeId: number, subjectId: number, testType?: string) {
  const classes = await prisma.class.findMany({ where: { gradeId }, orderBy: { sortOrder: 'asc' } });
  const whereSession: any = { gradeId, subjectId };
  if (testType) whereSession.testType = testType;
  const sessions = await prisma.examSession.findMany({ where: whereSession, include: { papers: true, class: true }, orderBy: { testDate: 'desc' } });

  // 收集各班各次考试数据
  const classStats: Record<number, { className: string; perSession: Array<{ name: string; scores: number[]; maxScore: number }>; allScores: number[] }> = {};
  for (const cls of classes) classStats[cls.id] = { className: cls.name, perSession: [], allScores: [] };
  for (const session of sessions) {
    if (!session.papers.length) continue;
    const answers = await prisma.studentAnswer.findMany({ where: { question: { paperId: session.papers[0].id } } });
    const ss: Record<number, number> = {};
    for (const a of answers) ss[a.studentId] = (ss[a.studentId] || 0) + Number(a.actualScore || 0);
    const scores = Object.values(ss);
    const maxScore = Number(session.papers[0].totalScore) || 100;
    if (classStats[session.classId]) {
      classStats[session.classId].perSession.push({ name: session.name, scores, maxScore });
      classStats[session.classId].allScores.push(...scores);
    }
  }

  // 各班综合统计
  const classSummary = Object.entries(classStats).map(([cid, s]) => {
    const sc = s.allScores;
    if (sc.length === 0) return { classId: Number(cid), className: s.className, avgScore: 0, median: 0, stdDev: 0, passRate: 0, excellentRate: 0, boxData: [0,0,0,0,0], recentAvg: 0, prevAvg: 0, changeRate: 0, sessionCount: 0 };
    const m = mean(sc);
    const sd = stdDev(sc, m);
    const sorted = [...sc].sort((a, b) => a - b);
    return {
      classId: Number(cid), className: s.className,
      avgScore: +m.toFixed(2), median: +median(sc).toFixed(2), stdDev: +sd.toFixed(2),
      passRate: +((sc.filter(x => x >= 60).length / sc.length) * 100).toFixed(1),
      excellentRate: +((sc.filter(x => x >= 90).length / sc.length) * 100).toFixed(1),
      boxData: [sorted[0] || 0, +percentile(sc, 25).toFixed(1), +percentile(sc, 50).toFixed(1), +percentile(sc, 75).toFixed(1), sorted[sorted.length - 1] || 0],
      recentAvg: s.perSession.length > 0 ? +mean(s.perSession[s.perSession.length - 1].scores).toFixed(2) : 0,
      prevAvg: s.perSession.length > 1 ? +mean(s.perSession[s.perSession.length - 2].scores).toFixed(2) : 0,
      changeRate: s.perSession.length > 1 ? +(((mean(s.perSession[s.perSession.length - 1].scores) - mean(s.perSession[0].scores)) / Math.max(mean(s.perSession[0].scores), 1)) * 100).toFixed(1) : 0,
      sessionCount: s.perSession.length,
    };
  });

  // 薄弱知识点班级差异
  const classWeakPoints: Record<number, Array<{ name: string; weakRate: number }>> = {};
  for (const cls of classes) {
    const students = await prisma.student.findMany({ where: { classId: cls.id } });
    const studentIds = students.map(s => s.id);
    const mastery = await prisma.knowledgeMastery.findMany({ where: { studentId: { in: studentIds }, subjectId }, include: { kp: true } });
    const kpMap: Record<number, { name: string; notMastered: number; total: number }> = {};
    for (const m of mastery) {
      if (!kpMap[m.kpId]) kpMap[m.kpId] = { name: m.kp.name, notMastered: 0, total: 0 };
      kpMap[m.kpId].total++;
      if (m.masteryLevel === 'not_mastered' || m.masteryLevel === 'basic') kpMap[m.kpId].notMastered++;
    }
    classWeakPoints[cls.id] = Object.values(kpMap)
      .map(x => ({ name: x.name, weakRate: +((x.notMastered / x.total) * 100).toFixed(1) }))
      .sort((a, b) => b.weakRate - a.weakRate).slice(0, 5);
  }

  // 教学均衡度
  const avgs = classSummary.map(c => c.avgScore).filter(x => x > 0);
  const gradeAvg = avgs.length > 0 ? mean(avgs) : 0;
  const gradeSD = avgs.length > 1 ? stdDev(avgs, gradeAvg) : 0;
  const cv = gradeAvg > 0 ? ((gradeSD / gradeAvg) * 100) : 0;
  const balanceLevel = cv < 8 ? '优秀(班级间差异很小)' : cv < 15 ? '良好(班级间差异可接受)' : cv < 25 ? '一般(班级间存在明显差异，建议教研组关注)' : '较差(班级间差距大，建议开展针对性帮扶)';
  const maxGap = avgs.length > 1 ? Math.max(...avgs) - Math.min(...avgs) : 0;

  return {
    classes: classSummary.map(c => ({ ...c, weakPoints: classWeakPoints[c.classId] || [] })),
    balance: { gradeAvg: +gradeAvg.toFixed(2), gradeSD: +gradeSD.toFixed(2), cv: +cv.toFixed(1), maxGap: +maxGap.toFixed(1), level: balanceLevel, classCount: avgs.length },
    descriptions: [
      { method: '年级均衡度分析', formula: `变异系数CV=(年级标准差/${gradeAvg}班级)×100%。CV=${cv.toFixed(1)}%`, meaning: `衡量同年级各班成绩的均衡程度。CV越小说明各班教学水平越接近。当前均衡度：${balanceLevel}。最大班际均分差${maxGap.toFixed(1)}分。`, suggestion: cv >= 15 ? `班级间成绩差异较明显。建议：①组织年级集体备课统一教学目标；②安排优秀教师与薄弱班级结对帮扶；③检查各班教学进度是否一致。` : '各班教学水平较为均衡，继续保持协作教研。' },
      { method: '进步幅度分析', formula: '进步率=(最近考试均分-首次考试均分)/首次考试均分×100%', meaning: '衡量各班在一段时间内的教学效果变化。正值表示进步、负值表示退步。', suggestion: classSummary.some(c => c.changeRate < -5) ? '个别班级成绩下滑超过5%，建议深入了解课堂教学情况。' : '各班成绩稳定或上升。' },
    ],
  };
}

// ==================== 7. 同类考试趋势 ====================
export async function getSameTypeTrend(classId: number, subjectId: number, testType: string) {
  const sessions = await prisma.examSession.findMany({ where: { classId, subjectId, testType }, orderBy: { testDate: 'asc' }, include: { papers: true } });
  const trends: any[] = [];
  for (const session of sessions) {
    if (!session.papers.length) continue;
    const answers = await prisma.studentAnswer.findMany({ where: { question: { paperId: session.papers[0].id } } });
    const ss: Record<number, number> = {};
    for (const a of answers) ss[a.studentId] = (ss[a.studentId] || 0) + Number(a.actualScore || 0);
    const scores = Object.values(ss);
    const max = Number(session.papers[0].totalScore) || 100;
    trends.push({ sessionId: session.id, sessionName: session.name, date: session.testDate.toISOString().split('T')[0], testType: session.testType, avgScore: scores.length > 0 ? +mean(scores).toFixed(2) : 0, passRate: scores.length > 0 ? +((scores.filter((s) => s >= max * 0.6).length / scores.length) * 100).toFixed(1) : 0, excellentRate: scores.length > 0 ? +((scores.filter((s) => s >= max * 0.9).length / scores.length) * 100).toFixed(1) : 0 });
  }
  const label = { classroom_test: '课堂测试', unit_quiz: '单元小测', comprehensive: '阶段综合' }[testType] || testType;
  return { trends, testType, typeLabel: label, descriptions: [{ method: '同类考试趋势', formula: '筛选相同类型历次成绩', meaning: `仅比较${label}类型的趋势，排除不同类型考试难度差异干扰`, suggestion: trends.length < 2 ? `至少需要两次${label}记录才能分析趋势` : '' }] };
}
