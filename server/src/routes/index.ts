import { Router } from 'express';
import authRoutes from './authRoutes';
import adminRoutes from './adminRoutes';
import dataRoutes from './dataRoutes';
import examRoutes from './examRoutes';
import analysisRoutes from './analysisRoutes';
import ocrRoutes from './ocrRoutes';
import resourceRoutes from './resourceRoutes';
import aiRoutes from './aiRoutes';
import systemRoutes from './systemRoutes';
import providerRoutes from './providerRoutes';
import dashboardRoutes from './dashboardRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/data', dataRoutes);
router.use('/exam', examRoutes);
router.use('/analysis', analysisRoutes);
router.use('/ocr', ocrRoutes);
router.use('/resources', resourceRoutes);
router.use('/ai', aiRoutes);
router.use('/system', systemRoutes);
router.use('/ai-providers', providerRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
