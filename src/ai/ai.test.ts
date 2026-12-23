// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { chat } from './client';
import { DEFAULT_AI, urlProblem } from './settings';
import { buildMessages, redact } from './tutor';
import { handle } from '../../server/ai-proxy.js';

const settings = { ...DEFAULT_AI, provider: 'custom', baseUrl: 'https://ai.example/v1/', apiKey: 'k', model: 'm' };
const reply = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
const ok = { choices: [{ message: { content: 'hello' } }], usage: { total_tokens: 5 } };

describe('AI client', () => {
  it('posts to the chat completions endpoint with the key', async () => {
    const f = reply(ok);
    expect(await chat(settings, [{ role: 'user', content: 'x' }], f as never)).toEqual({ text: 'hello', tokens: 5 });
    expect(f).toHaveBeenCalledWith('https://ai.example/v1/chat/completions', expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer k' }) }));
  });
  it('turns failures into readable messages', async () => {
    await expect(chat(settings, [], reply({}, 401) as never)).rejects.toThrow(/rejected the API key/);
    await expect(chat(settings, [], (async () => { throw new TypeError(); }) as never)).rejects.toThrow(/Could not reach/);
    await expect(chat(settings, [], reply({}) as never)).rejects.toThrow(/empty or unexpected/);
  });
  it('refuses to send a key over plain http to another computer', () => {
    expect(urlProblem('http://example.com/v1')).not.toBeNull();
    expect(urlProblem('http://localhost:11434/v1')).toBeNull();
  });
});

describe('tutor', () => {
  it('removes credentials before sending', () => {
    const code = 'api_key = "abc123secret"\nk = "sk-ABCDEFGHIJKLMNOPQRSTUV"\nprint(1)';
    const sent = buildMessages('review', { task: 't', language: 'python', code })[1].content;
    expect(sent).not.toMatch(/abc123secret|sk-ABCDEF/);
    expect(sent).toContain('print(1)');
    expect(redact('password: "hunter2"')).toBe('password: "[REDACTED]"');
  });
});

describe('hosted backend', () => {
  const env = { AI_ENABLED: 'true', AI_ALLOWED_ORIGIN: 'https://site', AI_BASE_URL: 'https://p/v1', AI_API_KEY: 'server-secret', AI_MODEL: 'm', AI_DAILY_QUOTA_PER_CLIENT: '2' };
  const req = (origin = 'https://site', body: unknown = { messages: [{ role: 'user', content: 'hi' }] }, ip = '1') =>
    new Request('https://w/chat/completions', { method: 'POST', headers: { Origin: origin, 'CF-Connecting-IP': ip }, body: JSON.stringify(body) });
  it('forwards with the server key and never returns it', async () => {
    const f = reply(ok);
    const res = await handle(req(), env, f as never);
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain('server-secret');
    expect((f.mock.calls[0] as unknown as [string, { headers: Record<string, string> }])[1].headers.Authorization).toBe('Bearer server-secret');
  });
  it('rejects other origins, large or bad requests, and when switched off', async () => {
    expect((await handle(req('https://evil'), env, reply(ok) as never)).status).toBe(403);
    expect((await handle(req('https://site', { messages: 'no' }), env, reply(ok) as never)).status).toBe(400);
    expect((await handle(req('https://site', { x: 'a'.repeat(17000) }), env, reply(ok) as never)).status).toBe(413);
    expect((await handle(req(), { ...env, AI_ENABLED: 'false' }, reply(ok) as never)).status).toBe(503);
  });
  it('enforces the daily quota per client', async () => {
    const run = () => handle(req('https://site', undefined, 'quota-ip'), env, reply(ok) as never);
    expect([(await run()).status, (await run()).status, (await run()).status]).toEqual([200, 200, 429]);
  });
});
