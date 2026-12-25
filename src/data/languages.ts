export type LanguageTier = 'core' | 'web' | 'scripting' | 'additional';
export type ExecutionPlan =
  | 'pyodide'
  | 'browser-js'
  | 'sandboxed-iframe'
  | 'sqlite-wasm'
  | 'wasm-evaluate'
  | 'remote-evaluate';
export type Wave = 'm3' | 'm6' | 'later';

export interface Language {
  id: string;
  name: string;
  tier: LanguageTier;
  blurb: string;
  /** Planned execution approach. Nothing here is implemented or verified yet. */
  execution: ExecutionPlan;
  /** Which part of the roadmap is expected to publish this curriculum. */
  wave: Wave;
}

export const TIERS: { id: LanguageTier; label: string; description: string }[] = [
  { id: 'core', label: 'Core programming', description: 'General-purpose languages used for software and systems.' },
  { id: 'web', label: 'Web development', description: 'Languages and formats of the web platform.' },
  { id: 'scripting', label: 'Scripting and automation', description: 'Shells and scripting languages for automation.' },
  { id: 'additional', label: 'Additional languages', description: 'Mobile, data and low-level topics.' },
];

export const EXECUTION_LABELS: Record<ExecutionPlan, string> = {
  pyodide: 'Python in the browser (Pyodide)',
  'browser-js': 'JavaScript in a Web Worker',
  'sandboxed-iframe': 'Sandboxed iframe preview',
  'sqlite-wasm': 'SQLite compiled to WebAssembly',
  'wasm-evaluate': 'In the browser (WebAssembly or JavaScript)',
  'remote-evaluate': 'Needs a server, which GitHub Pages does not provide',
};

export const WAVE_LABELS: Record<Wave, string> = {
  m3: 'Milestone 3',
  m6: 'Milestone 6, first wave',
  later: 'Milestone 6, later wave',
};

const L = (
  id: string,
  name: string,
  tier: LanguageTier,
  execution: ExecutionPlan,
  wave: Wave,
  blurb: string,
): Language => ({ id, name, tier, execution, wave, blurb });

export const LANGUAGES: Language[] = [
  L('python', 'Python', 'core', 'pyodide', 'm3', 'Readable general-purpose language. First full curriculum.'),
  L('c', 'C', 'core', 'wasm-evaluate', 'm6', 'Memory, pointers and how programs really run.'),
  L('cpp', 'C++', 'core', 'wasm-evaluate', 'm6', 'Systems programming with classes, templates and the standard library.'),
  L('java', 'Java', 'core', 'remote-evaluate', 'm6', 'Statically typed, object-oriented language for large applications.'),
  L('csharp', 'C#', 'core', 'remote-evaluate', 'later', 'Modern typed language for .NET applications and games.'),
  L('javascript', 'JavaScript', 'core', 'browser-js', 'm6', 'The language of the browser, also used on servers.'),
  L('typescript', 'TypeScript', 'core', 'browser-js', 'm6', 'JavaScript with static types for larger codebases.'),
  L('go', 'Go', 'core', 'remote-evaluate', 'later', 'Simple, fast language for network services and tools.'),
  L('rust', 'Rust', 'core', 'wasm-evaluate', 'later', 'Memory-safe systems programming without a garbage collector.'),

  L('html', 'HTML5', 'web', 'sandboxed-iframe', 'm3', 'Structure and semantics of web documents.'),
  L('css', 'CSS3', 'web', 'sandboxed-iframe', 'm3', 'Layout, responsive design and styling.'),
  L('php', 'PHP', 'web', 'wasm-evaluate', 'm6', 'Server-side scripting behind much of the web.'),
  L('sql', 'SQL', 'web', 'sqlite-wasm', 'm6', 'Query and design relational databases.'),
  L('nodejs', 'Node.js', 'web', 'remote-evaluate', 'later', 'JavaScript on the server: APIs and tooling.'),
  L('react', 'React', 'web', 'sandboxed-iframe', 'later', 'Component-based user interfaces.'),
  L('json', 'JSON', 'web', 'browser-js', 'later', 'The data format behind most web APIs.'),
  L('xml', 'XML', 'web', 'browser-js', 'later', 'Structured documents and data interchange.'),
  L('web-apis', 'Web APIs', 'web', 'sandboxed-iframe', 'later', 'Fetch, storage, DOM events and other browser interfaces.'),
  L('webassembly', 'WebAssembly', 'web', 'wasm-evaluate', 'later', 'Portable binary format that runs in browsers.'),

  L('bash', 'Bash', 'scripting', 'wasm-evaluate', 'm6', 'Command-line automation on Linux and macOS.'),
  L('shell', 'Shell scripting', 'scripting', 'wasm-evaluate', 'later', 'Portable POSIX shell scripts that run on any Unix-like system.'),
  L('powershell', 'PowerShell', 'scripting', 'remote-evaluate', 'later', 'Automation and administration, originally for Windows.'),
  L('lua', 'Lua', 'scripting', 'wasm-evaluate', 'later', 'Small embeddable scripting language.'),
  L('ruby', 'Ruby', 'scripting', 'wasm-evaluate', 'later', 'Expressive scripting language, home of Rails.'),
  L('perl', 'Perl', 'scripting', 'wasm-evaluate', 'later', 'Text processing and scripting.'),

  L('kotlin', 'Kotlin', 'additional', 'remote-evaluate', 'later', 'Modern language for Android and the JVM.'),
  L('swift', 'Swift', 'additional', 'remote-evaluate', 'later', "Apple's language for iOS and macOS apps."),
  L('r', 'R', 'additional', 'wasm-evaluate', 'later', 'Statistics and data analysis.'),
  L('dart', 'Dart', 'additional', 'remote-evaluate', 'later', 'The language behind Flutter apps.'),
  L('assembly', 'Assembly fundamentals', 'additional', 'browser-js', 'later', 'How a CPU executes instructions, using a simulated machine.'),
];

export const TOTAL_PLANNED_LANGUAGES = LANGUAGES.length;

export function getLanguage(id: string | undefined): Language | undefined {
  return LANGUAGES.find((l) => l.id === id);
}
