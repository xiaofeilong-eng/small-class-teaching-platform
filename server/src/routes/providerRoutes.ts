import { Router, Request, Response } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware';
import {
  getProviders, createProvider, updateProvider, deleteProvider,
  testProviderConnection, PRESET_PROVIDERS,
} from '../services/providerService';

const router = Router();
router.use(authMiddleware);

// 查看所有厂商（教师和管理员均可查看列表，但只有管理员可修改）
router.get('/providers', async (_req: Request, res: Response) => {
  try {
    const providers = await getProviders();
    // 脱敏：只返回key的前4后4
    const safe = providers.map((p) => ({
      ...p,
      apiKey: p.apiKey ? `${p.apiKey.substring(0, 4)}****${p.apiKey.substring(p.apiKey.length - 4)}` : '',
    }));
    res.json(safe);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// 获取预设厂商模板
router.get('/provider-presets', (_req: Request, res: Response) => {
  res.json(PRESET_PROVIDERS);
});

// 添加厂商（仅管理员）
router.post('/providers', roleMiddleware('admin'), async (req: Request, res: Response) => {
  try {
    const provider = await createProvider(req.body);
    res.status(201).json(provider);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// 更新厂商（仅管理员）
router.put('/providers/:id', roleMiddleware('admin'), async (req: Request, res: Response) => {
  try {
    const provider = await updateProvider(Number(req.params.id), req.body);
    res.json(provider);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// 删除厂商（仅管理员）
router.delete('/providers/:id', roleMiddleware('admin'), async (req: Request, res: Response) => {
  try {
    await deleteProvider(Number(req.params.id));
    res.json({ success: true });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// 测试连接
router.post('/providers/test', async (req: Request, res: Response) => {
  try {
    const result = await testProviderConnection(req.body);
    res.json(result);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

export default router;
