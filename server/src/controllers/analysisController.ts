import { Request, Response } from 'express';
import {
  getAdvancedClassStats, getItemAnalysis, getStudentAnalysis, getKnowledgeCorrelation,
  getClassStats, getClassWeakPoints, getStudentMasteryHeatmap, getScoreTrend,
  getGradeComparison, getSameTypeTrend,
} from '../services/analysisService';
import {
  getKnowledgeTree, createKnowledgePoint, updateKnowledgePoint, deleteKnowledgePoint, recordWeakness,
} from '../services/knowledgeService';

// ==================== 高级班级统计 ====================
export async function getAdvancedClassStatsHandler(req: Request, res: Response) {
  try { res.json(await getAdvancedClassStats(Number(req.params.sessionId))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

// ==================== 题目分析 ====================
export async function getItemAnalysisHandler(req: Request, res: Response) {
  try { res.json(await getItemAnalysis(Number(req.params.sessionId))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

// ==================== 学生个体分析 ====================
export async function getStudentAnalysisHandler(req: Request, res: Response) {
  try { res.json(await getStudentAnalysis(Number(req.params.studentId))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

// ==================== 知识点关联分析 ====================
export async function getKnowledgeCorrelationHandler(req: Request, res: Response) {
  try {
    const { subjectId, gradeId } = req.query;
    res.json(await getKnowledgeCorrelation(Number(subjectId), Number(gradeId)));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
}

// ==================== 年级对比 ====================
export async function getGradeComparisonHandler(req: Request, res: Response) {
  try { res.json(await getGradeComparison(Number(req.query.gradeId), Number(req.query.subjectId), req.query.testType as string | undefined)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

// ==================== 同类考试趋势 ====================
export async function getSameTypeTrendHandler(req: Request, res: Response) {
  try { res.json(await getSameTypeTrend(Number(req.query.classId), Number(req.query.subjectId), req.query.testType as string)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

// ==================== 已有端点（保持不变） ====================
export async function getClassStatsHandler(req: Request, res: Response) {
  try { res.json(await getClassStats(Number(req.params.sessionId))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function getClassWeakPointsHandler(req: Request, res: Response) {
  try { res.json(await getClassWeakPoints(Number(req.query.classId), Number(req.query.subjectId))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function getStudentMasteryHeatmapHandler(req: Request, res: Response) {
  try { res.json(await getStudentMasteryHeatmap(Number(req.query.classId), Number(req.query.subjectId))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function getScoreTrendHandler(req: Request, res: Response) {
  try { res.json(await getScoreTrend(Number(req.query.classId), Number(req.query.subjectId))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

// ==================== 知识点管理 ====================
export async function getKnowledgeTreeHandler(req: Request, res: Response) {
  try { res.json(await getKnowledgeTree(req.query.subjectId ? Number(req.query.subjectId) : undefined, req.query.gradeId ? Number(req.query.gradeId) : undefined)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function createKnowledgePointHandler(req: Request, res: Response) {
  try { res.status(201).json(await createKnowledgePoint(req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function updateKnowledgePointHandler(req: Request, res: Response) {
  try { res.json(await updateKnowledgePoint(Number(req.params.id), req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function deleteKnowledgePointHandler(req: Request, res: Response) {
  try { await deleteKnowledgePoint(Number(req.params.id)); res.json({ success: true }); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function recordWeaknessHandler(req: Request, res: Response) {
  try { res.status(201).json(await recordWeakness(req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
}
