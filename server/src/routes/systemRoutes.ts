import { Router, Request, Response } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware';
import {
  getConfig, updateConfigs, initDefaultConfigs,
  createBackup, listBackups, deleteBackup,
} from '../services/systemService';

const router = Router();
router.use(authMiddleware, roleMiddleware('admin'));

// ==================== 系统配置 ====================

router.get('/config', async (_req: Request, res: Response) => {
  try {
    const configs = await getConfig();
    res.json(configs);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.put('/config', async (req: Request, res: Response) => {
  try {
    const results = await updateConfigs(req.body);
    res.json(results);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post('/config/init', async (_req: Request, res: Response) => {
  try {
    await initDefaultConfigs();
    res.json({ success: true });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ==================== 数据备份 ====================

router.post('/backup', async (_req: Request, res: Response) => {
  try {
    const result = await createBackup();
    res.json(result);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get('/backups', async (_req: Request, res: Response) => {
  try {
    const backups = await listBackups();
    res.json(backups);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.delete('/backups/:filename', async (req: Request, res: Response) => {
  try {
    await deleteBackup(req.params.filename as string);
    res.json({ success: true });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

export default router;
