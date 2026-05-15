import { Request, Response } from 'express';
import { login, createUser, getUsers, toggleUserStatus } from '../services/authService';

export async function loginHandler(req: Request, res: Response) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: '请输入用户名和密码' });
      return;
    }
    const result = await login(username, password);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
}

export async function registerHandler(req: Request, res: Response) {
  try {
    const { username, password, realName, role } = req.body;
    if (!username || !password || !realName) {
      res.status(400).json({ error: '请填写必填字段' });
      return;
    }
    const userRole = (role === 'admin' ? 'admin' : 'teacher') as 'admin' | 'teacher';
    const user = await createUser(username, password, realName, userRole);
    res.status(201).json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
}

export async function getMeHandler(req: Request, res: Response) {
  // 返回完整用户信息，而非仅JWT中的payload
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, username: true, realName: true, role: true, isActive: true, createdAt: true },
    });
    await prisma.$disconnect();
    if (!user) { res.status(404).json({ error: '用户不存在' }); return; }
    res.json(user);
  } catch {
    // 降级：返回JWT payload
    res.json(req.user);
  }
}

export async function getUsersHandler(_req: Request, res: Response) {
  try {
    const users = await getUsers();
    res.json(users);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

export async function toggleUserStatusHandler(req: Request, res: Response) {
  try {
    const userId = req.params.userId as string;
    const result = await toggleUserStatus(userId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
}
