import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('开始填充种子数据...');

  // 1. 创建管理员
  const adminHash = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash: adminHash,
      realName: '系统管理员',
      role: 'admin',
    },
  });

  // 2. 创建教师
  const teacherHash = await bcrypt.hash('teacher123', 10);
  await prisma.user.upsert({
    where: { username: 'teacher' },
    update: {},
    create: {
      username: 'teacher',
      passwordHash: teacherHash,
      realName: '张老师',
      role: 'teacher',
    },
  });

  // 3. 创建年级 (1-6年级) — 先检查避免重复
  const gradeNames = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'];
  const existingGrades = await prisma.grade.count();
  let grades;
  if (existingGrades >= gradeNames.length) {
    grades = await prisma.grade.findMany({ orderBy: { sortOrder: 'asc' } });
  } else {
    grades = await Promise.all(
      gradeNames.map((name, i) =>
        prisma.grade.create({ data: { name, sortOrder: i + 1 } }),
      ),
    );
  }

  // 4. 创建学科 — 先检查避免重复
  const subjectNames = ['语文', '数学', '英语', '科学', '道德与法治', '音乐', '美术', '体育'];
  const existingSubjects = await prisma.subject.count();
  let subjects;
  if (existingSubjects >= subjectNames.length) {
    subjects = await prisma.subject.findMany({ orderBy: { sortOrder: 'asc' } });
  } else {
    subjects = await Promise.all(
      subjectNames.map((name, i) =>
        prisma.subject.create({ data: { name, sortOrder: i + 1 } }),
      ),
    );
  }
  );

  // 5. 创建班级和学生（按真实学校数据）
  const cnNum: Record<string, number> = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6 };
  const classConfig: Record<string, Array<{ name: string; count: number }>> = {
    '一年级': [{ name: '一班', count: 18 }],
    '二年级': [{ name: '一班', count: 36 }],
    '三年级': [{ name: '一班', count: 17 }],
    '四年级': [{ name: '一班', count: 20 }, { name: '二班', count: 19 }],
    '五年级': [{ name: '一班', count: 22 }, { name: '二班', count: 22 }],
    '六年级': [{ name: '一班', count: 22 }, { name: '二班', count: 22 }],
  };
  const enrollmentYear: Record<string, number> = {
    '一年级': 2025, '二年级': 2024, '三年级': 2023, '四年级': 2022, '五年级': 2021, '六年级': 2020,
  };

  for (const grade of grades) {
    const classes = classConfig[grade.name];
    if (!classes) continue;
    for (const clsInfo of classes) {
      const sortOrder = cnNum[clsInfo.name.replace('班', '')] || 1;
      const cls = await prisma.class.create({
        data: { name: clsInfo.name, gradeId: grade.id, sortOrder },
      });
      const year = enrollmentYear[grade.name];
      const gradeNum = String(grade.sortOrder).padStart(2, '0');
      const classNum = String(sortOrder).padStart(2, '0');
      for (let i = 1; i <= clsInfo.count; i++) {
        const studentNo = String(year) + gradeNum + classNum + String(i).padStart(2, '0');
        await prisma.student.create({ data: { studentNo, gradeId: grade.id, classId: cls.id } });
      }
    }
  }

  // 7. 创建知识点 (以二年级数学为例)
  const mathSubject = subjects[1]; // 数学
  const grade2 = grades[1]; // 二年级
  const kpTree = [
    {
      name: '数与运算',
      children: [
        { name: '100以内加减法', children: ['不进位加法', '进位加法', '不退位减法', '退位减法', '连加连减'] },
        { name: '乘法初步', children: ['乘法意义', '2-5乘法口诀', '6-9乘法口诀', '乘法应用题'] },
        { name: '除法初步', children: ['除法意义', '用口诀求商', '有余数除法', '除法应用题'] },
      ],
    },
    {
      name: '图形与几何',
      children: [
        { name: '长度单位', children: ['厘米认识', '米的认识', '单位换算', '测量与估算'] },
        { name: '角的认识', children: ['角的定义', '直角锐角钝角', '画角'] },
      ],
    },
    {
      name: '统计与概率',
      children: [{ name: '数据收集', children: ['分类统计', '简单统计表', '统计图阅读'] }],
    },
  ];

  async function createKpTree(
    nodes: any[],
    parentId: number | null,
    subjectId: number,
    gradeId: number,
    level: number,
  ) {
    for (const node of nodes) {
      const kp = await prisma.knowledgePoint.create({
        data: {
          parentId,
          name: node.name,
          subjectId,
          gradeId,
          level,
          isLeaf: !node.children || node.children.every((c: any) => typeof c === 'string'),
        },
      });
      if (node.children && node.children.length > 0) {
        if (typeof node.children[0] === 'string') {
          // leaf children
          for (const childName of node.children) {
            await prisma.knowledgePoint.create({
              data: {
                parentId: kp.id,
                name: childName,
                subjectId,
                gradeId,
                level: level + 1,
                isLeaf: true,
              },
            });
          }
        } else {
          await createKpTree(node.children, kp.id, subjectId, gradeId, level + 1);
        }
      }
    }
  }

  await createKpTree(kpTree, null, mathSubject.id, grade2.id, 1);

  console.log('种子数据填充完成!');
  console.log('管理员: admin / admin123');
  console.log('教师: teacher / teacher123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
