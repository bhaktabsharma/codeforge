import type { Language } from './languages';

export type LevelId = 'beginner' | 'intermediate' | 'advanced';
export const LEVEL_IDS: LevelId[] = ['beginner', 'intermediate', 'advanced'];
export const LEVEL_LABELS: Record<LevelId, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

export interface PlannedLesson { id: string; title: string }
export interface PlannedChapter { id: string; title: string; lessons: PlannedLesson[] }
export interface PlannedLevel { id: LevelId; chapters: PlannedChapter[] }

/** [chapter title, lesson titles separated by " | "]. Short form keeps the outlines reviewable in a pull request. */
type Spec = [title: string, lessons: string];
type Outline = Record<LevelId, Spec[]>;

const GENERAL_BEGINNER: Spec[] = [
  ['Getting started', 'Set up and run your first {L} program | How {L} code runs | Reading error messages'],
  ['Values and variables', 'Variables and constants | Data types | Type conversion | Input and output'],
  ['Decisions', 'Operators and expressions | Conditional statements | Combining conditions'],
  ['Loops', 'Counting loops | Condition-controlled loops | Loop control and nested loops'],
  ['Functions', 'Defining and calling functions | Parameters and return values | Scope and lifetime'],
  ['Text and collections', 'Working with strings | Arrays and lists | Key-value collections | Iterating over collections'],
  ['Files and errors', 'Reading and writing files | Handling errors | Debugging a small program'],
];
const GENERAL_INTERMEDIATE: Spec[] = [
  ['Data structures', 'Stacks and queues | Linked structures | Hash tables and sets | Trees and graphs'],
  ['Algorithms', 'Recursion | Searching | Sorting | Estimating cost'],
  ['Objects and abstraction', 'Classes and objects | Inheritance | Encapsulation | Polymorphism'],
  ['Modules and testing', 'Modules and packages | Unit tests | Debugging methodology'],
  ['Text, data and APIs', 'Regular expressions | Working with JSON | Calling web APIs'],
];
const GENERAL_ADVANCED: Spec[] = [
  ['Memory and references', 'Stack and heap | References and object lifetime | Memory-related bugs'],
  ['Concurrency', 'Threads | Asynchronous programming | Synchronization and shared state'],
  ['Networking and databases', 'Socket programming | Database connectivity | Query safety'],
  ['Architecture and quality', 'Design patterns | Performance optimization | Secure coding'],
  ['Shipping', 'Packaging | Deployment | Documentation and maintenance'],
];

function general(opts: { objects?: Spec; intermediate?: Spec[]; advanced?: Spec[] } = {}): Outline {
  return {
    beginner: GENERAL_BEGINNER,
    intermediate: [
      ...GENERAL_INTERMEDIATE.map((s) => (s[0] === 'Objects and abstraction' && opts.objects ? opts.objects : s)),
      ...(opts.intermediate ?? []),
    ],
    advanced: [...GENERAL_ADVANCED, ...(opts.advanced ?? [])],
  };
}

const OUTLINES: Record<string, Outline> = {
  python: general({
    intermediate: [['Pythonic idioms', 'Comprehensions | Generators and iterators | Decorators | Context managers']],
    advanced: [['Python in practice', 'Type hints | Virtual environments and packaging | Standard library tour']],
  }),
  c: general({
    objects: ['Structs and abstraction', 'Structs and unions | Header files and modules | Opaque types'],
    advanced: [['Pointers and manual memory', 'Pointers | Dynamic allocation | Pointer arithmetic | Finding memory bugs with tools']],
  }),
  cpp: general({ advanced: [['Modern C++', 'RAII and smart pointers | Templates | The standard library | Move semantics']] }),
  java: general({
    intermediate: [['The collections framework', 'Generics | Collections | Streams']],
    advanced: [['The JVM ecosystem', 'Build tools | JVM memory and garbage collection | Annotations and reflection']],
  }),
  csharp: general({ advanced: [['The .NET platform', 'LINQ | async and await | Generics | NuGet and project structure']] }),
  javascript: general({
    intermediate: [['Browser basics', 'The DOM | Events | Fetch']],
    advanced: [['Language internals', 'Closures and prototypes | The event loop | ES modules']],
  }),
  typescript: general({
    intermediate: [['The type system', 'Interfaces and type aliases | Generics | Narrowing | Utility types']],
    advanced: [['TypeScript in projects', 'Compiler configuration | Typing third-party code | Migrating JavaScript']],
  }),
  go: general({
    objects: ['Structs and interfaces', 'Structs and methods | Interfaces | Composition over inheritance'],
    advanced: [['Go concurrency', 'Goroutines | Channels | Context and cancellation | The race detector']],
  }),
  rust: general({
    objects: ['Structs, enums and traits', 'Structs and enums | Pattern matching | Traits'],
    intermediate: [['Ownership', 'Ownership and moves | Borrowing | Lifetimes']],
    advanced: [['Safe systems programming', 'Error handling with Result | Smart pointers | Unsafe Rust and its limits | Cargo and crates']],
  }),
  php: general({
    intermediate: [['PHP on the web', 'Requests and responses | Forms and sessions | Templates']],
    advanced: [['PHP applications', 'Composer and autoloading | PDO and prepared statements | Security essentials']],
  }),
  ruby: general({
    intermediate: [['Ruby idioms', 'Blocks and iterators | Modules and mixins | Metaprogramming basics']],
    advanced: [['Ruby applications', 'Gems and Bundler | Testing | Web basics with Rack']],
  }),
  perl: general({
    objects: ['References and packages', 'References | Packages and modules | Object basics'],
    intermediate: [['Text processing', 'Regular expressions in depth | Filters and one-liners | Parsing logs']],
  }),
  lua: general({
    objects: ['Tables and metatables', 'Tables | Metatables | Simple object patterns'],
    advanced: [['Embedding Lua', 'Coroutines | Modules | Embedding and sandboxing']],
  }),
  kotlin: general({
    intermediate: [['Kotlin features', 'Null safety | Data classes | Extension functions | Collections and lambdas']],
    advanced: [['Kotlin for applications', 'Coroutines | Android app basics | Testing']],
  }),
  swift: general({
    intermediate: [['Swift features', 'Optionals | Structs and enums | Protocols']],
    advanced: [['Swift in applications', 'Concurrency with async and await | Swift packages | App structure basics']],
  }),
  dart: general({
    intermediate: [['Dart features', 'Null safety | Mixins and extensions | Futures and streams']],
    advanced: [['Dart and Flutter', 'Widgets and layout | State management | Testing']],
  }),

  html: {
    beginner: [
      ['Document basics', 'What HTML is | Elements, attributes and structure | Your first page'],
      ['Text and links', 'Headings and paragraphs | Links and navigation | Lists'],
      ['Media and tables', 'Images | Audio and video | Tables'],
      ['Forms', 'Inputs and labels | Buttons and submission | Selects, checkboxes and radios'],
    ],
    intermediate: [
      ['Semantic structure', 'Landmarks | Sectioning content | Choosing the right element'],
      ['Accessibility', 'Text alternatives | Keyboard access | ARIA basics'],
      ['Forms in depth', 'Built-in validation | Input types | Accessible form errors'],
      ['Metadata and embedding', 'Head, meta and Open Graph | Embedding content | Responsive images'],
    ],
    advanced: [
      ['Web components', 'Custom elements | Shadow DOM | Templates and slots'],
      ['Performance and SEO', 'Loading and rendering | Structured data | Core Web Vitals'],
      ['Security-aware HTML', 'Escaping and sanitization | Content Security Policy basics | Safe embedding with iframes'],
    ],
  },
  css: {
    beginner: [
      ['Selectors and the cascade', 'Selectors | Specificity and the cascade | Inheritance'],
      ['The box model', 'Margin, border and padding | Sizing | Display types'],
      ['Text and color', 'Typography | Colors and backgrounds | Units'],
    ],
    intermediate: [
      ['Layout', 'Flexbox | Grid | Positioning'],
      ['Responsive design', 'Media queries | Fluid layouts | Mobile-first workflow'],
      ['Visual polish', 'Transitions | Transforms | Custom properties'],
    ],
    advanced: [
      ['Architecture', 'Naming and organization | Design tokens | Cascade layers'],
      ['Advanced techniques', 'Container queries | Animation performance | Accessibility and reduced motion'],
      ['Tooling', 'Preprocessors | Build tools | Debugging with browser tools'],
    ],
  },
  sql: {
    beginner: [
      ['Relational basics', 'Tables, rows and keys | Setting up a practice database | SELECT basics'],
      ['Filtering and sorting', 'WHERE | ORDER BY and LIMIT | Aggregates and GROUP BY'],
      ['Changing data', 'INSERT | UPDATE | DELETE'],
    ],
    intermediate: [
      ['Joins', 'Inner joins | Outer joins | Self joins'],
      ['Designing schemas', 'Normalization | Constraints and keys | Creating tables'],
      ['Subqueries and views', 'Subqueries | Views | Common table expressions'],
    ],
    advanced: [
      ['Performance', 'Indexes | Reading query plans | Query optimization'],
      ['Integrity and safety', 'Transactions | Parameterized queries | Preventing SQL injection'],
      ['Advanced SQL', 'Window functions | Recursive queries | Working with JSON data'],
    ],
  },
  json: {
    beginner: [
      ['JSON basics', 'What JSON is | Syntax and data types | Reading and writing JSON by hand'],
      ['Using JSON in programs', 'Parsing | Serializing | Common errors'],
    ],
    intermediate: [
      ['Schemas and validation', 'Designing JSON structures | JSON Schema | Versioning data'],
      ['JSON in APIs', 'Requests and responses | Pagination and errors | Related formats such as JSON Lines'],
    ],
    advanced: [
      ['Robustness and security', 'Large documents and streaming | Safe parsing | Untrusted input'],
      ['Tooling', 'Querying with JSONPath and jq | Diffing and patching | Formatting and linting'],
    ],
  },
  xml: {
    beginner: [
      ['XML basics', 'Elements and attributes | Well-formed documents | Namespaces'],
      ['Working with XML', 'Parsing | Creating documents | Comments and entities'],
    ],
    intermediate: [
      ['Validation', 'DTD | XML Schema | Choosing a schema language'],
      ['Querying and transforming', 'XPath | XSLT basics | Converting between XML and JSON'],
    ],
    advanced: [
      ['Security', 'External entities and XXE | Safe parser configuration | Signature and encryption standards overview'],
      ['XML in practice', 'Feeds and sitemaps | SOAP and legacy services | Large documents and streaming'],
    ],
  },
  bash: {
    beginner: [
      ['The command line', 'Navigating the file system | Working with files | Viewing and searching text'],
      ['Your first scripts', 'Script files and permissions | Variables and quoting | Reading input'],
      ['Control flow', 'Conditionals and tests | Loops | Functions'],
    ],
    intermediate: [
      ['Text processing', 'Pipes and redirection | grep, sed and awk basics | Regular expressions'],
      ['Robust scripts', 'Exit codes | Error handling and set options | Parsing arguments and options'],
      ['Processes and files', 'Process management | Scheduling with cron | Archiving and backups'],
    ],
    advanced: [
      ['Scripting at scale', 'Arrays and associative arrays | Parameter expansion | Debugging with trace mode'],
      ['Automation and security', 'Safe handling of untrusted input | Logging and log rotation | Security automation scripts'],
    ],
  },
  shell: {
    beginner: [
      ['Shell fundamentals', 'What a shell is | POSIX sh compared with Bash | Running commands'],
      ['Writing portable scripts', 'Variables | Conditionals | Loops'],
    ],
    intermediate: [
      ['Portability', 'Avoiding Bashisms | Testing across shells | Utilities and their differences'],
      ['Pipelines and filters', 'Pipes | Here documents | Temporary files and named pipes'],
    ],
    advanced: [
      ['Shell in system work', 'Startup scripts | Minimal container images | Signals and traps'],
      ['Quality', 'Linting with ShellCheck | Automated tests for scripts | Packaging and distribution'],
    ],
  },
  powershell: {
    beginner: [
      ['Getting started', 'Cmdlets and the pipeline | Getting help | Navigating providers'],
      ['Scripting basics', 'Variables and types | Conditionals and loops | Functions'],
    ],
    intermediate: [
      ['Objects', 'Working with objects | Filtering and formatting | Importing and exporting data'],
      ['Reliable scripts', 'Error handling | Advanced functions | Modules'],
    ],
    advanced: [
      ['Automation', 'Remoting | Scheduled tasks | Working with REST APIs'],
      ['Security and quality', 'Execution policy and signing | Handling secrets | Testing with Pester'],
    ],
  },
  nodejs: {
    beginner: [
      ['Node.js basics', 'What Node.js is | Modules | npm and packages'],
      ['Core APIs', 'File system | Paths and process | Events'],
    ],
    intermediate: [
      ['Web servers', 'HTTP servers | Routing and middleware | Building a REST API'],
      ['Data and testing', 'Databases | Environment configuration | Automated tests'],
    ],
    advanced: [
      ['Asynchronous Node', 'The event loop | Streams | Worker threads'],
      ['Production', 'Authentication | Logging and monitoring | Deployment'],
    ],
  },
  react: {
    beginner: [
      ['React fundamentals', 'Components and JSX | Props | Rendering lists'],
      ['State and events', 'State | Handling events | Forms'],
    ],
    intermediate: [
      ['Effects and data', 'Effects | Fetching data | Custom hooks'],
      ['App structure', 'Routing | Context | Testing components'],
    ],
    advanced: [
      ['Performance', 'Rendering and memoization | Code splitting | Profiling'],
      ['Production React', 'Accessibility | Server rendering overview | Deployment'],
    ],
  },
  'web-apis': {
    beginner: [
      ['The browser environment', 'The DOM | Events | Timers'],
      ['Fetching and storing data', 'Fetch | localStorage | JSON handling'],
    ],
    intermediate: [
      ['Richer browser APIs', 'IndexedDB | History and URLs | Canvas and media'],
      ['Background work', 'Web Workers | Service workers and caching | Notifications and permissions'],
    ],
    advanced: [
      ['Security model', 'Same-origin policy and CORS | Content Security Policy | Cookies and storage security'],
      ['Performance and reliability', 'Observers | Streams | Error reporting and offline behavior'],
    ],
  },
  webassembly: {
    beginner: [
      ['WebAssembly concepts', 'What WebAssembly is | The text format | Running a module in the browser'],
      ['Basic modules', 'Functions and types | Memory | Imports and exports'],
    ],
    intermediate: [
      ['Compiling to WebAssembly', 'Toolchains overview | Calling between JavaScript and WebAssembly | Debugging'],
      ['Data exchange', 'Strings and structures | Linear memory in depth | Tables'],
    ],
    advanced: [
      ['Performance and threading', 'Benchmarking | SIMD and threads | Streaming compilation'],
      ['Security and deployment', 'The sandbox model | Resource limits | Distributing modules'],
    ],
  },
  assembly: {
    beginner: [
      ['How CPUs work', 'Registers and memory | The fetch-execute cycle | Number systems and binary'],
      ['A simulated machine', 'Your first program | Moving and arithmetic instructions | Reading the machine state'],
    ],
    intermediate: [
      ['Control flow', 'Comparisons and jumps | Loops | Subroutines and the call stack'],
      ['Data', 'Arrays and addressing modes | Strings | Bit manipulation'],
    ],
    advanced: [
      ['Systems view', 'Calling conventions | Interrupts and system calls | Reading compiler output'],
      ['Security-relevant topics', 'Stack frames and buffer overflows (concepts) | Reading disassembly | Defenses such as stack canaries'],
    ],
  },
  r: {
    beginner: [
      ['Getting started', 'The R console and scripts | Vectors and types | Data frames'],
      ['Programming basics', 'Functions | Control flow | Importing data'],
    ],
    intermediate: [
      ['Data wrangling', 'Filtering and transforming | Joining tables | Tidy data'],
      ['Analysis', 'Visualization | Descriptive statistics | Hypothesis tests'],
    ],
    advanced: [
      ['Modeling', 'Linear and logistic regression | Model evaluation | Resampling'],
      ['Reproducible work', 'Reports with R Markdown | Packages | Performance'],
    ],
  },
};

const pad = (n: number) => String(n).padStart(2, '0');

export function buildLevels(lang: Language): PlannedLevel[] {
  const outline = OUTLINES[lang.id];
  if (!outline) throw new Error(`No curriculum outline defined for "${lang.id}".`);
  const fill = (t: string) => t.replaceAll('{L}', lang.name);
  return LEVEL_IDS.map((level) => ({
    id: level,
    chapters: outline[level].map(([title, lessons], ci) => {
      const chapterId = `${lang.id}.${level}.c${pad(ci + 1)}`;
      return {
        id: chapterId,
        title: fill(title),
        lessons: lessons.split(' | ').map((t, li) => ({ id: `${chapterId}.l${pad(li + 1)}`, title: fill(t) })),
      };
    }),
  }));
}

export const OUTLINE_IDS = Object.keys(OUTLINES);
