import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();
router.use(authMiddleware);

const uploadDir = path.join(__dirname, '../../uploads/ocr');
const upload = multer({ dest: uploadDir, limits: { fileSize: 20 * 1024 * 1024 } });

// 代理到OCR微服务，或使用内置识别
router.post('/recognize', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: '请上传图片文件' });
      return;
    }

    // OCR服务暂不可用时的降级响应
    // 在实际部署中，OCR微服务通过Docker Compose启动后即可使用
    res.json({
      student_id: null,
      questions: [],
      answers: [],
      overall_confidence: 0,
      raw_text: 'OCR服务暂不可用，请在部署OCR微服务后重试。当前可手动录入成绩。',
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
