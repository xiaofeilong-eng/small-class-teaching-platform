import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();
const execAsync = promisify(exec);

// ==================== 系统配置 ====================
const DEFAULT_CONFIGS: Record<string, any> = {
  pass_line: { value: 60, description: '及格线百分比（60表示60%为及格）' },
  excellent_line: { value: 90, description: '优秀线百分比（90表示90%为优秀）' },
  low_score_line: { value: 30, description: '低分线百分比' },
  session_name_template: {
    value: '{grade} {schoolYear} {semester} {subject}测试',
    description: '考试场次命名模板',
  },
  max_upload_file_size: { value: 10, description: '上传文件大小限制（MB）' },
  data_export_mask_student: { value: true, description: '导出数据时脱敏学号' },
  allow_teacher_register: { value: false, description: '允许教师自行注册' },
  auto_backup_enabled: { value: false, description: '启用每日自动备份' },
  auto_backup_time: { value: '02:00', description: '自动备份时间（HH:MM）' },
  system_notice: { value: '', description: '系统公告' },
};

export async function initDefaultConfigs() {
  for (const [key, info] of Object.entries(DEFAULT_CONFIGS)) {
    const existing = await prisma.systemConfig.findUnique({ where: { key } });
    if (!existing) {
      await prisma.systemConfig.create({
        data: { key, value: info.value, description: info.description },
      });
    }
  }
}

export async function getConfig(key?: string) {
  if (key) {
    const config = await prisma.systemConfig.findUnique({ where: { key } });
    return config || null;
  }
  return prisma.systemConfig.findMany();
}

export async function updateConfig(key: string, value: any) {
  return prisma.systemConfig.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function updateConfigs(configs: Record<string, any>) {
  const results = [];
  for (const [key, value] of Object.entries(configs)) {
    const result = await updateConfig(key, value);
    results.push(result);
  }
  return results;
}

// ==================== 数据备份 ====================
const BACKUP_DIR = path.join(__dirname, '../../backups');

export async function createBackup(type: 'full' | 'data' = 'full'): Promise<{ filename: string; size: number }> {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  const dbUrl = process.env.DATABASE_URL || '';
  const urlMatch = dbUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/([^?]+)/);

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup_${type}_${timestamp}.sql`;
  const filepath = path.join(BACKUP_DIR, filename);

  if (urlMatch) {
    const [, user, pass, host, port, db] = urlMatch;
    const env = { ...process.env, PGPASSWORD: pass };
    await execAsync(
      `pg_dump -h ${host} -p ${port} -U ${user} -d ${db} -f "${filepath}"`,
      { env },
    );
  } else {
    // 降级：导出 JSON
    const data: any = {};
    const tables = ['grades', 'subjects', 'classes', 'students', 'examSessions',
      'examPapers', 'questions', 'studentAnswers', 'knowledgePoints',
      'knowledgeMastery', 'resources', 'systemConfig'];

    for (const table of tables) {
      const records = await (prisma as any)[table].findMany();
      data[table] = records;
    }

    fs.writeFileSync(
      filepath.replace('.sql', '.json'),
      JSON.stringify(data, null, 2),
    );
  }

  const stats = fs.statSync(filepath);
  return { filename, size: stats.size };
}

export async function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return [];

  const files = fs.readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.sql') || f.endsWith('.json'))
    .map((f) => {
      const stat = fs.statSync(path.join(BACKUP_DIR, f));
      return {
        filename: f,
        size: stat.size,
        createdAt: stat.birthtime.toISOString(),
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return files;
}

export async function deleteBackup(filename: string) {
  const filepath = path.join(BACKUP_DIR, filename);
  if (!fs.existsSync(filepath)) throw new Error('备份文件不存在');
  fs.unlinkSync(filepath);
  return { success: true };
}
