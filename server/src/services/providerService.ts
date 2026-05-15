import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 预设的知名厂商模板
export const PRESET_PROVIDERS = [
  { name: 'DeepSeek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat' },
  { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o' },
  { name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
  { name: '智谱AI', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4' },
  { name: 'Moonshot', baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
  { name: '文心一言', baseUrl: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat', model: 'ernie-4.0-8k' },
  { name: '自定义', baseUrl: '', model: '' },
];

export async function getProviders() {
  return prisma.apiProvider.findMany({ orderBy: { createdAt: 'desc' } });
}

export async function getActiveProvider() {
  return prisma.apiProvider.findFirst({ where: { isActive: true } });
}

export async function createProvider(data: {
  name: string; baseUrl: string; apiKey: string; model: string; isActive?: boolean;
}) {
  // 如果设置为启用，先禁用其他
  if (data.isActive) {
    await prisma.apiProvider.updateMany({ where: { isActive: true }, data: { isActive: false } });
  }
  return prisma.apiProvider.create({ data });
}

export async function updateProvider(id: number, data: {
  name?: string; baseUrl?: string; apiKey?: string; model?: string; isActive?: boolean;
}) {
  if (data.isActive) {
    await prisma.apiProvider.updateMany({ where: { isActive: true, id: { not: id } }, data: { isActive: false } });
  }
  return prisma.apiProvider.update({ where: { id }, data });
}

export async function deleteProvider(id: number) {
  return prisma.apiProvider.delete({ where: { id } });
}

export async function testProviderConnection(data: {
  baseUrl: string; apiKey: string; model: string;
}): Promise<{ success: boolean; message: string; latency?: number }> {
  const start = Date.now();
  try {
    const response = await fetch(`${data.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${data.apiKey}`,
      },
      body: JSON.stringify({
        model: data.model,
        messages: [{ role: 'user', content: '你好，请回复"连接成功"' }],
        max_tokens: 20,
      }),
      signal: AbortSignal.timeout(15000),
    });

    const latency = Date.now() - start;
    if (response.ok) {
      return { success: true, message: `连接成功 (${latency}ms)`, latency };
    }
    const err = await response.text().catch(() => '');
    return { success: false, message: `API 返回错误: ${response.status} ${err.substring(0, 100)}`, latency };
  } catch (e: any) {
    const latency = Date.now() - start;
    return { success: false, message: `连接失败: ${e.message}`, latency };
  }
}
