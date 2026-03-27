const KEY_STORAGE = 'widget_deepseek_key';

export const getAiKey = () => localStorage.getItem(KEY_STORAGE) || '';
export const setAiKey = (key: string) => localStorage.setItem(KEY_STORAGE, key);

export interface AiResult {
  priority: 'high' | 'medium' | 'low' | 'none';
  category: string;
  advice: string;
}

export async function analyzeTask(title: string): Promise<AiResult | null> {
  const key = getAiKey();
  if (!key) return null;

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 15000);

    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: 'You are a task analyzer. Return ONLY a raw JSON object. Format: {"priority":"high","category":"简短中文分类","advice":"一句简短的中文执行建议"}. Priority MUST be one of: high, medium, low, none. Category and advice MUST be in Chinese.',
          },
          { role: 'user', content: title },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
        max_tokens: 150,
      }),
      signal: controller.signal,
    });

    clearTimeout(tid);
    if (!res.ok) return null;

    const data = await res.json();
    const raw: string = data?.choices?.[0]?.message?.content || '';
    const clean = raw.replace(/```(?:json)?\n?/g, '').trim();
    const parsed = JSON.parse(clean);

    const validPriorities = ['high', 'medium', 'low', 'none'];
    return {
      priority: validPriorities.includes(parsed.priority) ? parsed.priority : 'none',
      category: (parsed.category as string)?.slice(0, 30) || '',
      advice: (parsed.advice as string)?.slice(0, 200) || '',
    };
  } catch {
    return null;
  }
}
