import type { Lesson } from '../curriculum/types';
import { sourceCheck, type CheckOutcome } from './evaluate';

const SAMPLE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" rx="8" fill="#0e7490"/><circle cx="60" cy="40" r="20" fill="#fff"/></svg>')}`;
/** Blocks every network request from learner pages. Scripts never run: the frames lack allow-scripts. */
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'">`;

export function buildDocument(code: string, lesson: Pick<Lesson, 'html'>): string {
  const page = lesson.html === undefined ? code
    : lesson.html.replace('</head>', () => `<style>\n${code.replace(/<\/style/gi, '<\\/style')}\n</style></head>`);
  return `<!DOCTYPE html>${CSP}<base target="_blank">${page.replace(/^\s*<!doctype[^>]*>/i, '').replaceAll('src="sample.svg"', `src="${SAMPLE}"`)}`;
}

export interface StyleView { document: Document; style: (el: Element, property: string) => string; dispose: () => void }
export interface WebTools { parse: (html: string, type?: DOMParserSupportedType) => Document; render: (html: string) => Promise<StyleView> }

export const browserTools: WebTools = {
  parse: (html, type = 'text/html') => new DOMParser().parseFromString(html, type),
  render: (html) => new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin'); // lets us read styles; scripts stay disabled
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0';
    const timer = setTimeout(() => { frame.remove(); reject(new Error('The page could not be checked.')); }, 10_000);
    frame.onload = () => {
      const { contentDocument: doc, contentWindow: win } = frame;
      if (!doc || !win) return;
      clearTimeout(timer);
      resolve({ document: doc, style: (el, p) => win.getComputedStyle(el).getPropertyValue(p), dispose: () => frame.remove() });
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  }),
};

export async function evaluateWeb(lesson: Pick<Lesson, 'checks' | 'html'>, code: string, tools: WebTools = browserTools, xml = false) {
  const source = xml ? tools.parse(code, 'application/xml') : tools.parse(lesson.html ?? code);
  if (xml && source.getElementsByTagName('parsererror').length > 0) {
    return { passed: false, outcomes: [{ label: 'The document is well-formed', passed: false, hidden: false, detail: 'Every element needs a matching closing tag, attributes need quotes, and there is exactly one root element.' }] as CheckOutcome[], run: undefined };
  }
  const outcomes: CheckOutcome[] = [];
  let view: StyleView | undefined;
  try {
    for (const [index, check] of lesson.checks.entries()) {
      let passed = false;
      let detail: string | undefined;
      if (check.type === 'dom') {
        const found = [...source.querySelectorAll(check.selector)].filter((el) =>
          !check.text || (el.textContent ?? '').replace(/\s+/g, ' ').toLowerCase().includes(check.text.toLowerCase()));
        const min = check.min ?? 1;
        passed = found.length >= min && found.length <= (check.max ?? Infinity);
        detail = `Looked for ${check.max === min ? 'exactly' : 'at least'} ${min} of ${check.selector}${check.text ? ` containing "${check.text}"` : ''}. Found ${found.length}.`;
      } else if (check.type === 'style') {
        view ??= await tools.render(buildDocument(code, lesson));
        const el = view.document.querySelector(check.selector);
        const value = el ? view.style(el, check.property) : '';
        passed = value === check.equals;
        detail = `${check.selector} should have ${check.property}: ${check.equals}. It is ${value || 'not set'}.`;
      } else if (check.type === 'source') {
        passed = sourceCheck(check, code, lesson.html === undefined ? 'html' : 'css');
        detail = check.message;
      }
      const hidden = check.hidden === true;
      outcomes.push({ label: hidden ? `Hidden test ${index + 1}` : check.label, hidden, passed, detail: passed || hidden ? undefined : detail });
    }
  } finally {
    view?.dispose();
  }
  return { passed: outcomes.every((o) => o.passed), outcomes, run: undefined };
}
