import { Request, Response } from 'express';
import {
  getGrades, createGrade, updateGrade, deleteGrade,
  getSubjects, createSubject, updateSubject, deleteSubject,
  getClasses, createClass, updateClass, deleteClass,
  getStudents, createStudent, batchCreateStudents, updateStudent, deleteStudent,
} from '../services/adminService';

// ==================== 年级 ====================
export async function getGradesHandler(_req: Request, res: Response) {
  try {
    const grades = await getGrades();
    res.json(grades);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function createGradeHandler(req: Request, res: Response) {
  try {
    const grade = await createGrade(req.body.name, req.body.sortOrder);
    res.status(201).json(grade);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function updateGradeHandler(req: Request, res: Response) {
  try {
    const grade = await updateGrade(Number(req.params.id), req.body);
    res.json(grade);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function deleteGradeHandler(req: Request, res: Response) {
  try {
    await deleteGrade(Number(req.params.id));
    res.json({ success: true });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

// ==================== 学科 ====================
export async function getSubjectsHandler(_req: Request, res: Response) {
  try {
    const subjects = await getSubjects();
    res.json(subjects);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function createSubjectHandler(req: Request, res: Response) {
  try {
    const subject = await createSubject(req.body.name, req.body.sortOrder);
    res.status(201).json(subject);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function updateSubjectHandler(req: Request, res: Response) {
  try {
    const subject = await updateSubject(Number(req.params.id), req.body);
    res.json(subject);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function deleteSubjectHandler(req: Request, res: Response) {
  try {
    await deleteSubject(Number(req.params.id));
    res.json({ success: true });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

// ==================== 班级 ====================
export async function getClassesHandler(req: Request, res: Response) {
  try {
    const gradeId = req.query.gradeId ? Number(req.query.gradeId) : undefined;
    const classes = await getClasses(gradeId);
    res.json(classes);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function createClassHandler(req: Request, res: Response) {
  try {
    const cls = await createClass(req.body.name, req.body.gradeId, req.body.sortOrder);
    res.status(201).json(cls);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function updateClassHandler(req: Request, res: Response) {
  try {
    const cls = await updateClass(Number(req.params.id), req.body);
    res.json(cls);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function deleteClassHandler(req: Request, res: Response) {
  try {
    await deleteClass(Number(req.params.id));
    res.json({ success: true });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

// ==================== 学生 ====================
export async function getStudentsHandler(req: Request, res: Response) {
  try {
    const gradeId = req.query.gradeId ? Number(req.query.gradeId) : undefined;
    const classId = req.query.classId ? Number(req.query.classId) : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const pageSize = req.query.pageSize ? Number(req.query.pageSize) : 50;
    const result = await getStudents(gradeId, classId, page, pageSize);
    res.json(result);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
}

export async function createStudentHandler(req: Request, res: Response) {
  try {
    const student = await createStudent(req.body.studentNo, req.body.gradeId, req.body.classId);
    res.status(201).json(student);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function batchCreateStudentsHandler(req: Request, res: Response) {
  try {
    const result = await batchCreateStudents(req.body.students);
    res.status(201).json(result);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function updateStudentHandler(req: Request, res: Response) {
  try {
    const student = await updateStudent(Number(req.params.id), req.body);
    res.json(student);
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}

export async function deleteStudentHandler(req: Request, res: Response) {
  try {
    await deleteStudent(Number(req.params.id));
    res.json({ success: true });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
}
