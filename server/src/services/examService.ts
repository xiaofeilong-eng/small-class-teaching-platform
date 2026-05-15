import { PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

// ==================== 考试场次 ====================
export async function getExamSessions(gradeId?: number, subjectId?: number, classId?: number, testType?: string) {
  const where: any = {};
  if (gradeId) where.gradeId = gradeId;
  if (subjectId) where.subjectId = subjectId;
  if (classId) where.classId = classId;
  if (testType) where.testType = testType;
  return prisma.examSession.findMany({
    where,
    include: { subject: true, grade: true, class: true },
    orderBy: { testDate: 'desc' },
  });
}

export async function createExamSession(data: {
  name: string; subjectId: number; gradeId: number; classId: number;
  testType?: string; testDate?: string; createdBy: string;
}) {
  return prisma.examSession.create({
    data: {
      name: data.name,
      subjectId: data.subjectId,
      gradeId: data.gradeId,
      classId: data.classId,
      testType: data.testType || 'unit_quiz',
      testDate: data.testDate ? new Date(data.testDate) : new Date(),
      createdBy: data.createdBy,
    },
    include: { subject: true, grade: true, class: true },
  });
}

export async function getExamSession(id: number) {
  return prisma.examSession.findUnique({
    where: { id },
    include: { subject: true, grade: true, class: true, papers: { include: { questions: true } } },
  });
}

export async function deleteExamSession(id: number) {
  return prisma.examSession.delete({ where: { id } });
}

// ==================== Excel 解析与导入 ====================

interface ExcelRow {
  studentNo: string;
  [key: string]: any; // Q1, Q2, ..., total
}

interface ParsedResult {
  headers: string[];
  rows: ExcelRow[];
  errors: Array<{ row: number; field: string; message: string }>;
}

export function parseExcelFile(filePath: string): ParsedResult {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json<any>(sheet, { defval: '' });

  if (data.length === 0) {
    return { headers: [], rows: [], errors: [{ row: 0, field: '', message: 'Excel文件为空' }] };
  }

  const headers = Object.keys(data[0]);
  const errors: ParsedResult['errors'] = [];
  const rows: ExcelRow[] = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const rowNum = i + 2; // Excel row (1-indexed + header)

    // 检查学号
    if (!row['学号'] && !row['studentNo'] && !row['student_no']) {
      errors.push({ row: rowNum, field: '学号', message: '缺少学号列' });
      continue;
    }

    const studentNo = String(row['学号'] || row['studentNo'] || row['student_no'] || '').trim();
    if (!studentNo) {
      errors.push({ row: rowNum, field: '学号', message: '学号为空' });
      continue;
    }

    rows.push({ ...row, studentNo });
  }

  return { headers, rows, errors };
}

export async function importExamData(
  sessionId: number,
  questionColumns: Array<{ label: string; maxScore: number }>, // e.g. [{label: "第1题", maxScore: 5}, ...]
  rows: ExcelRow[],
) {
  const session = await prisma.examSession.findUnique({ where: { id: sessionId } });
  if (!session) throw new Error('考试场次不存在');

  const totalScore = questionColumns.reduce((sum, q) => sum + q.maxScore, 0);

  // 使用事务写入
  const result = await prisma.$transaction(async (tx) => {
    // 删除已有试卷（如果重新导入）
    const existingPaper = await tx.examPaper.findUnique({ where: { sessionId } });
    if (existingPaper) {
      await tx.studentAnswer.deleteMany({ where: { question: { paperId: existingPaper.id } } });
      await tx.question.deleteMany({ where: { paperId: existingPaper.id } });
      await tx.examPaper.delete({ where: { id: existingPaper.id } });
    }

    // 创建试卷
    const paper = await tx.examPaper.create({
      data: {
        sessionId,
        totalScore,
        questionCount: questionColumns.length,
        status: 'done',
      },
    });

    // 创建题目
    const questions = [];
    for (let i = 0; i < questionColumns.length; i++) {
      const q = await tx.question.create({
        data: {
          paperId: paper.id,
          sortOrder: i + 1,
          content: questionColumns[i].label,
          maxScore: questionColumns[i].maxScore,
        },
      });
      questions.push(q);
    }

    // 写入学生答案
    let successCount = 0;
    let errorCount = 0;
    const errors: Array<{ row: number; message: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        // 查找学生
        const student = await tx.student.findUnique({ where: { studentNo: row.studentNo } });
        if (!student) {
          errors.push({ row: i + 2, message: `学号 ${row.studentNo} 不存在` });
          errorCount++;
          continue;
        }

        // 写入每题答案
        for (let j = 0; j < questionColumns.length; j++) {
          const colName = questionColumns[j].label;
          const score = parseFloat(row[colName]) || 0;

          await tx.studentAnswer.create({
            data: {
              questionId: questions[j].id,
              studentId: student.id,
              answer: String(row[colName] || ''),
              actualScore: Math.min(score, questionColumns[j].maxScore),
              isCorrect: score >= questionColumns[j].maxScore,
            },
          });
        }
        successCount++;
      } catch (err: any) {
        errors.push({ row: i + 2, message: err.message });
        errorCount++;
      }
    }

    return { paper, successCount, errorCount, errors };
  });

  // 异步更新知识掌握度
  updateKnowledgeMastery(sessionId).catch(console.error);

  return result;
}

// ==================== 知识掌握度计算 ====================
export async function updateKnowledgeMastery(sessionId: number) {
  const paper = await prisma.examPaper.findUnique({
    where: { sessionId },
    include: { questions: true, session: true },
  });
  if (!paper) return;

  const kpIdSet = new Set<number>();
  paper.questions.forEach((q) => {
    const ids: number[] = JSON.parse(q.kpIds || '[]');
    ids.forEach((id) => kpIdSet.add(id));
  });
  if (kpIdSet.size === 0) return;

  const subjectId = paper.session.subjectId;

  for (const kpId of kpIdSet) {
    // 获取该知识点关联的题目
    const relatedQuestions = paper.questions.filter((q) => {
      const ids: number[] = JSON.parse(q.kpIds || '[]');
      return ids.includes(kpId);
    });
    const questionIds = relatedQuestions.map((q) => q.id);

    // 获取所有学生的该知识点答题情况
    const answers = await prisma.studentAnswer.findMany({
      where: { questionId: { in: questionIds } },
    });

    // 按学生分组计算掌握度
    const studentScores: Record<number, { total: number; max: number }> = {};
    for (const a of answers) {
      if (!studentScores[a.studentId]) {
        studentScores[a.studentId] = { total: 0, max: 0 };
      }
      const q = relatedQuestions.find((q) => q.id === a.questionId);
      if (q) {
        studentScores[a.studentId].total += Number(a.actualScore || 0);
        studentScores[a.studentId].max += Number(q.maxScore);
      }
    }

    // 批量更新/创建掌握度记录
    for (const [studentIdStr, scores] of Object.entries(studentScores)) {
      const studentId = Number(studentIdStr);
      const rate = scores.max > 0 ? scores.total / scores.max : 0;

      let level: 'not_mastered' | 'basic' | 'intermediate' | 'proficient';
      if (rate >= 0.85) level = 'proficient';
      else if (rate >= 0.6) level = 'intermediate';
      else if (rate >= 0.3) level = 'basic';
      else level = 'not_mastered';

      await prisma.knowledgeMastery.upsert({
        where: { studentId_kpId: { studentId, kpId } },
        create: { studentId, kpId, subjectId, masteryLevel: level, source: 'auto' },
        update: { masteryLevel: level, source: 'auto' },
      });
    }
  }
}
