import { urlProblem, type AiSettings } from './settings';

export interface Message { role: 'system' | 'user' | 'assistant'; content: string }
export class AiError extends Error {}

const FAILURES: Record<number, string> = {
  401: 'The provider rejected the API key.', 403: 'The provider refused this request. Check the key and its permissions.',
  404: 'Not found. Check the server address and model name.', 429: 'Rate limit or quota reached. Wait, or check your plan.',
};

export async function chat(s: AiSettings, messages: Message[], fetcher: typeof fetch = fetch): Promise<{ text: string; tokens?: number }> {
  const problem = urlProblem(s.baseUrl);
  if (problem) throw new AiError(problem);
  if (!s.model && s.provider !== 'hosted') throw new AiError('Choose a model name in Settings.');
  let res: Response;
  try {
    res = await fetcher(`${s.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(s.apiKey ? { Authorization: `Bearer ${s.apiKey}` } : {}) },
      body: JSON.stringify({ model: s.model || 'hosted', messages, [s.provider === 'openai' ? 'max_completion_tokens' : 'max_tokens']: 800 }),
      signal: AbortSignal.timeout(Math.min(Math.max(s.timeoutSec, 5), 120) * 1000),
    });
  } catch (err) {
    throw new AiError((err as Error).name === 'TimeoutError' ? 'The AI server took too long to answer.' : 'Could not reach the AI server. Check the address. A local server must also allow this site (CORS).');
  }
  if (!res.ok) throw new AiError(FAILURES[res.status] ?? `The AI server returned an error (${res.status}).`);
  const data = await res.json().catch(() => null);
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw new AiError('The AI server sent an empty or unexpected reply.');
  return { text: text.slice(0, 8000), tokens: data.usage?.total_tokens };
}
