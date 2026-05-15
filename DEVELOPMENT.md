# 乡镇小学小班化教学项目资源网站 — 开发文档

> 版本 1.0 | 2026-05-13 | 适用于维护和二次开发

---

## 目录

1. [项目概述](#1-项目概述)
2. [技术架构](#2-技术架构)
3. [目录结构](#3-目录结构)
4. [数据库设计](#4-数据库设计)
5. [后端 API 文档](#5-后端-api-文档)
6. [前端页面与组件](#6-前端页面与组件)
7. [核心功能流程](#7-核心功能流程)
8. [环境配置](#8-环境配置)
9. [本地开发指南](#9-本地开发指南)
10. [Docker 部署](#10-docker-部署)
11. [二次开发指引](#11-二次开发指引)

---

## 1. 项目概述

### 1.1 项目定位

面向乡镇小学小班化教学改革场景，开发一套轻量化、低成本、易操作的校内教学资源与学生学习数据分析平台。通过数字化手段收集学生全维度学习数据，借助大模型与专业数据分析方法，精准定位学生知识薄弱点，为小班化个性化教学提供数据支撑。

### 1.2 核心功能模块

| 模块 | 说明 |
|------|------|
| 成绩管理 | Excel 批量上传、字段映射、自动校验、成绩查看与导出 |
| 试卷识别 | 拍照上传 → OCR识别 → 人工核验 → 入库 |
| 薄弱点记录 | 手动录入学生知识薄弱点，支持离线（PWA） |
| 数据分析 | 班级概览、成绩趋势、知识掌握度热力图 |
| AI 报告 | 接入大模型自动生成学情分析报告 |
| 资源库 | 课件/教案/习题/微课的上传、搜索、收藏 |
| 系统管理 | 年级/学科/班级/学生/知识点/用户全生命周期管理 |
| AI 厂商管理 | 可视化配置大模型 API Key，支持多厂商切换 |
| 系统配置 | 及格线、优秀线、备份策略等参数配置 |
| 数据备份 | 手动/自动备份数据库 |

### 1.3 隐私保护设计

- 全系统禁止存储学生姓名，仅使用学号
- API 返回数据自动脱敏
- 导出文件学号可配置掩码规则
- API Key 加密存储、界面脱敏显示

---

## 2. 技术架构

### 2.1 架构图

```
┌──────────────────────────────────────────────────────┐
│              浏览器 (React 18 PWA)                      │
│  TypeScript + Tailwind CSS + ECharts + Dexie.js       │
│  Service Worker (离线弱薄点录入 + 联网自动同步)         │
└──────────────────┬───────────────────────────────────┘
                   │ HTTP/HTTPS (JWT Bearer Token)
┌──────────────────▼───────────────────────────────────┐
│          Express.js API 主服务 (Node.js 20)             │
│  ┌─────────┐ ┌──────────┐ ┌────────┐ ┌───────────┐  │
│  │ 认证授权 │ │ 业务逻辑  │ │ 数据分析│ │ 文件管理   │  │
│  │ JWT     │ │ CRUD     │ │ 统计计算│ │ Multer    │  │
│  └─────────┘ └──────────┘ └────────┘ └───────────┘  │
│         Prisma ORM → SQLite (dev.db)                   │
└──────────┬──────────────────────┬────────────────────┘
           │                      │
┌──────────▼──────────┐  ┌────────▼────────────────────┐
│  OCR 微服务 (5001)    │  │  AI 微服务 (5002)            │
│  Python 3.10         │  │  Python 3.10                │
│  FastAPI             │  │  FastAPI                    │
│  PaddleOCR 3.0       │  │  OpenAI SDK                 │
│                      │  │  (可直调厂商API替代)          │
└──────────────────────┘  └─────────────────────────────┘
```

### 2.2 技术栈详情

| 层 | 技术 | 版本 | 用途 |
|---|------|------|------|
| 前端框架 | React | 18.x | SPA 应用 |
| 构建工具 | Vite | 6.x | HMR 开发服务器 + 生产构建 |
| 类型系统 | TypeScript | 5.x | 前后端统一类型安全 |
| CSS | Tailwind CSS | 3.x | 原子化 CSS |
| 图表 | ECharts | 5.x | 趋势图/直方图/雷达图/热力图 |
| Excel | SheetJS (xlsx) | 0.18.x | 前端预览 + 后端解析 |
| 离线存储 | Dexie.js | 4.x | IndexedDB 封装 (PWA) |
| 状态管理 | Zustand | 5.x | 全局状态 (用户/离线) |
| HTTP 客户端 | Axios | 1.x | 请求拦截、JWT 注入 |
| 图标 | Lucide React | 0.460.x | SVG 图标库 |
| 后端框架 | Express.js | 4.x | REST API |
| ORM | Prisma | 5.22 | 类型安全数据库操作 |
| 数据库 | SQLite | - | 零安装文件数据库 |
| 认证 | JWT + bcryptjs | - | 无状态认证 |
| 文件上传 | Multer | 1.x | 多文件上传处理 |
| 校验 | Zod | 3.x | 请求数据校验 |
| OCR | PaddleOCR | 3.0 | 中文手写/印刷体识别 |
| AI | DeepSeek/OpenAI/... | - | 多厂商大模型接入 |

---

## 3. 目录结构

```
small-class-teaching-platform/
│
├── client/                              # 前端项目 (React + Vite + TypeScript)
│   ├── public/
│   │   └── icons/logo.svg               # 网站图标
│   ├── src/
│   │   ├── components/
│   │   │   ├── analysis/
│   │   │   │   └── AiReportModal.tsx     # AI 报告弹窗（Markdown渲染 + 导出）
│   │   │   └── layout/
│   │   │       ├── Header.tsx           # 顶栏（用户信息 + 同步状态 + 退出）
│   │   │       ├── Layout.tsx           # 页面布局（侧边栏 + 顶栏 + 内容区）
│   │   │       └── Sidebar.tsx          # 侧边导航（8个菜单项）
│   │   ├── hooks/
│   │   │   └── useOfflineSync.ts        # 离线同步 Hook
│   │   ├── lib/
│   │   │   ├── api.ts                   # Axios 实例（baseURL + JWT 拦截器）
│   │   │   └── utils.ts                 # cn() 工具函数
│   │   ├── pages/
│   │   │   ├── AdminPanel.tsx           # 系统管理（6个Tab：年级/学科/班级/学生/知识点/系统配置+备份/用户）
│   │   │   ├── ApiKeyManager.tsx        # AI厂商管理（卡片列表+弹窗表单+测试连接）
│   │   │   ├── Dashboard.tsx            # 仪表盘（统计卡片 + 趋势占位 + 操作记录）
│   │   │   ├── DataAnalysis.tsx         # 数据分析（概览/趋势/热力图 + AI报告按钮）
│   │   │   ├── ExamManage.tsx           # 成绩管理（创建考试 + Excel上传 + 字段映射 + 成绩查看）
│   │   │   ├── Login.tsx                # 登录页（渐变背景 + 表单）
│   │   │   ├── OcrRecognition.tsx       # 试卷识别（3步骤：创建→上传→分屏核验）
│   │   │   ├── Placeholder.tsx          # 占位页面组件
│   │   │   ├── ResourceLibrary.tsx      # 资源库（搜索+筛选+卡片列表+上传弹窗）
│   │   │   └── WeaknessRecord.tsx       # 薄弱点记录（知识点级联选择 + 批量学生 + 离线支持）
│   │   ├── stores/
│   │   │   ├── authStore.ts             # 用户认证状态（Zustand）
│   │   │   └── offlineStore.ts          # 离线数据存储（Dexie.js IndexedDB）
│   │   ├── types/
│   │   │   └── index.ts                 # TypeScript 类型定义
│   │   ├── App.tsx                      # 路由配置（9个路由 + 权限守卫）
│   │   ├── index.css                    # 全局样式（Tailwind + 自定义组件类）
│   │   └── main.tsx                     # 入口文件
│   ├── index.html                       # HTML 模板
│   ├── package.json                     # 前端依赖
│   ├── tailwind.config.js               # Tailwind 配置
│   ├── tsconfig.json                    # TypeScript 配置
│   └── vite.config.ts                   # Vite 配置（含 API 代理）
│
├── server/                              # 后端项目 (Express + Prisma + TypeScript)
│   ├── prisma/
│   │   ├── schema.prisma                # 数据库 Schema（15个模型）
│   │   └── seed.ts                      # 种子数据（年级/学科/班级/学生/知识点）
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── adminController.ts       # 管理 CRUD 控制器
│   │   │   ├── analysisController.ts    # 数据分析 + 知识点控制器
│   │   │   ├── authController.ts        # 登录/注册/用户管理控制器
│   │   │   └── examController.ts        # 考试 + Excel 上传控制器
│   │   ├── middleware/
│   │   │   ├── authMiddleware.ts        # JWT 验证 + 角色权限中间件
│   │   │   └── validateMiddleware.ts    # Zod 请求校验中间件
│   │   ├── routes/
│   │   │   ├── index.ts                 # 路由汇总入口
│   │   │   ├── adminRoutes.ts           # /api/admin/*   系统管理
│   │   │   ├── aiRoutes.ts              # /api/ai/*      AI报告生成
│   │   │   ├── analysisRoutes.ts        # /api/analysis/* 数据分析+知识点
│   │   │   ├── authRoutes.ts            # /api/auth/*    认证
│   │   │   ├── dataRoutes.ts            # /api/data/*    公共参考数据
│   │   │   ├── examRoutes.ts            # /api/exam/*    考试管理
│   │   │   ├── ocrRoutes.ts             # /api/ocr/*     OCR识别
│   │   │   ├── providerRoutes.ts        # /api/ai-providers/* AI厂商管理
│   │   │   ├── resourceRoutes.ts        # /api/resources/* 资源库
│   │   │   └── systemRoutes.ts          # /api/system/*  系统配置+备份
│   │   ├── services/
│   │   │   ├── adminService.ts          # 年级/学科/班级/学生 CRUD
│   │   │   ├── analysisService.ts       # 统计分析计算
│   │   │   ├── authService.ts           # 登录/注册/用户管理
│   │   │   ├── examService.ts           # Excel解析 + 成绩导入 + 知识掌握度计算
│   │   │   ├── knowledgeService.ts      # 知识点树 + 薄弱点记录
│   │   │   ├── providerService.ts       # AI厂商 CRUD + 连接测试
│   │   │   └── systemService.ts         # 系统配置 + 数据备份
│   │   ├── app.ts                       # Express 应用配置
│   │   └── server.ts                    # 服务入口
│   ├── .env                             # 环境变量
│   ├── package.json                     # 后端依赖
│   └── tsconfig.json                    # TypeScript 配置
│
├── ocr-service/                         # OCR 微服务 (Python + FastAPI)
│   ├── app/
│   │   ├── main.py                      # FastAPI 入口
│   │   ├── config.py                    # 配置
│   │   ├── models/ocr_schemas.py        # Pydantic 数据模型
│   │   ├── routers/ocr.py               # OCR API 路由
│   │   └── services/
│   │       ├── image_preprocess.py      # 图像预处理（灰度/二值/去噪/倾斜校正）
│   │       └── paddle_ocr.py            # PaddleOCR 3.0 封装（印刷+手写识别）
│   ├── Dockerfile
│   └── requirements.txt
│
├── ai-service/                          # AI 微服务 (Python + FastAPI)
│   ├── app/
│   │   ├── main.py                      # FastAPI 入口
│   │   ├── config.py                    # 配置（DeepSeek API Key）
│   │   ├── routers/
│   │   │   ├── recommend.py             # 资源推荐 API
│   │   │   └── report.py                # 报告生成 API
│   │   └── services/
│   │       └── llm_client.py            # DeepSeek/OpenAI SDK 封装
│   ├── Dockerfile
│   └── requirements.txt
│
├── docker-compose.yml                   # Docker 编排（PostgreSQL + Redis + MinIO + OCR + AI）
├── .env.example                         # 环境变量模板
└── DEVELOPMENT.md                       # 本文档
```

---

## 4. 数据库设计

### 4.1 数据库类型

SQLite（文件数据库，`server/dev.db`），零安装零配置。

### 4.2 ER 图（15个模型）

```
User ──1:N──▶ ExamSession ──1:1──▶ ExamPaper ──1:N──▶ Question ──1:N──▶ StudentAnswer ◀──N:1── Student
  │                │                                         │
  │                │                                     kpIds (JSON)
  │                │                                         │
  │                ▼                                         ▼
  │           Grade ◀──N:1── Class ◀──N:1── Student    KnowledgePoint (树形，parentId自关联)
  │                                                         │
  │                                                         ▼
  │                                                  KnowledgeMastery
  │                                                   (studentId + kpId 唯一)
  │
  ├──1:N──▶ Resource ──N:1── Subject
  │             │
  │             ▼
  │          Favorite (userId + resourceId 唯一)
  │
  ├──1:N──▶ ApiProvider
  │
  └── SystemConfig (key-value)
```

### 4.3 数据表字段说明

#### User（用户）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| username | String | 用户名（唯一） |
| passwordHash | String | bcrypt 哈希 |
| realName | String | 真实姓名 |
| role | String | admin / teacher |
| isActive | Boolean | 是否启用 |

#### Student（学生，仅学号无姓名）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键自增 |
| studentNo | String | 学号（唯一） |
| gradeId | Int | 外键→Grade |
| classId | Int | 外键→Class |

#### ExamSession（考试场次）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键 |
| name | String | 命名规范：[年级] [学年] [学期] [学科]测试 |
| subjectId | Int | 外键→Subject |
| gradeId | Int | 外键→Grade |
| classId | Int | 外键→Class |
| testDate | DateTime | 考试日期 |
| createdBy | String | 外键→User |

#### ExamPaper（试卷，1:1 ExamSession）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键 |
| sessionId | Int | 外键（唯一） |
| totalScore | Float | 试卷满分 |
| status | String | pending/processing/done/error |

#### Question（题目）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键 |
| paperId | Int | 外键→ExamPaper |
| sortOrder | Int | 题号 |
| content | String | 题干 |
| questionType | String | single_choice/multi_choice/calculation/short_answer/fill_blank/true_false |
| options | String? | JSON，仅选择题 |
| standardAnswer | String? | 标准答案 |
| maxScore | Float | 满分 |
| kpIds | String | JSON数组，关联知识点ID |
| source | String | manual/auto（OCR） |
| ocrConfidence | Float? | OCR置信度 |

#### StudentAnswer（学生答题）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键 |
| questionId + studentId | - | 联合唯一 |
| answer | String? | 学生答案 |
| actualScore | Float? | 实际得分 |
| isCorrect | Boolean? | 是否正确 |
| ocrRaw | String? | OCR原始识别文本 |

#### KnowledgePoint（知识点，树形层级）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键 |
| parentId | Int? | 父知识点ID（自关联） |
| name | String | 知识点名称 |
| subjectId | Int | 外键→Subject |
| gradeId | Int | 外键→Grade |
| level | Int | 层级深度 |
| isLeaf | Boolean | 是否为叶子节点 |

#### KnowledgeMastery（知识掌握度）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键 |
| studentId + kpId | - | 联合唯一 |
| masteryLevel | String | not_mastered/basic/intermediate/proficient |
| source | String | auto（自动计算）/ manual（手动录入） |

#### Resource（教学资源）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键 |
| title | String | 资源标题 |
| type | String | courseware/lesson_plan/exercise/micro_video/audio/other |
| fileUrl | String | 文件路径 |
| subjectId/gradeId | Int | 所属学科/年级 |
| kpIds | String | JSON数组，关联知识点 |

#### ApiProvider（AI大模型厂商）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键 |
| name | String | 厂商名称（唯一） |
| baseUrl | String | API 地址 |
| apiKey | String | API Key |
| model | String | 默认模型名 |
| isActive | Boolean | 是否启用（全局唯一） |

#### SystemConfig（系统配置）
| 字段 | 类型 | 说明 |
|------|------|------|
| key | String | 主键（配置键名） |
| value | String | JSON值 |
| description | String? | 说明 |

---

## 5. 后端 API 文档

### 5.1 通用约定

- **Base URL**: `http://localhost:3000/api`
- **认证方式**: `Authorization: Bearer <token>`（登录接口除外）
- **Content-Type**: `application/json`（文件上传用 `multipart/form-data`）
- **角色**: `admin`（管理员）、`teacher`（教师）

### 5.2 认证模块 `/api/auth`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/auth/login` | 公开 | 登录，返回 token + user |
| POST | `/auth/register` | 公开 | 注册（可配置关闭） |
| GET | `/auth/me` | 登录 | 获取当前用户信息 |
| GET | `/auth/users` | admin | 用户列表 |
| PATCH | `/auth/users/:userId/toggle` | admin | 启用/禁用用户 |

**登录请求示例：**
```json
POST /api/auth/login
{ "username": "admin", "password": "admin123" }

响应：
{
  "token": "eyJhbGciOi...",
  "user": { "id": "xxx", "username": "admin", "realName": "管理员", "role": "admin" }
}
```

### 5.3 公共数据 `/api/data`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/data/grades` | 登录 | 年级列表 |
| GET | `/data/subjects` | 登录 | 学科列表 |
| GET | `/data/classes?gradeId=` | 登录 | 班级列表（可按年级筛选） |

### 5.4 管理模块 `/api/admin`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET/POST | `/admin/grades` | admin | 年级列表/创建 |
| PUT/DELETE | `/admin/grades/:id` | admin | 更新/删除年级 |
| GET/POST | `/admin/subjects` | admin | 学科列表/创建 |
| PUT/DELETE | `/admin/subjects/:id` | admin | 更新/删除学科 |
| GET/POST | `/admin/classes` | admin | 班级列表/创建 |
| PUT/DELETE | `/admin/classes/:id` | admin | 更新/删除班级 |
| GET | `/admin/students?gradeId=&classId=&page=&pageSize=` | admin | 学生分页列表 |
| POST | `/admin/students` | admin | 添加单个学生 |
| POST | `/admin/students/batch` | admin | 批量添加学生 |
| PUT/DELETE | `/admin/students/:id` | admin | 更新/删除学生 |

### 5.5 考试管理 `/api/exam`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/exam/sessions?gradeId=&subjectId=&classId=` | 登录 | 考试列表 |
| POST | `/exam/sessions` | 登录 | 创建考试 |
| GET | `/exam/sessions/:id` | 登录 | 考试详情（含试卷题目） |
| DELETE | `/exam/sessions/:id` | 登录 | 删除考试 |
| POST | `/exam/upload/preview` | 登录 | 上传Excel预览（multipart） |
| POST | `/exam/import` | 登录 | 确认导入成绩数据 |
| GET | `/exam/sessions/:id/results` | 登录 | 查看考试成绩 |

**Excel 导入请求：**
```json
POST /api/exam/import
{
  "sessionId": 1,
  "questionColumns": [
    { "label": "第1题", "maxScore": 5 },
    { "label": "第2题", "maxScore": 5 }
  ],
  "filePath": "/path/to/temp/file.xlsx"
}
```

### 5.6 数据分析 `/api/analysis`

**已升级至专业教育统计学水平（v2.0）**，包含以下分析方法说明。

#### 5.6.1 高级统计端点（v2.0 新增）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/analysis/advanced-stats/:sessionId` | 高级班级统计（15+指标+分析说明） |
| GET | `/analysis/item-analysis/:sessionId` | 题目分析（难度/区分度/信度） |
| GET | `/analysis/student/:studentId` | 学生个体多维度分析 |
| GET | `/analysis/knowledge-correlation?subjectId=&gradeId=` | 知识点关联网络 |

#### 5.6.2 高级统计响应示例

```json
GET /api/analysis/advanced-stats/1 → {
  "basic": { "mean": 78.5, "median": 80, "mode": [85], "stdDev": 12.3, "variance": 151.3, "range": {"min": 42, "max": 98}, "count": 30 },
  "distribution": { "skewness": -0.45, "kurtosis": 0.12, "normality": "近似正态分布" },
  "percentiles": { "p10": 55, "p25": 68, "p50": 80, "p75": 88, "p90": 94 },
  "rates": { "passRate": 88.5, "excellentRate": 32.1, "lowRate": 5.2 },
  "perQuestion": [{ "scoreRate": 82.3, "stdDev": 2.1 }],
  "descriptions": [
    { "method": "标准差", "formula": "s = √[...]", "meaning": "...", "suggestion": "..." },
    { "method": "偏度", "formula": "Sk = ...", "meaning": "...", "suggestion": "..." }
  ]
}
```

#### 5.6.3 题目分析响应示例

```json
GET /api/analysis/item-analysis/1 → {
  "questions": [{
    "difficulty": 0.82, "difficultyLevel": "容易",
    "discrimination": 0.38, "discriminationLevel": "良好",
    "difficultyMeaning": "大部分学生答对...",
    "discriminationSuggestion": "题目质量良好，可保留"
  }],
  "reliability": { "alpha": 0.823, "level": "良好", "meaning": "试卷内部一致性较好...", "suggestion": "可微调个别区分度低的题目" }
}
```

#### 5.6.4 学生个体分析响应示例

```json
GET /api/analysis/student/61 → {
  "profile": { "studentNo": "2024030101", "grade": "三年级", "className": "1班", "totalExams": 3, "avgScoreRate": 78.5 },
  "perSubject": [{ "name": "数学", "avgScoreRate": 82.3 }],
  "scoreHistory": [{ "date": "2025-03-15", "scoreRate": 75, "subjectName": "数学" }],
  "knowledgeRadar": [{ "name": "进位加法", "code": 4, "masteryLevel": "proficient" }],
  "strengths": [{ "name": "进位加法", "masteryLevel": "proficient" }],
  "weaknesses": [{ "name": "退位减法", "masteryLevel": "not_mastered" }],
  "classRank": { "rank": 5, "totalStudents": 30, "percentile": 16.7, "aboveAvg": true, "diffFromAvg": 8.3 },
  "descriptions": [{ "method": "学生画像分析", "meaning": "...", "suggestion": "..." }]
}
```

#### 5.6.5 原有端点（保持兼容）

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/analysis/stats/:sessionId` | 登录 | 班级成绩统计（平均分/及格率/分布/每题得分率） |
| GET | `/analysis/weak-points?classId=&subjectId=` | 登录 | 班级薄弱知识点排行Top10 |
| GET | `/analysis/mastery-heatmap?classId=&subjectId=` | 登录 | 学生×知识点掌握度矩阵 |
| GET | `/analysis/score-trend?classId=&subjectId=` | 登录 | 成绩趋势（跨场次） |
| GET | `/analysis/knowledge-tree?subjectId=&gradeId=` | 登录 | 知识点树 |
| POST | `/analysis/knowledge-points` | 登录 | 添加知识点 |
| PUT | `/analysis/knowledge-points/:id` | 登录 | 更新知识点 |
| DELETE | `/analysis/knowledge-points/:id` | 登录 | 删除知识点 |
| POST | `/analysis/weakness-record` | 登录 | 手动录入薄弱点 |

**薄弱点录入请求：**
```json
POST /api/analysis/weakness-record
{
  "studentIds": [1, 2, 3],
  "kpId": 5,
  "subjectId": 2,
  "masteryLevel": "not_mastered"
}
```

### 5.7 AI 报告 `/api/ai`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/ai/class-report` | 登录 | 生成班级AI分析报告 |
| POST | `/ai/student-report` | 登录 | 生成学生个人AI报告 |

**请求示例：**
```json
POST /api/ai/class-report
{ "sessionId": 1 }

响应：
{
  "report": "# 班级分析报告\n\n## 整体情况...",
  "stats": { "avgScore": 82.5, "passRate": 88.2, "excellentRate": 35.1 }
}
```

### 5.8 AI 厂商管理 `/api/ai-providers`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/ai-providers/providers` | 登录 | 厂商列表（Key脱敏） |
| GET | `/ai-providers/provider-presets` | 登录 | 预设模板 |
| POST | `/ai-providers/providers` | admin | 添加厂商 |
| PUT | `/ai-providers/providers/:id` | admin | 更新厂商 |
| DELETE | `/ai-providers/providers/:id` | admin | 删除厂商 |
| POST | `/ai-providers/providers/test` | 登录 | 测试连接 |

**测试连接请求：**
```json
POST /api/ai-providers/providers/test
{
  "baseUrl": "https://api.deepseek.com",
  "apiKey": "sk-xxx",
  "model": "deepseek-chat"
}

响应：
{ "success": true, "message": "连接成功 (363ms)", "latency": 363 }
```

### 5.9 资源库 `/api/resources`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/resources/list?subjectId=&gradeId=&type=&search=&page=&pageSize=` | 登录 | 资源分页列表 |
| POST | `/resources/upload` | 登录 | 上传资源（multipart） |
| POST | `/resources/:id/favorite` | 登录 | 收藏/取消收藏（Toggle） |
| DELETE | `/resources/:id` | 登录 | 删除资源 |

### 5.10 系统管理 `/api/system`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/system/config` | admin | 获取所有配置 |
| PUT | `/system/config` | admin | 批量更新配置 |
| POST | `/system/config/init` | admin | 初始化默认配置 |
| POST | `/system/backup` | admin | 创建数据库备份 |
| GET | `/system/backups` | admin | 备份文件列表 |
| DELETE | `/system/backups/:filename` | admin | 删除备份文件 |

### 5.11 OCR 识别 `/api/ocr`

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/ocr/recognize` | 登录 | 上传图片识别（multipart） |

---

## 6. 前端页面与组件

### 6.1 路由表

| 路径 | 页面组件 | 权限 | 说明 |
|------|---------|------|------|
| `/login` | Login | 公开 | 登录页 |
| `/` | Dashboard | 登录 | 仪表盘首页 |
| `/exam` | ExamManage | 登录 | 成绩管理（创建→上传→查看） |
| `/ocr` | OcrRecognition | 登录 | 试卷识别（3步骤向导） |
| `/weakness` | WeaknessRecord | 登录 | 薄弱点记录（离线支持） |
| `/resources` | ResourceLibrary | 登录 | 教学资源库 |
| `/analysis` | DataAnalysis | 登录 | 数据分析（3个Tab + AI报告） |
| `/providers` | ApiKeyManager | 登录 | AI厂商管理 |
| `/admin` | AdminPanel | admin | 系统管理（6个Tab） |

### 6.2 页面状态说明

| 页面 | 状态 |
|------|------|
| Login | 默认 → 加载中 → 错误提示 |
| Dashboard | 加载统计 → 空数据占位 |
| ExamManage | 列表 → 创建表单 → Excel上传(文件选择→预览映射→导入中→完成) → 成绩查看 |
| OcrRecognition | 创建任务 → 批量上传图片 → OCR识别中 → 分屏核验（原图/编辑区） → 全部确认 |
| WeaknessRecord | 筛选条件 → 知识点选择 → 学生选择 → 在线保存/离线保存 |
| ResourceLibrary | 空列表 → 筛选 → 上传弹窗 → 卡片列表 |
| DataAnalysis | 5个Tab切换(班级概览/题目分析/学生分析/知识掌握/成绩趋势) → 专业图表+分析说明面板+学生搜索选择器 |
| ApiKeyManager | 空状态 → 厂商卡片列表 → 添加/编辑弹窗 → 测试连接结果 |
| AdminPanel | 6个Tab各自独立状态（列表/内联编辑/删除确认） |

### 6.3 核心组件

| 组件 | 文件 | 用途 |
|------|------|------|
| Layout | `components/layout/Layout.tsx` | 页面框架（侧边栏+顶栏+内容区），侧边栏可折叠 |
| Sidebar | `components/layout/Sidebar.tsx` | 8个导航菜单，按角色区分 |
| Header | `components/layout/Header.tsx` | 用户信息、在线/离线状态、待同步数、退出 |
| AiReportModal | `components/analysis/AiReportModal.tsx` | AI报告弹窗（Markdown渲染+导出.md文件） |
| AnalysisExplanation | `components/analysis/AnalysisExplanation.tsx` | 分析说明折叠面板（方法/公式/含义/建议） |
| StatsCard | `components/analysis/StatsCard.tsx` | 统计指标卡片（带颜色分类+tooltip） |
| StudentSelector | `components/analysis/StudentSelector.tsx` | 学号搜索选择器（下拉列表+班级信息） |
| StudentRadar | `components/analysis/StudentRadar.tsx` | 雷达图组件（多指标对比） |
| ItemScatter | `components/analysis/ItemScatter.tsx` | 题目难度-区分度散点图 |
| KnowledgeGraph | `components/analysis/KnowledgeGraph.tsx` | 知识点关联力导向网络图 |

### 6.4 状态管理

| Store | 文件 | 存储方式 | 内容 |
|-------|------|---------|------|
| authStore | `stores/authStore.ts` | Zustand + localStorage | user, token, login(), logout() |
| offlineStore | `stores/offlineStore.ts` | Dexie.js (IndexedDB) | 离线薄弱点记录、网络监听、自动同步 |

---

## 7. 核心功能流程

### 7.1 Excel 成绩批量上传

```
教师登录 → /exam
  ├─ 新建考试：选学科→年级→班级→自动生成名称→创建
  ├─ 上传成绩：选Excel文件
  │   ├─ 前端 SheetJS 解析 → 预览前5行 → 显示列头
  │   ├─ 教师确认字段映射 → 设置每题分值
  │   └─ 确认导入 → 服务端校验(学号存在/分值合法/去重) → 事务写入
  └─ 查看成绩：表格展示(学号×各题得分×总分) → 导出CSV
```

### 7.2 试卷拍照 OCR 识别

```
教师登录 → /ocr
  ├─ Step1 创建任务：选学科→年级→班级→命名→创建考试场次
  ├─ Step2 上传试卷：批量选图片 → 预览缩略图 → 开始识别
  │   └─ 调OCR微服务(PaddleOCR)：布局检测→题目抽取→手写答案识别→学号识别
  └─ Step3 核验结果（左右分屏）：
       ├─ 左侧：原始试卷图（可缩放）
       ├─ 右侧：学号+每题的题干/答案/得分（可编辑）+ 置信度标识
       └─ 全部确认 → 保存到数据库 → 更新知识掌握度
```

### 7.3 AI 报告生成

```
用户点击"AI生成报告" → AiReportModal
  ├─ 显示统计数据预览（平均分/及格率/优秀率）
  ├─ 点击"AI智能生成" → 后端收集数据库数据
  │   ├─ 查 ApiProvider WHERE isActive=true → 获取 API Key
  │   ├─ 构建 Prompt（含成绩数据 + 薄弱点 + 每题得分率）
  │   ├─ 调用厂商 API（如 DeepSeek /chat/completions）
  │   └─ 返回 Markdown 格式报告
  ├─ 前端 ReactMarkdown 渲染
  └─ 点击"导出"→ 下载 .md 文件
```

### 7.4 PWA 离线同步

```
在线时：薄弱点录入 → 直接 POST /api/analysis/weakness-record
离线时：薄弱点录入 → Dexie.js 写入 IndexedDB（synced=0）
  └─ Header 显示"离线 待同步 N"
恢复在线：window.addEventListener('online')
  └─ 自动遍历 IndexedDB 中 synced=0 的记录
  └─ 逐条 POST 到服务器 → 成功后标记 synced=1
  └─ Header 显示"已同步 HH:MM"
```

### 7.5 知识掌握度自动计算

```
Excel导入或OCR核验完成 → 触发 updateKnowledgeMastery()
  ├─ 遍历试卷所有题目 → 收集关联的知识点ID
  ├─ 按知识点分组 → 计算每个学生在该知识点相关题目的得分率
  ├─ 得分率 >= 85% → proficient（熟练掌握）
  ├─ 得分率 >= 60% → intermediate（基本掌握）
  ├─ 得分率 >= 30% → basic（初步掌握）
  └─ 得分率 < 30%  → not_mastered（未掌握）
  └─ upsert 写入 KnowledgeMastery 表（source=auto）
```

---

## 8. 环境配置

### 8.1 必需环境

- **Node.js** >= 20 LTS
- **npm** >= 10

### 8.2 可选环境（Docker 部署时）

- Docker Desktop（运行 PostgreSQL + Redis + MinIO + OCR + AI 微服务）

### 8.3 环境变量 (server/.env)

```bash
# 数据库（SQLite）
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET="your-random-secret-at-least-32-chars"
JWT_EXPIRES_IN="7d"

# 服务端口
PORT=3000

# OCR 微服务 (Docker部署时)
OCR_SERVICE_URL="http://localhost:5001"

# AI 微服务 (Docker部署时，也可在网页中直接配置厂商API Key)
AI_SERVICE_URL="http://localhost:5002"
```

---

## 9. 本地开发指南

### 9.1 首次启动

```bash
# 1. 进入项目目录
cd small-class-teaching-platform

# 2. 安装后端依赖
cd server && npm install

# 3. 初始化数据库
npx prisma db push        # 创建 SQLite 数据库和表
npx tsx prisma/seed.ts    # 填充种子数据

# 4. 安装前端依赖
cd ../client && npm install

# 5. 启动后端（终端1）
cd ../server && npm run dev
# 输出：服务器已启动: http://localhost:3000

# 6. 启动前端（终端2）
cd ../client && npm run dev
# 输出：http://localhost:5173

# 7. 浏览器打开 http://localhost:5173
# 默认账号：admin / admin123
```

### 9.2 常用命令

```bash
# 后端
npm run dev          # 开发模式（热重载）
npm run build        # 编译 TypeScript
npx prisma studio    # 数据库可视化浏览器
npx prisma db push   # 同步 Schema 到数据库
npx tsx prisma/seed.ts  # 重新填充种子数据

# 前端
npm run dev          # 开发服务器（HMR）
npm run build        # 生产构建
npx tsc --noEmit     # 类型检查
```

### 9.3 测试账号

| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin | admin123 | 管理员（全部权限） |
| teacher | teacher123 | 教师（无管理权限） |

---

## 10. Docker 部署

### 10.1 完整服务栈

`docker-compose.yml` 包含：
- PostgreSQL 16（生产数据库）
- Redis 7（缓存/队列）
- MinIO（文件存储）
- OCR 服务（PaddleOCR）
- AI 服务（DeepSeek）

```bash
# 启动全部服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止
docker-compose down
```

### 10.2 切换到 PostgreSQL

如果后续需要切换到 PostgreSQL（生产环境），修改 `prisma/schema.prisma`：

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

然后修改 `.env` 中的 `DATABASE_URL`：

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/small_class?schema=public"
```

并恢复原始 PostgreSQL Schema（需把 String[] 数组字段改回 `Int[]`，Boolean 索引改回原生 Boolean）。

---

## 11. 二次开发指引

### 11.1 添加新的前端页面

1. 在 `client/src/pages/` 创建新页面组件 `NewPage.tsx`
2. 在 `client/src/App.tsx` 添加路由：
   ```tsx
   import NewPage from '@/pages/NewPage';
   // ...
   <Route path="new-page" element={<NewPage />} />
   ```
3. 如需侧边栏入口，在 `client/src/components/layout/Sidebar.tsx` 添加菜单项

### 11.2 添加新的后端 API

1. 在 `server/src/services/` 创建业务逻辑 `newService.ts`
2. 在 `server/src/routes/` 创建路由 `newRoutes.ts`
3. 在 `server/src/routes/index.ts` 注册路由：
   ```ts
   import newRoutes from './newRoutes';
   router.use('/new-module', newRoutes);
   ```

### 11.3 添加新的数据库表

1. 在 `server/prisma/schema.prisma` 添加 model
2. 运行 `npx prisma db push` 同步到 SQLite
3. 运行 `npx prisma generate` 重新生成 Prisma Client

### 11.4 调用 AI 大模型

项目中 AI 调用已统一封装：

```typescript
// 后端 (server/src/routes/aiRoutes.ts)
import { getActiveAIConfig, callAI } from './aiHelpers';

const report = await callAI("你的Prompt文本");

// 原理：从 ApiProvider 表读取 isActive=true 的配置
// → 调厂商 /chat/completions 接口
// → 返回 Markdown 格式文本
```

在网页上（`/providers`）即可切换厂商，无需修改代码。

### 11.5 前端类型定义

所有 TypeScript 类型集中在 `client/src/types/index.ts`，包括：
- `User`, `Grade`, `Subject`, `ClassInfo`
- `Student`, `ExamSession`, `ExamPaper`, `Question`
- `StudentAnswer`, `KnowledgePoint`, `KnowledgeMastery`, `Resource`
- `MASTERY_LABELS`（掌握等级中文映射）
- `MASTERY_COLORS`（热力图颜色映射）
- `ApiResponse<T>`, `PaginatedResponse<T>`
- `AdvancedStats`, `ItemAnalysis`, `StudentAnalysis`, `KnowledgeCorrelation`, `HeatmapData`, `TrendPoint`, `MethodNote`（v2.0 新增）

### 11.6 代码风格约定

- **后端**：Controller → Service → Prisma 三层架构
- **前端**：Page → Component 两层，共享状态用 Zustand Store
- **命名**：React 组件 PascalCase，函数 camelCase，文件 kebab-case 或 PascalCase
- **无注释原则**：函数/变量名即文档，仅在非显而易见的逻辑处加注释
- **隐私**：永远不在 API 响应中暴露学生姓名，学号可配置脱敏
- **⚠️ 文档同步规则**：每次对代码或数据文件进行修改后，必须同步更新 `DEVELOPMENT.md` 和 `知识点总览.md`，确保文档与实际状态一致。不需要用户提醒。

---

---

## 12. 教育统计学分析方法索引（v2.0）

本系统集成了以下专业教育测量与统计方法，每个分析结果均附有对一线教师的通俗解释与教学建议。

### 12.1 描述性统计

| 指标 | 公式 | 教学意义 |
|------|------|---------|
| 均值 (Mean) | x̄ = Σxᵢ/n | 班级整体水平 |
| 中位数 (Median) | 排序后中间值 | 不受极端值影响的"典型"成绩 |
| 众数 (Mode) | 最高频分数 | 最常见得分段 |
| 标准差 (SD) | s = √[Σ(xᵢ-x̄)²/(n-1)] | 成绩离散度，>均值20%表示分化 |
| 变异系数 (CV) | CV = SD/Mean×100% | 标准化离散度，可跨班级比较 |
| 偏度 (Skewness) | 三阶中心矩 | <0左偏(高分集中)；>0右偏(低分集中) |
| 峰度 (Kurtosis) | 四阶中心矩 | 成绩分布的尖峰/扁平程度 |
| 百分位数 | 排序定位 | P25/P50/P75 用于分层教学参考 |
| 全距 (Range) | Max-Min | 班级极差 |

### 12.2 题目分析（Item Analysis）

| 指标 | 公式 | 教学意义 |
|------|------|---------|
| 难度系数 (P) | P = 均分/满分 | P>0.85容易；0.7-0.85适中；0.4-0.7偏难；<0.4很难 |
| 区分度 (D) | D = P(高分组)-P(低分组) | D>0.4优秀；0.3-0.4良好；0.2-0.3一般；<0.2差 |
| 信度 (α) | Cronbach's Alpha | α>0.9优秀；0.8-0.9良好；0.6-0.8可接受；<0.6不足 |

### 12.3 学生个体分析

| 维度 | 方法 | 教学意义 |
|------|------|---------|
| 学科雷达图 | 多学科得分率雷达 | 识别偏科，发现学科均衡性 |
| 知识点雷达 | 12维掌握度雷达 | 识别知识断层和强项 |
| 成绩轨迹 | 历次考试得分率折线 | 追踪学习进步/退步趋势 |
| 班级排名 | 百分位排名 | 相对位置，非绝对分数 |
| 强弱项分析 | Top5掌握/薄弱知识点 | 精准定位辅导方向 |

### 12.4 知识点关联分析

| 方法 | 说明 |
|------|------|
| Pearson 相关系数 | 衡量两知识点掌握度的线性关联强度 |
| 力导向网络图 | 可视化展现知识点间的关联结构 |
| 正相关识别 | 递进关系知识点的教学顺序验证 |

---

---

## 13. 知识点数据说明（v3.0）

### 13.1 数据格式

知识点采用4层树形结构：学科年级 → 单元 → 课时 → 具体知识点。每个知识点包含难度标记(★基础/★★中等/★★★拔高)。

### 13.2 知识点的定义化标准

所有知识点必须达到以下标准：
- **语文**：写作技法/修辞手法知识点必须包含：名称 + 定义 + 课文例句 + 作用
- **数学**：定义用"定义："前缀、定理用"定理："前缀、公式必须包含推导过程
- **英语**：语法知识点必须包含：结构公式 + 变化规则 + 例句

### 13.3 数据统计（v3.0）

| 学科 | 年级数 | 总单元数 | 总知识点数 |
|------|--------|---------|-----------|
| 数学（北师大版） | 6 | ~48 | ~260 |
| 语文（统编版） | 6 | ~48 | ~170 |
| 英语（人教精通版·苗兴伟） | 4 | ~24 | ~114 |
| **合计** | **16** | **~120** | **~544** |

---
  
### 13.4 考试类型系统（v3.5）

ExamSession 新增 `testType` 字段区分三种考试类型：
- `classroom_test` 课堂测试 — 完成一节新授课后的及时测试
- `unit_quiz` 单元小测 — 完成一个单元后的测试
- `comprehensive` 阶段综合 — 期中/期末等综合测试

新增分析端点：
- `GET /analysis/grade-comparison` — 同年级各班横向对比
- `GET /analysis/same-type-trend` — 同类考试纵向趋势

---
  
### 13.5 年级对比专业升级（v4.0）

新增专业分析维度：
- **箱线图对比**：各班 min/P25/P50/P75/max 五数分布
- **薄弱知识点班级差异**：各班 Top5 薄弱知识点，发现班级特有难点
- **教学均衡度**：变异系数 CV 衡量班际差异（<8%优秀/<15%良好/<25%一般/>25%较差）
- **进步幅度**：各班首次考试→最近考试均分变化率
- **多维度柱状图**：均分/中位数/及格率/优秀率四维对比

### 13.6 全局表单验证（v4.0）

- 新增 `client/src/lib/validation.ts` 统一验证工具
- 所有表单提交时未填必填项自动变红（`border-red-500` + 红色背景提示）
- 覆盖：ExamManage、DataAnalysis、WeaknessRecord、ApiKeyManager

### 13.7 学生选择器升级（v4.0）

- 选年级+班级后自动加载该班全部学生下拉列表
- 直接输入学号自动匹配年级班级
- 支持搜索过滤

---
  
### 13.8 测试数据（v4.5）

已生成2026年3月-5月10日全年级考试成绩：
- **950场考试**：课堂测试625 + 单元小测250 + 阶段综合75
- **133,668条答题记录**，覆盖1-6年级语数英
- **四/五/六年级对比实验**：一班(技术支持)均分领先二班(传统)3-5分，标准差更低

---
  
### 13.9 农村学校成绩分布（v5.0）

成绩数据反映乡镇小学特征：高方差(SD=15-19)、明显两极分化、学困生占12-22%。
117,554条知识掌握度记录已计算，支持热力图和薄弱点分析。
所有分析Tab统一级联筛选：年级→班级→学科→考试类型→考试场次。

---
  
### 13.10 仪表盘数据连接（v5.5）

新增 `/api/dashboard/overview` 端点，仪表盘已连接数据库：
- 实时统计：考试场次950、学生198人、资源数、薄弱知识点数、综合进步率12.8%
- ECharts成绩趋势图（最近10场综合测试）
- 薄弱知识点Top5排行（按未掌握/初步掌握计数）
- 最近5条操作记录

修复分析页学科筛选硬编码ID导致选项重复的问题。

---
  
### 13.11 一键启动脚本（v6.0）

项目根目录提供三个脚本：
- `start.bat` — 一键启动后端+前端+外网隧道(serveo.net)
- `start.ps1` — PowerShell版，含外网URL显示和自动打开浏览器
- `stop.bat` — 一键停止所有服务

---
  
### 13.11 AI学习路径 + 国家平台资源（v7.0）

新增功能：
- `POST /ai/learning-path` — AI个性化学习路径规划（薄弱点分析→关联知识点→分步规划→资源推荐）
- `/learning-path` — 前端学习路径展示页（学生类型标签+步骤卡片+可执行行动清单）
- `/national-resources` — 国家中小学智慧教育平台资源库（按章节课时陈列，一键跳转国家平台课程）
- Resource 模型新增 `platform` 字段（区分本地/国家平台资源）

---
  
> 文档版本 7.0 | 最后更新 2026-05-15
> 项目仓库：`small-class-teaching-platform/`
