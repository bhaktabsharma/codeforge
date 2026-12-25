/** Learner pages run scripts in an opaque-origin frame: no access to this site's storage, and no network. */
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">`;
const BRIDGE = `<script>['log','info','warn','error'].forEach(function(k){console[k]=function(){var a=[].slice.call(arguments);parent.postMessage({cf:'log',kind:k,text:a.map(function(x){return typeof x==='string'?x:JSON.stringify(x)}).join(' ')},'*')}});addEventListener('error',function(e){parent.postMessage({cf:'log',kind:'error',text:e.message},'*')})</script>`;

export function buildPlaygroundPage(html: string, css: string, js: string): string {
  const safe = (text: string, tag: string) => text.replace(new RegExp(`</${tag}`, 'gi'), `<\\/${tag}`);
  return `<!DOCTYPE html>${CSP}${BRIDGE}<style>${safe(css, 'style')}</style>${html.replace(/^\s*<!doctype[^>]*>/i, '')}<script>${safe(js, 'script')}</script>`;
}
