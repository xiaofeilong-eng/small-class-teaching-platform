import { Router } from 'express';
import { loginHandler, registerHandler, getMeHandler, getUsersHandler, toggleUserStatusHandler } from '../controllers/authController';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware';

const router = Router();

router.post('/login', loginHandler);
router.post('/register', registerHandler);
router.get('/me', authMiddleware, getMeHandler);
router.get('/users', authMiddleware, roleMiddleware('admin'), getUsersHandler);
router.patch('/users/:userId/toggle', authMiddleware, roleMiddleware('admin'), toggleUserStatusHandler);

export default router;
