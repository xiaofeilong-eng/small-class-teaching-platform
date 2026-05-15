import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { generateToken, AuthPayload } from '../middleware/authMiddleware';

const prisma = new PrismaClient();

export async function login(username: string, password: string) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) {
    throw new Error('用户名或密码错误');
  }
  if (!user.isActive) {
    throw new Error('账号已被禁用，请联系管理员');
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new Error('用户名或密码错误');
  }

  const payload: AuthPayload = {
    userId: user.id,
    username: user.username,
    role: user.role,
  };
  const token = generateToken(payload);

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      realName: user.realName,
      role: user.role,
    },
  };
}

export async function createUser(
  username: string,
  password: string,
  realName: string,
  role: 'admin' | 'teacher',
) {
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    throw new Error('用户名已存在');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { username, passwordHash, realName, role },
    select: { id: true, username: true, realName: true, role: true, isActive: true },
  });
  return user;
}

export async function getUsers() {
  return prisma.user.findMany({
    select: { id: true, username: true, realName: true, role: true, isActive: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
}

export async function toggleUserStatus(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error('用户不存在');
  return prisma.user.update({
    where: { id: userId },
    data: { isActive: !user.isActive },
    select: { id: true, username: true, isActive: true },
  });
}
