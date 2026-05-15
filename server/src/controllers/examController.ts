import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import {
  getExamSessions, createExamSession, getExamSession, deleteExamSession,
  parseExcelFile, importExamData,
} from '../services/examService';

// 文件上传配置
const uploadDir = path.join(__dirname, '../../uploads/excel');
const upload = multer({ dest: uploadDir, limits: { fileSize: 10 * 1024 * 1024 } });

// ==================== 考试场次 ====================
export async function getExamSessionsHandler(req: Request, res: Response) {
  try {
    const gradeId = req.query.gradeId ? Number(req.query.gradeId) : undefined;
    const subjectId = req.query.subjectId ? Number(req.query.subjectId) : undefined;
    const classId = req.query.classId ? Number(req.query.classId) : undefined;
    const sessions = await getExamSessions(gradeId, subjectId, classId);
    res.json(sessions);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function createExamSessionHandler(req: Request, res: Response) {
  try {
    const { name, subjectId, gradeId, classId, testType, testDate } = req.body;
    const createdBy = req.user!.userId;
    const session = await createExamSession({ name, subjectId, gradeId, classId, testType, testDate, createdBy });
    res.status(201).json(session);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function getExamSessionHandler(req: Request, res: Response) {
  try {
    const session = await getExamSession(Number(req.params.id));
    if (!session) { res.status(404).json({ error: '考试场次不存在' }); return; }
    res.json(session);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function deleteExamSessionHandler(req: Request, res: Response) {
  try {
    await deleteExamSession(Number(req.params.id));
    res.json({ success: true });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

// ==================== Excel 上传解析 ====================
export async function uploadExcelPreviewHandler(req: Request, res: Response) {
  try {
    if (!req.file) { res.status(400).json({ error: '请上传Excel文件' }); return; }
    const result = parseExcelFile(req.file.path);
    res.json({
      headers: result.headers,
      preview: result.rows.slice(0, 5),
      totalRows: result.rows.length,
      errors: result.errors,
      filePath: req.file.path, // 暂存路径，正式导入时使用
    });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function importExcelHandler(req: Request, res: Response) {
  try {
    const { sessionId, questionColumns, filePath } = req.body;

    if (!sessionId || !questionColumns || !filePath) {
      res.status(400).json({ error: '缺少必要参数' });
      return;
    }

    // 重新读取文件
    const { rows } = parseExcelFile(filePath);

    const result = await importExamData(sessionId, questionColumns, rows);
    res.json(result);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

// ==================== 查看成绩 ====================
export async function getExamResultsHandler(req: Request, res: Response) {
  try {
    const sessionId = Number(req.params.id);

    const paper = await getExamSession(sessionId);
    if (!paper || !paper.papers[0]) {
      res.status(404).json({ error: '该考试暂无数据' });
      return;
    }

    const questions = paper.papers[0].questions.sort((a, b) => a.sortOrder - b.sortOrder);

    // 使用 Prisma 查询所有学生答案
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    const questionIds = questions.map((q) => q.id);
    const allAnswers = await prisma.studentAnswer.findMany({
      where: { questionId: { in: questionIds } },
      include: { student: { include: { grade: true, class: true } } },
    });

    // 按学生分组
    const studentMap: Record<number, any> = {};
    for (const a of allAnswers) {
      if (!studentMap[a.studentId]) {
        studentMap[a.studentId] = {
          studentId: a.studentId,
          studentNo: a.student.studentNo,
          scores: {} as Record<number, number>,
          total: 0,
        };
      }
      studentMap[a.studentId].scores[a.questionId] = Number(a.actualScore || 0);
    }

    const students = Object.values(studentMap).map((s: any) => {
      let total = 0;
      for (const qId of questionIds) {
        total += s.scores[qId] || 0;
      }
      return { ...s, total };
    });

    res.json({
      session: {
        id: paper.id,
        name: paper.name,
        subject: paper.subject?.name,
        grade: paper.grade?.name,
        class: paper.class?.name,
      },
      questions: questions.map((q) => ({
        id: q.id,
        sortOrder: q.sortOrder,
        content: q.content,
        maxScore: Number(q.maxScore),
      })),
      students,
    });

    await prisma.$disconnect();
  } catch (e: any) { res.status(500).json({ error: e.message }); }
}
