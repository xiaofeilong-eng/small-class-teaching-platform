import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { getGrades } from '../services/adminService';
import { getSubjects } from '../services/adminService';
import { getClasses } from '../services/adminService';

const router = Router();
router.use(authMiddleware);

// 公开的参考数据接口（教师和管理员均可访问）
router.get('/grades', async (_req, res) => {
  try {
    const grades = await getGrades();
    res.json(grades);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get('/subjects', async (_req, res) => {
  try {
    const subjects = await getSubjects();
    res.json(subjects);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get('/classes', async (req, res) => {
  try {
    const gradeId = req.query.gradeId ? Number(req.query.gradeId) : undefined;
    const classes = await getClasses(gradeId);
    res.json(classes);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

export default router;
