/**
 * 全年级考试成绩数据生成脚本
 * 2026年3月-5月10日，约10周教学数据
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ==================== 配置 ====================
const START_DATE = new Date('2026-03-02'); // 周一
const END_DATE = new Date('2026-05-10');
const ADMIN_ID = '882eb5cf-49e5-4bdf-b342-7fc82dd7f945';

// 年级基准参数 [gradeId]: { mean, stdDev, excellentLine }
// 十分制农村学校参数
const GRADE_PARAMS: Record<number, { mean: number; stdDev: number }> = {
  3: { mean: 8.2, stdDev: 1.4 },  // 一年级
  1: { mean: 7.8, stdDev: 1.5 },  // 二年级
  4: { mean: 7.4, stdDev: 1.6 },  // 三年级
  6: { mean: 7.0, stdDev: 1.7 },  // 四年级
  5: { mean: 6.7, stdDev: 1.8 },  // 五年级
  2: { mean: 6.4, stdDev: 1.9 },  // 六年级
};

// 科技班(一班) vs 传统班(二班) — 只对4/5/6年级
const TECH_CLASSES = new Set([9, 11, 13]); // 四年一班、五年一班、六年一班
const TRAD_CLASSES = new Set([10, 12, 14]); // 四年二班、五年二班、六年二班

// 学科配置 [subjectId]: 每周课时 + 考试分数基准
const SUBJECT_CONFIG: Record<number, { lessonsPerWeek: number; maxScore: number; qPerType: Record<string, number> }> = {
  5: { lessonsPerWeek: 5, maxScore: 10, qPerType: { classroom_test: 4, unit_quiz: 8, comprehensive: 12 } },  // 语文
  1: { lessonsPerWeek: 6, maxScore: 10, qPerType: { classroom_test: 5, unit_quiz: 8, comprehensive: 10 } },  // 数学
  3: { lessonsPerWeek: 0, maxScore: 10, qPerType: { classroom_test: 4, unit_quiz: 6, comprehensive: 8 } },   // 英语
};

// ==================== 工具函数 ====================
function randNorm(mean: number, sd: number): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function weekNumber(date: Date): number {
  const diff = date.getTime() - START_DATE.getTime();
  return Math.floor(diff / (7 * 24 * 3600 * 1000)) + 1;
}

// ==================== 主流程 ====================
async function main() {
  console.log('=== 开始生成考试成绩数据 ===\n');
  console.log('时间范围:', START_DATE.toISOString().split('T')[0], '~', END_DATE.toISOString().split('T')[0]);

  // 清空旧考试数据
  await prisma.studentAnswer.deleteMany();
  await prisma.question.deleteMany();
  await prisma.examPaper.deleteMany();
  await prisma.examSession.deleteMany();
  await prisma.knowledgeMastery.deleteMany();
  console.log('已清空旧数据\n');

  const allGrades = await prisma.grade.findMany({ include: { classes: true } });
  const allSubjects = [5, 1, 3]; // 语文、数学、英语

  // 预加载所有学生
  const allStudents = await prisma.student.findMany({ include: { grade: true, class: true } });
  const studentMap = new Map<number, typeof allStudents>();
  for (const s of allStudents) {
    if (!studentMap.has(s.classId)) studentMap.set(s.classId, []);
    studentMap.get(s.classId)!.push(s);
  }

  // 预加载知识点（按学科+年级+层级）
  const allKps = await prisma.knowledgePoint.findMany();
  const kpBySubjectGradeLevel = new Map<string, any[]>();
  for (const kp of allKps) {
    const key = `${kp.subjectId}_${kp.gradeId}_L${kp.level}`;
    if (!kpBySubjectGradeLevel.has(key)) kpBySubjectGradeLevel.set(key, []);
    kpBySubjectGradeLevel.get(key)!.push(kp);
  }

  let totalExams = 0;
  let totalAnswers = 0;

  // 遍历每个年级×学科
  for (const grade of allGrades) {
    const gradeParam = GRADE_PARAMS[grade.id];
    if (!gradeParam) continue;
    const classes = grade.classes;

    for (const cls of classes) {
      const students = studentMap.get(cls.id) || [];
      if (students.length === 0) continue;
      const isTech = TECH_CLASSES.has(cls.id);
      const isTrad = TRAD_CLASSES.has(cls.id);
      const hasComparison = isTech || isTrad;

      for (const subjectId of allSubjects) {
        // 英语只3-6年级有
        if (subjectId === 3 && grade.id === 3) continue; // 一年级无英语
        if (subjectId === 3 && grade.id === 1) continue; // 二年级无英语

        const subjCfg = SUBJECT_CONFIG[subjectId];
        let lessonsPerWeek = subjCfg.lessonsPerWeek;
        // 英语：四年级4课时，五六年级5课时
        if (subjectId === 3) {
          if (grade.id === 6) lessonsPerWeek = 4; // 四年级
          else lessonsPerWeek = 5; // 五六年级
        }

        // 生成考试日历
        const exams: Array<{ date: Date; type: string; name: string; weekNum: number }> = [];
        let currentDate = new Date(START_DATE);
        let classroomCounter = 0;
        let quizCounter = 0;
        let compCounter = 0;

        while (currentDate <= END_DATE) {
          const dow = currentDate.getDay();
          if (dow !== 0 && dow !== 6) { // 跳过周末
            const wn = weekNumber(currentDate);

            // 课堂测试：每2天1次
            classroomCounter++;
            if (classroomCounter % 2 === 0) {
              exams.push({
                date: new Date(currentDate),
                type: 'classroom_test',
                name: `${grade.name}${cls.name}${['','语文','数学','英语'][subjectId === 5 ? 1 : subjectId === 1 ? 2 : 3]}课堂小测(${wn}周)`,
                weekNum: wn,
              });
            }

            // 单元小测：每周1次（周五）
            if (dow === 5) {
              quizCounter++;
              exams.push({
                date: new Date(currentDate),
                type: 'unit_quiz',
                name: `${grade.name}${cls.name}${['','语文','数学','英语'][subjectId === 5 ? 1 : subjectId === 1 ? 2 : 3]}第${quizCounter}单元小测`,
                weekNum: wn,
              });
            }

            // 阶段综合：每月1次（每月第一个周五）
            if (dow === 5 && currentDate.getDate() <= 7) {
              compCounter++;
              exams.push({
                date: new Date(currentDate),
                type: 'comprehensive',
                name: `${grade.name}${cls.name}${['','语文','数学','英语'][subjectId === 5 ? 1 : subjectId === 1 ? 2 : 3]}第${compCounter}次阶段综合`,
                weekNum: wn,
              });
            }
          }
          currentDate = new Date(currentDate.getTime() + 24 * 3600 * 1000);
        }

        // 为每场考试生成数据
        for (const exam of exams) {
          const qCount = subjCfg.qPerType[exam.type] || 8;
          const maxScore = subjCfg.maxScore;
          const perQScore = +(maxScore / qCount).toFixed(1);

          // 获取该学科年级对应层级的知识点
          let kpLevel: number;
          if (exam.type === 'classroom_test') kpLevel = 4; // 叶子知识点
          else if (exam.type === 'unit_quiz') kpLevel = 3; // 课时知识点
          else kpLevel = 2; // 单元知识点

          const kpKey = `${subjectId}_${grade.id}_L${kpLevel}`;
          let kps = kpBySubjectGradeLevel.get(kpKey) || [];
          if (kps.length === 0) kps = kpBySubjectGradeLevel.get(`${subjectId}_${grade.id}_L4`) || [];

          // 创建ExamSession
          const session = await prisma.examSession.create({
            data: {
              name: exam.name,
              subjectId, gradeId: grade.id, classId: cls.id,
              testType: exam.type,
              testDate: exam.date,
              createdBy: ADMIN_ID,
            },
          });

          // 创建ExamPaper
          const paper = await prisma.examPaper.create({
            data: {
              sessionId: session.id,
              totalScore: maxScore,
              questionCount: qCount,
              status: 'done',
            },
          });

          // 创建Questions（随机选知识点）
          const selectedKps = kps.sort(() => Math.random() - 0.5).slice(0, qCount);
          const questions = [];
          for (let qi = 0; qi < qCount; qi++) {
            const kp = selectedKps[qi] || kps[qi % kps.length];
            const q = await prisma.question.create({
              data: {
                paperId: paper.id,
                sortOrder: qi + 1,
                content: `${exam.type === 'classroom_test' ? '课堂练习' : exam.type === 'unit_quiz' ? '单元测试' : '阶段综合'}第${qi + 1}题 (${kp?.name?.substring(0, 20) || '综合'})`,
                maxScore: perQScore,
                kpIds: kp ? JSON.stringify([kp.id]) : '[]',
                source: 'manual',
              },
            });
            questions.push(q);
          }

          // 为学生生成答案（农村学校真实分布）
          const weekNum = exam.weekNum;
          // 预生成每个学生的能力基准（整场考试恒定）
          const studentAbilities: Map<number, number> = new Map();
          for (const student of students) {
            // 用学号后两位做种子，确保同一学生能力稳定
            const seed = parseInt(student.studentNo.slice(-2)) || Math.floor(Math.random() * 100);
            const personalFactor = ((seed - 50) / 50) * 1.5;
            let baseRate = (gradeParam.mean + personalFactor * gradeParam.stdDev) / 10;

            // 极优生(top 1%): seed 0-1
            if (seed <= 1) baseRate = 0.92 + Math.random() * 0.08;
            // 极差生(bottom 1%): seed 98-99
            if (seed >= 98) baseRate = 0.05 + Math.random() * 0.15;

            // 科技班 vs 传统班趋势
            if (isTech) {
              baseRate += weekNum * 0.005; // 科技班整体稳定提升
              if (baseRate < 0.5) baseRate += weekNum * 0.008; // 差生在科技班进步更明显
            } else if (isTrad) {
              if (baseRate > 0.7) baseRate += weekNum * 0.002; // 传统班优生略升
              else baseRate -= weekNum * 0.001; // 差生略降（缺乏关注）
            }

            studentAbilities.set(student.id, clamp(baseRate, 0.02, 0.99));
          }

          for (const student of students) {
            const baseRate = studentAbilities.get(student.id) || 0.6;
            // 农村学生考试波动大
            const examRate = clamp(baseRate + randNorm(0, 0.08), 0.01, 0.99);

            for (const q of questions) {
              const personalNoise = baseRate < 0.4 ? randNorm(0, 0.12) : randNorm(0, 0.06);
              const rawScore = clamp((examRate + personalNoise) * perQScore, 0, perQScore);
              const score = +rawScore.toFixed(1);
              const correct = score >= perQScore * 0.6;

              await prisma.studentAnswer.create({
                data: {
                  questionId: q.id,
                  studentId: student.id,
                  answer: `${score}分`,
                  actualScore: score,
                  isCorrect: correct,
                },
              });
              totalAnswers++;
            }
          }

          totalExams++;
          if (totalExams % 50 === 0) console.log(`  已生成 ${totalExams} 场考试, ${totalAnswers} 条答题记录...`);
        }
      }
    }
  }

  console.log(`\n=== 生成完成 ===`);
  console.log(`考试场次: ${totalExams}`);
  console.log(`答题记录: ${totalAnswers}`);

  // 计算知识掌握度
  console.log('\n正在计算知识掌握度...');
  const allSessions = await prisma.examSession.findMany({ select: { id: true } });
  let masteryCount = 0;
  for (const s of allSessions) {
    const paper = await prisma.examPaper.findUnique({ where: { sessionId: s.id }, include: { questions: true, session: true } });
    if (!paper) continue;
    const kpIds = new Set<number>();
    paper.questions.forEach(q => { JSON.parse(q.kpIds || '[]').forEach((id: number) => kpIds.add(id)); });
    if (kpIds.size === 0) continue;

    const answers = await prisma.studentAnswer.findMany({ where: { questionId: { in: paper.questions.map(q => q.id) } } });
    const studentScores: Record<number, { total: number; max: number }> = {};
    for (const a of answers) {
      if (!studentScores[a.studentId]) studentScores[a.studentId] = { total: 0, max: 0 };
      studentScores[a.studentId].total += Number(a.actualScore || 0);
      const q = paper.questions.find(qq => qq.id === a.questionId);
      if (q) studentScores[a.studentId].max += Number(q.maxScore);
    }

    for (const kpId of kpIds) {
      const relatedQs = paper.questions.filter(q => JSON.parse(q.kpIds || '[]').includes(kpId));
      const qIds = relatedQs.map(q => q.id);
      const kpAnswers = answers.filter(a => qIds.includes(a.questionId));
      const kpStudentScores: Record<number, { total: number; max: number }> = {};
      for (const a of kpAnswers) {
        if (!kpStudentScores[a.studentId]) kpStudentScores[a.studentId] = { total: 0, max: 0 };
        kpStudentScores[a.studentId].total += Number(a.actualScore || 0);
        const q = relatedQs.find(qq => qq.id === a.questionId);
        if (q) kpStudentScores[a.studentId].max += Number(q.maxScore);
      }
      for (const [sid, scores] of Object.entries(kpStudentScores)) {
        const rate = scores.max > 0 ? scores.total / scores.max : 0;
        let level = 'not_mastered';
        if (rate >= 0.85) level = 'proficient';
        else if (rate >= 0.6) level = 'intermediate';
        else if (rate >= 0.3) level = 'basic';
        await prisma.knowledgeMastery.upsert({
          where: { studentId_kpId: { studentId: Number(sid), kpId } },
          create: { studentId: Number(sid), kpId, subjectId: paper.session.subjectId, masteryLevel: level, source: 'auto' },
          update: { masteryLevel: level, source: 'auto' },
        });
        masteryCount++;
      }
    }
    if (masteryCount % 5000 === 0 && masteryCount > 0) console.log(`  已计算 ${masteryCount} 条掌握度记录...`);
  }
  console.log(`知识掌握度计算完成: ${masteryCount} 条`);

  await prisma.$disconnect();
}

main().catch(console.error);
