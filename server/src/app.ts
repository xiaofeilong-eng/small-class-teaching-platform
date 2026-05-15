import express from 'express';
import cors from 'cors';
import routes from './routes/index';

const app = express();

// 基础中间件
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// 静态文件（上传的文件）
app.use('/uploads', express.static('uploads'));

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 挂载所有路由
app.use('/api', routes);

export default app;
