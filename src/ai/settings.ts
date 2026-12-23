export interface AiSettings { enabled: boolean; provider: string; baseUrl: string; apiKey: string; model: string; timeoutSec: number }
export interface Provider { id: string; label: string; baseUrl: string; needsKey: boolean }

const HOSTED = import.meta.env.VITE_AI_ENDPOINT as string | undefined;
export const PROVIDERS: Provider[] = [
  ...(HOSTED ? [{ id: 'hosted', label: 'CODEFORGE hosted AI', baseUrl: HOSTED, needsKey: false }] : []),
  { id: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', needsKey: true },
  { id: 'gemini', label: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', needsKey: true },
  { id: 'groq', label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', needsKey: true },
  { id: 'openrouter', label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', needsKey: true },
  { id: 'ollama', label: 'Ollama on this computer', baseUrl: 'http://localhost:11434/v1', needsKey: false },
  { id: 'custom', label: 'Other OpenAI-compatible server', baseUrl: '', needsKey: false },
];
const KEY = 'codeforge:ai';
export const DEFAULT_AI: AiSettings = { enabled: false, provider: 'ollama', baseUrl: 'http://localhost:11434/v1', apiKey: '', model: '', timeoutSec: 30 };

export function loadAi(): AiSettings {
  try { return { ...DEFAULT_AI, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULT_AI; }
}
export function saveAi(s: AiSettings): void { localStorage.setItem(KEY, JSON.stringify(s)); }
export function clearAi(): void { localStorage.removeItem(KEY); }

/** Keys must not travel over plain HTTP. Only this computer may use it. */
export function urlProblem(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))) return null;
    return 'Use an https address. Plain http is allowed only for this computer.';
  } catch { return 'Enter a complete address, such as https://example.com/v1.'; }
}
