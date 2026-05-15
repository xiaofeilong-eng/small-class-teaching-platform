// 用户
export interface User {
  id: string;
  username: string;
  realName: string;
  role: 'admin' | 'teacher';
  isActive?: boolean;
  createdAt?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// 年级 / 学科 / 班级
export interface Grade {
  id: number;
  name: string;
  sortOrder: number;
}

export interface Subject {
  id: number;
  name: string;
  sortOrder: number;
}

export interface ClassInfo {
  id: number;
  name: string;
  gradeId: number;
  grade?: Grade;
}

// 学生
export interface Student {
  id: number;
  studentNo: string;
  gradeId: number;
  classId: number;
  grade?: Grade;
  class?: ClassInfo;
}

// 考试场次
export interface ExamSession {
  id: number;
  name: string;
  subjectId: number;
  gradeId: number;
  classId: number;
  testType?: string; // classroom_test / unit_quiz / comprehensive
  testDate: string;
  createdBy: string;
  subject?: Subject;
  grade?: Grade;
  class?: ClassInfo;
}

export const TEST_TYPE_LABELS: Record<string, string> = {
  classroom_test: '课堂测试',
  unit_quiz: '单元小测',
  comprehensive: '阶段综合',
};

export const TEST_TYPE_COLORS: Record<string, string> = {
  classroom_test: 'bg-green-100 text-green-700',
  unit_quiz: 'bg-blue-100 text-blue-700',
  comprehensive: 'bg-purple-100 text-purple-700',
};

export interface GradeComparisonData {
  classes: Array<{ classId: number; className: string; avgScore: number; median: number; stdDev: number; passRate: number; excellentRate: number; boxData: number[]; recentAvg: number; prevAvg: number; changeRate: number; sessionCount: number; weakPoints: Array<{ name: string; weakRate: number }> }>;
  balance: { gradeAvg: number; gradeSD: number; cv: number; maxGap: number; level: string; classCount: number };
  descriptions: MethodNote[];
}

// 试卷
export interface ExamPaper {
  id: number;
  sessionId: number;
  fileUrl?: string;
  totalScore?: number;
  questionCount?: number;
  status: 'pending' | 'processing' | 'done' | 'error';
}

// 题目
export interface Question {
  id: number;
  paperId: number;
  sortOrder: number;
  content: string;
  contentType: 'text' | 'rich' | 'image' | 'audio' | 'mixed';
  questionType: 'single_choice' | 'multi_choice' | 'calculation' | 'short_answer' | 'fill_blank' | 'true_false';
  options?: Record<string, string>;
  standardAnswer?: string;
  maxScore: number;
  kpIds: number[];
  source: string;
  ocrConfidence?: number;
}

// 学生答题
export interface StudentAnswer {
  id: number;
  questionId: number;
  studentId: number;
  answer?: string;
  actualScore?: number;
  isCorrect?: boolean;
  ocrRaw?: string;
}

// 知识点
export interface KnowledgePoint {
  id: number;
  parentId?: number;
  name: string;
  subjectId: number;
  gradeId: number;
  level: number;
  isLeaf: boolean;
  sortOrder: number;
  children?: KnowledgePoint[];
}

// 知识掌握度
export interface KnowledgeMastery {
  id: number;
  studentId: number;
  kpId: number;
  subjectId: number;
  masteryLevel: 'not_mastered' | 'basic' | 'intermediate' | 'proficient';
  source: 'auto' | 'manual';
  updatedAt: string;
}

// 教学资源
export interface Resource {
  id: number;
  title: string;
  description?: string;
  subjectId: number;
  gradeId: number;
  kpIds: number[];
  type: 'courseware' | 'lesson_plan' | 'exercise' | 'micro_video' | 'audio' | 'other';
  fileUrl: string;
  fileSize?: number;
  fileType?: string;
  downloadCount: number;
  favoriteCount: number;
}

// 掌握等级映射
export const MASTERY_LABELS: Record<string, string> = {
  not_mastered: '未掌握',
  basic: '初步掌握',
  intermediate: '基本掌握',
  proficient: '熟练掌握',
};

export const MASTERY_COLORS: Record<string, string> = {
  not_mastered: '#ef4444',
  basic: '#f59e0b',
  intermediate: '#3b82f6',
  proficient: '#22c55e',
};

// API 响应
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  details?: Array<{ field: string; message: string }>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

// ==================== 分析数据类型 ====================

export interface MethodNote {
  method: string;
  formula: string;
  meaning: string;
  suggestion: string;
}

export interface AdvancedStats {
  basic: {
    count: number; mean: number; median: number; mode: number[];
    stdDev: number; variance: number; range: { min: number; max: number }; sum: number;
  };
  distribution: { skewness: number; kurtosis: number; normality: string };
  percentiles: { p10: number; p25: number; p50: number; p75: number; p90: number };
  rates: { passRate: number; excellentRate: number; lowRate: number };
  scoreDistribution: Array<{ range: string; count: number; percent: number }>;
  perQuestion: Array<{ questionId: number; sortOrder: number; content: string; maxScore: number; avgScore: number; scoreRate: number; stdDev: number }>;
  descriptions: MethodNote[];
  session: { id: number; name: string; subject: string; grade: string; className: string };
}

export interface ItemAnalysis {
  session: { id: number; name: string; subject: string };
  questions: Array<{
    questionId: number; sortOrder: number; content: string; questionType: string; maxScore: number;
    difficulty: number; difficultyLevel: string; difficultyMeaning: string;
    discrimination: number; discriminationLevel: string; discriminationMeaning: string; discriminationSuggestion: string;
    avgScore: number; scoreRate: number; stdDev: number; scoreDistribution: Record<number, number>;
  }>;
  reliability: { alpha: number; level: string; meaning: string; suggestion: string };
  highGroupSize: number; lowGroupSize: number;
  descriptions: MethodNote[];
}

export interface StudentAnalysis {
  profile: { studentId: number; studentNo: string; grade: string; className: string; totalExams: number; avgScoreRate: number };
  perSubject: Array<{ subjectId: number; name: string; avgScoreRate: number }>;
  scoreHistory: Array<{ sessionId: number; sessionName: string; date: string; subjectName: string; score: number; maxScore: number; scoreRate: number }>;
  knowledgeRadar: Array<{ kpId: number; name: string; subjectName: string; masteryLevel: string; code: number; source: string }>;
  strengths: Array<{ name: string; masteryLevel?: string }>;
  weaknesses: Array<{ name: string; masteryLevel?: string }>;
  classRank: { rank: number; totalStudents: number; percentile: number; aboveAvg: boolean; diffFromAvg: number; topPercent: number } | null;
  descriptions: MethodNote[];
}

export interface KnowledgeCorrelation {
  correlations: Array<{ kp1: { id: number; name: string }; kp2: { id: number; name: string }; strength: number; direction: string; significance: string }>;
  kps: Array<{ id: number; name: string }>;
  studentCount: number;
  descriptions: MethodNote[];
}

export interface HeatmapData {
  students: Array<{ id: number; studentNo: string }>;
  kps: Array<{ id: number; name: string }>;
  data: number[][];
}

export interface TrendPoint {
  sessionName: string;
  date: string;
  avgScore: number;
  passRate: number;
}
