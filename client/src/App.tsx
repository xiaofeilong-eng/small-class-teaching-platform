import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import Layout from '@/components/layout/Layout';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import AdminPanel from '@/pages/AdminPanel';
import ExamManage from '@/pages/ExamManage';
import DataAnalysis from '@/pages/DataAnalysis';
import WeaknessRecord from '@/pages/WeaknessRecord';
import OcrRecognition from '@/pages/OcrRecognition';
import ResourceHub from '@/pages/ResourceHub';
import ApiKeyManager from '@/pages/ApiKeyManager';
import LearningPath from '@/pages/LearningPath';
import KnowledgeManage from '@/pages/KnowledgeManage';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (user?.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const token = useAuthStore((s) => s.token);

  // 应用启动时从服务端重新验证用户身份，不盲信 localStorage
  useEffect(() => {
    if (token) fetchMe();
  }, []);

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="exam" element={<ExamManage />} />
        <Route path="ocr" element={<OcrRecognition />} />
        <Route path="weakness" element={<WeaknessRecord />} />
        <Route path="resources" element={<ResourceHub />} />
        <Route path="analysis" element={<DataAnalysis />} />
        <Route path="admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
        <Route path="providers" element={<ApiKeyManager />} />
        <Route path="learning-path" element={<LearningPath />} />
        <Route path="knowledge" element={<KnowledgeManage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
