import { useState } from 'react';
import { chat } from '../ai/client';
import { DEFAULT_AI, PROVIDERS, clearAi, loadAi, saveAi, urlProblem, type AiSettings } from '../ai/settings';
import { useToast } from '../lib/toast';

const field = 'mt-1 block h-10 w-full rounded-lg border border-line bg-surface px-3';
const btn = 'rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface2';

export function AiSettingsForm() {
  const toast = useToast();
  const [s, setS] = useState<AiSettings>(loadAi);
  const set = (patch: Partial<AiSettings>) => setS((v) => ({ ...v, ...patch }));
  const problem = s.baseUrl ? urlProblem(s.baseUrl) : 'Enter the server address.';
  const save = () => { try { saveAi(s); toast('AI settings saved in this browser.', 'success'); } catch { toast('Could not save. Browser storage is unavailable.', 'error'); } };
  const test = async () => {
    try { await chat(s, [{ role: 'user', content: 'Reply with OK.' }]); toast('Connection works.', 'success'); }
    catch (err) { toast((err as Error).message, 'error'); }
  };
  return (
    <section aria-labelledby="ai-h" className="space-y-3 text-sm">
      <h2 id="ai-h" className="text-lg font-semibold">AI tutor (optional)</h2>
      <label className="flex gap-2"><input type="checkbox" checked={s.enabled} onChange={(e) => set({ enabled: e.target.checked })} />Enable the AI tutor</label>
      <label className="block">Provider
        <select className={field} value={s.provider} onChange={(e) => set({ provider: e.target.value, baseUrl: PROVIDERS.find((p) => p.id === e.target.value)?.baseUrl ?? '', apiKey: '', model: '' })}>
          {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select></label>
      <label className="block">Server address<input className={field} value={s.baseUrl} onChange={(e) => set({ baseUrl: e.target.value })} /></label>
      {s.baseUrl && problem && <p className="text-danger">{problem}</p>}
      <label className="block">API key<input className={field} type="password" autoComplete="off" value={s.apiKey} onChange={(e) => set({ apiKey: e.target.value })} /></label>
      <label className="block">Model name<input className={field} value={s.model} onChange={(e) => set({ model: e.target.value })} placeholder="As your provider lists it" /></label>
      <label className="block">Timeout in seconds<input className={field} type="number" min={5} max={120} value={s.timeoutSec} onChange={(e) => set({ timeoutSec: Number(e.target.value) })} /></label>
      <p className="rounded-lg border border-dashed border-line p-3 text-muted">A key saved here can be read by anyone with access to this browser profile or a compromised device. Use a limited key with a spending cap. It is never included in progress exports. Free tiers and limits change, so check your provider.</p>
      {s.provider === 'ollama' && <p className="text-muted">Ollama must allow this site: start it with <code className="font-mono">OLLAMA_ORIGINS={window.location.origin}</code>. Your browser may also ask to allow local network access.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={save}>Save</button>
        <button type="button" className={btn} onClick={test}>Test connection</button>
        <button type="button" className={`${btn} text-danger`} onClick={() => { clearAi(); setS(DEFAULT_AI); toast('AI settings and key removed.', 'success'); }}>Remove credentials</button>
      </div>
    </section>
  );
}
