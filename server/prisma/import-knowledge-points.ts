import { PrismaClient } from '@prisma/client';
import { mathGrade1 } from './kp-data/math-g1';
import { mathGrade2 } from './kp-data/math-g2';
import { mathGrade3 } from './kp-data/math-g3';
import { mathGrade4 } from './kp-data/math-g4';
import { mathGrade5 } from './kp-data/math-g5';
import { mathGrade6 } from './kp-data/math-g6';
import { chineseGrade1 } from './kp-data/chinese-g1';
import { chineseGrade2 } from './kp-data/chinese-g2';
import { chineseGrade3 } from './kp-data/chinese-g3';
import { chineseGrade4 } from './kp-data/chinese-g4';
import { chineseGrade5 } from './kp-data/chinese-g5';
import { chineseGrade6 } from './kp-data/chinese-g6';
import { englishGrade3 } from './kp-data/english-g3';
import { englishGrade4 } from './kp-data/english-g4';
import { englishGrade5 } from './kp-data/english-g5';
import { englishGrade6 } from './kp-data/english-g6';
import type { GradeData, KpUnit, KpLesson, KpPoint } from './kp-data/types';

const prisma = new PrismaClient();

const ALL_DATA: GradeData[] = [
  mathGrade1, mathGrade2, mathGrade3, mathGrade4, mathGrade5, mathGrade6,
  chineseGrade1, chineseGrade2, chineseGrade3, chineseGrade4, chineseGrade5, chineseGrade6,
  englishGrade3, englishGrade4, englishGrade5, englishGrade6,
];

async function importAll() {
  console.log('开始导入全学科知识点...\n');

  // 先清空旧知识点
  await prisma.knowledgeMastery.deleteMany();
  await prisma.knowledgePoint.deleteMany();
  console.log('已清空旧知识点数据\n');

  // 从数据库获取实际ID映射
  const allSubjects = await prisma.subject.findMany();
  const allGrades = await prisma.grade.findMany();
  const subjectMap = new Map(allSubjects.map(s => [s.name, s.id]));
  const gradeMap = new Map(allGrades.map(g => [g.name, g.id]));

  // 数据文件中的ID标记 → 实际名称映射
  const DATA_SUBJECT_NAMES: Record<number, string> = { 1: '语文', 2: '数学', 3: '英语' };
  const DATA_GRADE_NAMES: Record<number, string> = {
    1: '一年级', 2: '二年级', 3: '三年级', 4: '四年级', 5: '五年级', 6: '六年级',
  };

  let totalUnits = 0;
  let totalLessons = 0;
  let totalPoints = 0;

  for (const data of ALL_DATA) {
    // 通过名称查找实际数据库ID
    const subjectName = DATA_SUBJECT_NAMES[data.subjectId];
    const gradeName = DATA_GRADE_NAMES[data.gradeId];
    const actualSubjectId = subjectMap.get(subjectName);
    const actualGradeId = gradeMap.get(gradeName);

    if (!actualSubjectId || !actualGradeId) {
      console.log(`跳过: ${gradeName}${subjectName} (未找到对应ID)`);
      continue;
    }

    const label = `${gradeName}${subjectName}(${data.edition})`;

    // 创建年级根节点 (Level 1)
    const root = await prisma.knowledgePoint.create({
      data: {
        name: label, subjectId: actualSubjectId, gradeId: actualGradeId,
        level: 1, isLeaf: false, sortOrder: data.gradeId,
      },
    });

    let unitCount = 0;
    for (const unit of data.units) {
      unitCount++;
      // 创建单元节点 (Level 2)
      const unitNode = await prisma.knowledgePoint.create({
        data: {
          name: unit.name, subjectId: actualSubjectId, gradeId: actualGradeId,
          parentId: root.id, level: 2, isLeaf: false, sortOrder: unitCount,
        },
      });

      let lessonCount = 0;
      for (const lesson of unit.lessons) {
        lessonCount++;
        // 创建课时/课文节点 (Level 3)
        const lessonNode = await prisma.knowledgePoint.create({
          data: {
            name: `[${lesson.difficulty}] ${lesson.name}`,
            subjectId: actualSubjectId, gradeId: actualGradeId,
            parentId: unitNode.id, level: 3, isLeaf: lesson.points.length === 0,
            sortOrder: lessonCount,
          },
        });

        // 创建具体知识点 (Level 4)
        let pointCount = 0;
        for (const point of lesson.points) {
          pointCount++;
          await prisma.knowledgePoint.create({
            data: {
              name: `[${point.difficulty}] ${point.name}`,
              subjectId: actualSubjectId, gradeId: actualGradeId,
              parentId: lessonNode.id, level: 4, isLeaf: true,
              sortOrder: pointCount,
            },
          });
          totalPoints++;
        }

        // 如果课时有子知识点，更新isLeaf
        if (lesson.points.length > 0) {
          await prisma.knowledgePoint.update({
            where: { id: lessonNode.id }, data: { isLeaf: false },
          });
        }
        totalLessons++;
      }
      totalUnits++;
    }

    console.log(`${label}: ${unitCount}单元, ${totalLessons - (totalUnits > 0 ? 0 : 0)}课, ${totalPoints}知识点`);
  }

  console.log(`\n导入完成!`);
  console.log(`总计: ${ALL_DATA.length}个学科年级, ${totalUnits}个单元, ${totalLessons}个课时, ${totalPoints}个知识点`);
}

importAll()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
