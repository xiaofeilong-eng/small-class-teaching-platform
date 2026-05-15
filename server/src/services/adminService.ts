import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ==================== 年级 ====================
export async function getGrades() {
  return prisma.grade.findMany({ orderBy: { sortOrder: 'asc' } });
}

export async function createGrade(name: string, sortOrder?: number) {
  return prisma.grade.create({ data: { name, sortOrder: sortOrder ?? 0 } });
}

export async function updateGrade(id: number, data: { name?: string; sortOrder?: number }) {
  return prisma.grade.update({ where: { id }, data });
}

export async function deleteGrade(id: number) {
  const students = await prisma.student.count({ where: { gradeId: id } });
  if (students > 0) throw new Error('该年级下存在学生，无法删除');
  return prisma.grade.delete({ where: { id } });
}

// ==================== 学科 ====================
export async function getSubjects() {
  return prisma.subject.findMany({ orderBy: { sortOrder: 'asc' } });
}

export async function createSubject(name: string, sortOrder?: number) {
  return prisma.subject.create({ data: { name, sortOrder: sortOrder ?? 0 } });
}

export async function updateSubject(id: number, data: { name?: string; sortOrder?: number }) {
  return prisma.subject.update({ where: { id }, data });
}

export async function deleteSubject(id: number) {
  return prisma.subject.delete({ where: { id } });
}

// ==================== 班级 ====================
export async function getClasses(gradeId?: number) {
  const where = gradeId ? { gradeId } : {};
  return prisma.class.findMany({
    where,
    include: { grade: true },
    orderBy: [{ grade: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
  });
}

export async function createClass(name: string, gradeId: number, sortOrder?: number) {
  return prisma.class.create({
    data: { name, gradeId, sortOrder: sortOrder ?? 0 },
    include: { grade: true },
  });
}

export async function updateClass(id: number, data: { name?: string; gradeId?: number; sortOrder?: number }) {
  return prisma.class.update({ where: { id }, data, include: { grade: true } });
}

export async function deleteClass(id: number) {
  const students = await prisma.student.count({ where: { classId: id } });
  if (students > 0) throw new Error('该班级下存在学生，无法删除');
  return prisma.class.delete({ where: { id } });
}

// ==================== 学生 ====================
export async function getStudents(gradeId?: number, classId?: number, page = 1, pageSize = 50) {
  const where: any = {};
  if (gradeId) where.gradeId = gradeId;
  if (classId) where.classId = classId;

  const [data, total] = await Promise.all([
    prisma.student.findMany({
      where,
      include: { grade: true, class: true },
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { studentNo: 'asc' },
    }),
    prisma.student.count({ where }),
  ]);

  return { data, total, page, pageSize };
}

export async function createStudent(studentNo: string, gradeId: number, classId: number) {
  const existing = await prisma.student.findUnique({ where: { studentNo } });
  if (existing) throw new Error(`学号 ${studentNo} 已存在`);
  return prisma.student.create({
    data: { studentNo, gradeId, classId },
    include: { grade: true, class: true },
  });
}

export async function batchCreateStudents(
  students: Array<{ studentNo: string; gradeId: number; classId: number }>,
) {
  const results: { success: Array<{ studentNo: string }>; errors: Array<{ studentNo: string; error: string }> } = {
    success: [],
    errors: [],
  };

  for (const s of students) {
    try {
      const existing = await prisma.student.findUnique({ where: { studentNo: s.studentNo } });
      if (existing) {
        results.errors.push({ studentNo: s.studentNo, error: '学号已存在' });
        continue;
      }
      await prisma.student.create({ data: s });
      results.success.push({ studentNo: s.studentNo });
    } catch (err: any) {
      results.errors.push({ studentNo: s.studentNo, error: err.message });
    }
  }

  return results;
}

export async function updateStudent(id: number, data: { studentNo?: string; gradeId?: number; classId?: number }) {
  return prisma.student.update({ where: { id }, data, include: { grade: true, class: true } });
}

export async function deleteStudent(id: number) {
  return prisma.student.delete({ where: { id } });
}
