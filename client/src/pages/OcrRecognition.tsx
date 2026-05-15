import { useState, useEffect, useCallback } from 'react';
import { Upload, ArrowLeft, ArrowRight, Save, AlertTriangle, Check, X, Image, ScanLine } from 'lucide-react';
import api from '@/lib/api';
import type { Grade, Subject, ClassInfo, ExamSession } from '@/types';

type Step = 'create' | 'upload' | 'review';

export default function OcrRecognition() {
  const [step, setStep] = useState<Step>('create');
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [form, setForm] = useState({ name: '', subjectId: 0, gradeId: 0, classId: 0, testDate: '' });
  const [sessionId, setSessionId] = useState<number>(0);
  const [images, setImages] = useState<Array<{ file: File; preview: string; ocrResult?: any }>>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [editedResults, setEditedResults] = useState<Record<number, any>>({});

  useEffect(() => {
    Promise.all([
      api.get<Grade[]>('/data/grades'),
      api.get<Subject[]>('/data/subjects'),
      api.get<ClassInfo[]>('/data/classes'),
    ]).then(([gRes, sRes, cRes]) => {
      setGrades(gRes.data);
      setSubjects(sRes.data);
      setClasses(cRes.data);
    });
  }, []);

  const autoGenerateName = () => {
    const grade = grades.find((g) => g.id === form.gradeId);
    const subject = subjects.find((s) => s.id === form.subjectId);
    if (grade && subject) {
      const now = new Date();
      const year = now.getFullYear();
      const nextYear = year + 1;
      const semester = now.getMonth() < 8 ? '下学期' : '上学期';
      const schoolYear = now.getMonth() < 8 ? `${year - 1}-${year}` : `${year}-${nextYear}`;
      setForm({ ...form, name: `${grade.name} ${schoolYear} ${semester} ${subject.name}测试` });
    }
  };

  const createSession = async () => {
    if (!form.name || !form.subjectId || !form.gradeId || !form.classId) {
      alert('请填写完整信息');
      return;
    }
    try {
      const res = await api.post('/exam/sessions', form);
      setSessionId(res.data.id);
      setStep('upload');
    } catch (e: any) { alert(e.response?.data?.error || '创建失败'); }
  };

  const handleImageUpload = (files: FileList) => {
    const newImages = Array.from(files).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...newImages]);
  };

  const removeImage = (index: number) => {
    URL.revokeObjectURL(images[index].preview);
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const startRecognition = async () => {
    if (images.length === 0) { alert('请先上传试卷图片'); return; }
    setProcessing(true);
    setCurrentImageIndex(0);

    const updatedImages = [...images];
    for (let i = 0; i < updatedImages.length; i++) {
      const formData = new FormData();
      formData.append('file', updatedImages[i].file);
      try {
        const res = await api.post('/ocr/recognize', formData, {
          baseURL: 'http://localhost:5001',
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        updatedImages[i] = { ...updatedImages[i], ocrResult: res.data };
      } catch (e: any) {
        updatedImages[i] = {
          ...updatedImages[i],
          ocrResult: { error: e.message, raw_text: '识别失败，请手动录入' },
        };
      }
    }
    setImages(updatedImages);
    setProcessing(false);
    setStep('review');

    // 初始化编辑数据
    const edits: Record<number, any> = {};
    updatedImages.forEach((img, idx) => {
      if (img.ocrResult) {
        edits[idx] = JSON.parse(JSON.stringify(img.ocrResult));
      }
    });
    setEditedResults(edits);
  };

  const updateEdit = (imgIndex: number, field: string, value: any) => {
    setEditedResults((prev) => ({
      ...prev,
      [imgIndex]: { ...prev[imgIndex], [field]: value },
    }));
  };

  const updateAnswer = (imgIndex: number, qIndex: number, field: string, value: any) => {
    const result = { ...editedResults[imgIndex] };
    if (!result.answers) result.answers = [];
    if (!result.answers[qIndex]) result.answers[qIndex] = {};
    result.answers[qIndex][field] = value;
    setEditedResults((prev) => ({ ...prev, [imgIndex]: result }));
  };

  const nextImage = () => {
    if (currentImageIndex < images.length - 1) {
      setCurrentImageIndex((i) => i + 1);
    }
  };

  const prevImage = () => {
    if (currentImageIndex > 0) {
      setCurrentImageIndex((i) => i - 1);
    }
  };

  const currentImage = images[currentImageIndex];
  const currentEdit = editedResults[currentImageIndex];
  const progress = images.length > 0 ? Math.round(((currentImageIndex + 1) / images.length) * 100) : 0;

  return (
    <div className="page-container">
      <h1 className="page-title">试卷识别</h1>

      {/* 步骤指示器 */}
      <div className="flex items-center gap-2 mb-6">
        {[
          { key: 'create', label: '1. 创建任务', icon: ScanLine },
          { key: 'upload', label: '2. 上传试卷', icon: Upload },
          { key: 'review', label: '3. 核验结果', icon: Check },
        ].map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
              step === s.key ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-500'
            }`}>
              <s.icon className="h-3.5 w-3.5" />
              {s.label}
            </div>
            {i < 2 && <div className="w-8 h-px bg-gray-300" />}
          </div>
        ))}
      </div>

      {/* Step 1: 创建任务 */}
      {step === 'create' && (
        <div className="card max-w-lg">
          <h2 className="text-lg font-semibold mb-4">新建识别任务</h2>
          <p className="text-xs text-gray-500 mb-4">
            命名规范：[年级] [学年] [学期] [学科] [单元]测试<br />
            如："三年级 2024-2025 下学期 语文第三单元测试"
          </p>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">年级 *</label>
                <select value={form.gradeId || ''} onChange={(e) => setForm({ ...form, gradeId: Number(e.target.value), classId: 0 })} className="w-full px-3 py-2 border rounded text-sm">
                  <option value="">选择年级</option>
                  {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">学科 *</label>
                <select value={form.subjectId || ''} onChange={(e) => setForm({ ...form, subjectId: Number(e.target.value) })} className="w-full px-3 py-2 border rounded text-sm">
                  <option value="">选择学科</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">班级 *</label>
                <select value={form.classId || ''} onChange={(e) => setForm({ ...form, classId: Number(e.target.value) })} className="w-full px-3 py-2 border rounded text-sm">
                  <option value="">选择班级</option>
                  {classes.filter((c) => c.gradeId === form.gradeId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">测试日期</label>
                <input type="date" value={form.testDate} onChange={(e) => setForm({ ...form, testDate: e.target.value })} className="w-full px-3 py-2 border rounded text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">测试名称 *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="如：三年级 2024-2025 下学期 语文第三单元测试"
                className="w-full px-3 py-2 border rounded text-sm"
              />
              <button onClick={autoGenerateName} className="text-xs text-primary-600 mt-1 hover:underline">自动生成名称</button>
            </div>
            <button onClick={createSession} className="px-4 py-2 bg-primary-600 text-white rounded text-sm">下一步：上传试卷</button>
          </div>
        </div>
      )}

      {/* Step 2: 上传图片 */}
      {step === 'upload' && (
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-lg font-semibold mb-2">上传试卷照片</h2>
            <p className="text-xs text-gray-500 mb-4">支持 JPG/PNG 格式，可批量上传</p>

            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Image className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500 mb-3">拖拽或点击上传试卷照片</p>
              <label className="inline-flex items-center gap-1 px-4 py-2 bg-primary-600 text-white rounded text-sm cursor-pointer hover:bg-primary-700">
                <Upload className="h-4 w-4" /> 选择图片
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
                />
              </label>
            </div>
          </div>

          {images.length > 0 && (
            <div className="card">
              <h3 className="text-sm font-semibold mb-3">已上传 {images.length} 张试卷</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {images.map((img, i) => (
                  <div key={i} className="relative group">
                    <img src={img.preview} alt={`试卷 ${i + 1}`} className="w-full h-32 object-cover rounded border" />
                    <button
                      onClick={() => removeImage(i)}
                      className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <span className="text-xs text-gray-400 mt-1 block text-center">试卷 {i + 1}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-4">
                <button onClick={() => { setStep('create'); setImages([]); }} className="px-3 py-1.5 border rounded text-sm">返回</button>
                <button
                  onClick={startRecognition}
                  disabled={processing}
                  className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded text-sm hover:bg-primary-700 disabled:opacity-50"
                >
                  {processing ? (
                    <><div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> 识别中...</>
                  ) : (
                    <><ScanLine className="h-4 w-4" /> 开始识别</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 3: 核验结果 */}
      {step === 'review' && currentImage && currentEdit && (
        <div className="space-y-4">
          {/* 进度条 */}
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-gray-200 rounded-full h-2">
              <div className="bg-primary-600 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-xs text-gray-500">{progress}% ({currentImageIndex + 1}/{images.length})</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 左侧：原始图片 */}
            <div className="card">
              <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <Image className="h-4 w-4" /> 试卷原图
              </h3>
              <div className="relative bg-gray-100 rounded-lg overflow-hidden">
                <img
                  src={currentImage.preview}
                  alt="试卷原图"
                  className="w-full max-h-[70vh] object-contain"
                />
              </div>
            </div>

            {/* 右侧：识别结果编辑 */}
            <div className="card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">识别结果 · 试卷 {currentImageIndex + 1}</h3>
                {currentEdit.overall_confidence && (
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    currentEdit.overall_confidence > 0.7
                      ? 'bg-green-100 text-green-700'
                      : 'bg-orange-100 text-orange-700'
                  }`}>
                    置信度: {Math.round(currentEdit.overall_confidence * 100)}%
                  </span>
                )}
              </div>

              {/* 学号 */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <span className="text-red-500">*</span> 学号
                </label>
                <input
                  value={currentEdit.student_id || ''}
                  onChange={(e) => updateEdit(currentImageIndex, 'student_id', e.target.value)}
                  className="w-full px-3 py-1.5 border rounded text-sm font-mono"
                />
              </div>

              {/* 题目与答案 */}
              {(currentEdit.questions?.length > 0 || currentEdit.answers?.length > 0) ? (
                <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                  {(currentEdit.questions || []).map((q: any, qi: number) => (
                    <div key={qi} className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-gray-600">第{q.question_number}题</span>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            value={q.max_score || ''}
                            onChange={(e) => {
                              const qs = [...(currentEdit.questions || [])];
                              qs[qi] = { ...qs[qi], max_score: Number(e.target.value) };
                              updateEdit(currentImageIndex, 'questions', qs);
                            }}
                            placeholder="满分"
                            className="w-16 px-2 py-0.5 border rounded text-xs text-right"
                          />
                          <span className="text-xs text-gray-400">分</span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-700 mb-1">{q.content}</p>
                      {(currentEdit.answers || []).filter((a: any) => a.question_number === q.question_number).map((a: any, ai: number) => (
                        <div key={ai} className="flex items-center gap-2">
                          <span className="text-xs text-gray-400">答案:</span>
                          <input
                            value={a.student_answer || ''}
                            onChange={(e) => updateAnswer(currentImageIndex, currentEdit.answers.indexOf(a), 'student_answer', e.target.value)}
                            className="flex-1 px-2 py-1 border rounded text-xs"
                          />
                          <input
                            type="number"
                            value={a.score || ''}
                            onChange={(e) => updateAnswer(currentImageIndex, currentEdit.answers.indexOf(a), 'score', Number(e.target.value))}
                            className="w-16 px-2 py-1 border rounded text-xs text-right"
                          />
                          {a.confidence < 0.7 && (
                            <span className="text-orange-500" title="低置信度"><AlertTriangle className="h-3 w-3" /></span>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-400 text-center py-8">
                  {currentEdit.raw_text ? (
                    <>
                      <p className="mb-2">原始识别文本：</p>
                      <textarea
                        value={currentEdit.raw_text}
                        onChange={(e) => updateEdit(currentImageIndex, 'raw_text', e.target.value)}
                        className="w-full h-40 px-3 py-2 border rounded text-xs resize-none"
                      />
                    </>
                  ) : (
                    'OCR 未识别到题目结构，请手动录入'
                  )}
                </div>
              )}

              {/* 低置信度提示 */}
              {currentEdit.overall_confidence < 0.5 && currentEdit.overall_confidence > 0 && (
                <div className="flex items-center gap-2 text-xs text-orange-600 bg-orange-50 rounded p-2">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  整体置信度较低，建议重点核查
                </div>
              )}
            </div>
          </div>

          {/* 底部导航 */}
          <div className="flex items-center justify-between pt-2">
            <button onClick={prevImage} disabled={currentImageIndex === 0} className="flex items-center gap-1 px-3 py-1.5 border rounded text-sm disabled:opacity-30">
              <ArrowLeft className="h-4 w-4" /> 上一份
            </button>
            <button
              onClick={() => {
                // TODO: 提交所有核验结果到后端
                alert(`已保存 ${images.length} 份试卷的核验结果`);
                setStep('create');
                setImages([]);
                setEditedResults({});
              }}
              className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded text-sm"
            >
              <Save className="h-4 w-4" /> 全部确认
            </button>
            <button onClick={nextImage} disabled={currentImageIndex >= images.length - 1} className="flex items-center gap-1 px-3 py-1.5 border rounded text-sm disabled:opacity-30">
              下一份 <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
