import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  getAdvancedClassStatsHandler, getItemAnalysisHandler,
  getStudentAnalysisHandler, getKnowledgeCorrelationHandler,
  getGradeComparisonHandler, getSameTypeTrendHandler,
  getClassStatsHandler, getClassWeakPointsHandler,
  getStudentMasteryHeatmapHandler, getScoreTrendHandler,
  getKnowledgeTreeHandler, createKnowledgePointHandler,
  updateKnowledgePointHandler, deleteKnowledgePointHandler,
  recordWeaknessHandler,
} from '../controllers/analysisController';

const router = Router();
router.use(authMiddleware);

// 高级分析
router.get('/advanced-stats/:sessionId', getAdvancedClassStatsHandler);
router.get('/item-analysis/:sessionId', getItemAnalysisHandler);
router.get('/student/:studentId', getStudentAnalysisHandler);
router.get('/knowledge-correlation', getKnowledgeCorrelationHandler);
router.get('/grade-comparison', getGradeComparisonHandler);
router.get('/same-type-trend', getSameTypeTrendHandler);

// 基础分析（已有）
router.get('/stats/:sessionId', getClassStatsHandler);
router.get('/weak-points', getClassWeakPointsHandler);
router.get('/mastery-heatmap', getStudentMasteryHeatmapHandler);
router.get('/score-trend', getScoreTrendHandler);

// 知识点管理
router.get('/knowledge-tree', getKnowledgeTreeHandler);
router.post('/knowledge-points', createKnowledgePointHandler);
router.put('/knowledge-points/:id', updateKnowledgePointHandler);
router.delete('/knowledge-points/:id', deleteKnowledgePointHandler);

// 薄弱点录入
router.post('/weakness-record', recordWeaknessHandler);

export default router;
