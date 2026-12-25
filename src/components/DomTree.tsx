function Node({ el }: { el: Element }) {
  const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent?.trim()).join(' ').trim();
  return (
    <li>
      <code className="font-mono text-accent">{el.tagName.toLowerCase()}{el.id ? `#${el.id}` : ''}{[...el.classList].map((c) => `.${c}`).join('')}</code>
      {text && <span className="ml-2 text-muted">{text.slice(0, 40)}</span>}
      {el.children.length > 0 && <ul className="ml-3 border-l border-line pl-3">{[...el.children].map((c, i) => <Node key={i} el={c} />)}</ul>}
    </li>
  );
}

/** The element tree the browser builds from the learner's HTML. Parsing runs no scripts. */
export function DomTree({ html, type = 'text/html' }: { html: string; type?: DOMParserSupportedType }) {
  const root = new DOMParser().parseFromString(html, type).documentElement;
  return <ul aria-label="Page tree" className="p-3 text-xs leading-5"><Node el={root} /></ul>;
}
