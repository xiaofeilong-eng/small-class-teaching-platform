import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  getExamSessionsHandler, createExamSessionHandler, getExamSessionHandler, deleteExamSessionHandler,
  uploadExcelPreviewHandler, importExcelHandler, getExamResultsHandler,
} from '../controllers/examController';

const router = Router();
router.use(authMiddleware);

const uploadDir = path.join(__dirname, '../../uploads/excel');
const upload = multer({ dest: uploadDir, limits: { fileSize: 10 * 1024 * 1024 } });

// 考试场次
router.get('/sessions', getExamSessionsHandler);
router.post('/sessions', createExamSessionHandler);
router.get('/sessions/:id', getExamSessionHandler);
router.delete('/sessions/:id', deleteExamSessionHandler);

// Excel上传与导入
router.post('/upload/preview', upload.single('file'), uploadExcelPreviewHandler);
router.post('/import', importExcelHandler);

// 查看成绩
router.get('/sessions/:id/results', getExamResultsHandler);

export default router;
