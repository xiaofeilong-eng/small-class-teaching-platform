import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ==================== 知识点树 CRUD ====================
export async function getKnowledgeTree(subjectId?: number, gradeId?: number) {
  const where: any = {};
  if (subjectId) where.subjectId = subjectId;
  if (gradeId) where.gradeId = gradeId;

  const points = await prisma.knowledgePoint.findMany({
    where,
    orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
  });

  return buildTree(points);
}

function buildTree(points: any[]) {
  const map = new Map<number, any>();
  const roots: any[] = [];

  points.forEach((p) => {
    map.set(p.id, { ...p, children: [] });
  });

  points.forEach((p) => {
    const node = map.get(p.id);
    if (p.parentId && map.has(p.parentId)) {
      map.get(p.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

export async function createKnowledgePoint(data: {
  parentId?: number;
  name: string;
  subjectId: number;
  gradeId: number;
  level?: number;
  isLeaf?: boolean;
}) {
  let level = data.level || 1;
  if (data.parentId) {
    const parent = await prisma.knowledgePoint.findUnique({ where: { id: data.parentId } });
    if (parent) level = parent.level + 1;
  }

  return prisma.knowledgePoint.create({
    data: {
      parentId: data.parentId || null,
      name: data.name,
      subjectId: data.subjectId,
      gradeId: data.gradeId,
      level,
      isLeaf: data.isLeaf ?? true,
    },
  });
}

export async function updateKnowledgePoint(id: number, data: { name?: string; isLeaf?: boolean }) {
  return prisma.knowledgePoint.update({ where: { id }, data });
}

export async function deleteKnowledgePoint(id: number) {
  const children = await prisma.knowledgePoint.count({ where: { parentId: id } });
  if (children > 0) throw new Error('该知识点下有子知识点，请先删除子级');
  return prisma.knowledgePoint.delete({ where: { id } });
}

// ==================== 薄弱点手动录入 ====================
export async function recordWeakness(data: {
  studentIds: number[];
  kpId: number;
  subjectId: number;
  masteryLevel: 'not_mastered' | 'basic' | 'intermediate' | 'proficient';
}) {
  const results = [];
  for (const studentId of data.studentIds) {
    const record = await prisma.knowledgeMastery.upsert({
      where: { studentId_kpId: { studentId, kpId: data.kpId } },
      create: {
        studentId,
        kpId: data.kpId,
        subjectId: data.subjectId,
        masteryLevel: data.masteryLevel,
        source: 'manual',
      },
      update: {
        masteryLevel: data.masteryLevel,
        source: 'manual',
      },
    });
    results.push(record);
  }
  return results;
}

export async function getStudentMastery(studentId: number, subjectId?: number) {
  const where: any = { studentId };
  if (subjectId) where.subjectId = subjectId;

  return prisma.knowledgeMastery.findMany({
    where,
    include: { kp: true },
    orderBy: { updatedAt: 'desc' },
  });
}
