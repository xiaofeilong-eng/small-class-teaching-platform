import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { authMiddleware } from '../middleware/authMiddleware';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = Router();
router.use(authMiddleware);

const uploadDir = path.join(__dirname, '../../uploads/resources');
const upload = multer({ dest: uploadDir, limits: { fileSize: 100 * 1024 * 1024 } });

// 上传资源
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const { title, description, subjectId, gradeId, kpIds, type } = req.body;
    if (!req.file) { res.status(400).json({ error: '请上传文件' }); return; }

    const resource = await prisma.resource.create({
      data: {
        title,
        description,
        subjectId: Number(subjectId),
        gradeId: Number(gradeId),
        kpIds: kpIds ? JSON.parse(kpIds) : [],
        type: type || 'other',
        fileUrl: `/uploads/resources/${req.file.filename}`,
        fileSize: req.file.size,
        fileType: req.file.mimetype,
        uploadedBy: req.user!.userId,
      },
    });
    res.status(201).json(resource);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// 资源列表
router.get('/list', async (req: Request, res: Response) => {
  try {
    const { subjectId, gradeId, type, search, page = '1', pageSize = '20' } = req.query;
    const where: any = {};

    if (subjectId) where.subjectId = Number(subjectId);
    if (gradeId) where.gradeId = Number(gradeId);
    if (type) where.type = type;
    if (search) where.title = { contains: String(search) };

    const [data, total] = await Promise.all([
      prisma.resource.findMany({
        where,
        include: { subject: true, uploader: { select: { realName: true } } },
        skip: (Number(page) - 1) * Number(pageSize),
        take: Number(pageSize),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.resource.count({ where }),
    ]);

    res.json({ data, total, page: Number(page), pageSize: Number(pageSize) });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// 收藏/取消收藏
router.post('/:id/favorite', async (req: Request, res: Response) => {
  try {
    const resourceId = Number(req.params.id);
    const userId = req.user!.userId;

    const existing = await prisma.favorite.findUnique({
      where: { userId_resourceId: { userId, resourceId } },
    });

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      await prisma.resource.update({ where: { id: resourceId }, data: { favoriteCount: { decrement: 1 } } });
      res.json({ favorited: false });
    } else {
      await prisma.favorite.create({ data: { userId, resourceId } });
      await prisma.resource.update({ where: { id: resourceId }, data: { favoriteCount: { increment: 1 } } });
      res.json({ favorited: true });
    }
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// 删除资源
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.resource.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

export default router;
