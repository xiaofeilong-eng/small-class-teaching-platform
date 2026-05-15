import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware';
import {
  getGradesHandler, createGradeHandler, updateGradeHandler, deleteGradeHandler,
  getSubjectsHandler, createSubjectHandler, updateSubjectHandler, deleteSubjectHandler,
  getClassesHandler, createClassHandler, updateClassHandler, deleteClassHandler,
  getStudentsHandler, createStudentHandler, batchCreateStudentsHandler, updateStudentHandler, deleteStudentHandler,
} from '../controllers/adminController';

const router = Router();

// 所有管理路由需要登录 + admin 权限
router.use(authMiddleware, roleMiddleware('admin'));

// 年级
router.get('/grades', getGradesHandler);
router.post('/grades', createGradeHandler);
router.put('/grades/:id', updateGradeHandler);
router.delete('/grades/:id', deleteGradeHandler);

// 学科
router.get('/subjects', getSubjectsHandler);
router.post('/subjects', createSubjectHandler);
router.put('/subjects/:id', updateSubjectHandler);
router.delete('/subjects/:id', deleteSubjectHandler);

// 班级
router.get('/classes', getClassesHandler);
router.post('/classes', createClassHandler);
router.put('/classes/:id', updateClassHandler);
router.delete('/classes/:id', deleteClassHandler);

// 学生
router.get('/students', getStudentsHandler);
router.post('/students', createStudentHandler);
router.post('/students/batch', batchCreateStudentsHandler);
router.put('/students/:id', updateStudentHandler);
router.delete('/students/:id', deleteStudentHandler);

export default router;
