export type Track = 'programming' | 'security' | 'projects';

export interface RoadmapLevel {
  id: string;
  number: number;
  title: string;
  track: Track;
  summary: string;
  topics: string[];
}

export const TRACK_LABELS: Record<Track, string> = {
  programming: 'Programming academy',
  security: 'Cybersecurity academy',
  projects: 'Projects',
};

export const ROADMAP: RoadmapLevel[] = [
  {
    id: 'level-00', number: 0, title: 'Computer and programming foundations', track: 'programming',
    summary: 'What a program is, how a computer runs it, and how to think through a problem.',
    topics: ['How computers execute programs', 'Hardware, software and operating systems', 'Source code, compilers and interpreters', 'Algorithms, pseudocode and flowcharts', 'Variables, data types and operators', 'Conditions, loops and functions', 'Debugging and problem-solving method'],
  },
  {
    id: 'level-01', number: 1, title: 'Beginner programming', track: 'programming',
    summary: 'Write small programs that take input, make decisions and repeat work.',
    topics: ['Syntax, variables and constants', 'Input, output and type conversion', 'Operators and expressions', 'Conditional statements and iteration', 'Functions, parameters and return values', 'Strings, arrays and collections', 'Basic file operations', 'Error handling'],
  },
  {
    id: 'level-02', number: 2, title: 'Intermediate programming', track: 'programming',
    summary: 'Structure larger programs with data structures, objects and tests.',
    topics: ['Data structures', 'Recursion, sorting and searching', 'Classes, inheritance, encapsulation, polymorphism', 'Modules and packages', 'Exception handling and file processing', 'Regular expressions, APIs and JSON', 'Testing and debugging methods'],
  },
  {
    id: 'level-03', number: 3, title: 'Advanced programming', track: 'programming',
    summary: 'Understand memory, concurrency and the architecture of real applications.',
    topics: ['Memory management, pointers, references, stack and heap', 'Concurrency, multithreading and async programming', 'Networking and sockets', 'Database connectivity', 'Software architecture and design patterns', 'Performance optimization', 'Secure coding and deployment'],
  },
  {
    id: 'level-04', number: 4, title: 'Software and web development', track: 'programming',
    summary: 'Build and ship full-stack web applications.',
    topics: ['HTML structure, CSS layout and responsive design', 'JavaScript and DOM manipulation', 'Browser internals, HTTP and HTTPS', 'REST APIs', 'Authentication, sessions and cookies', 'Frontend frameworks', 'Backend development with PHP and Node.js', 'SQL databases', 'Full-stack applications, testing and deployment'],
  },
  {
    id: 'level-05', number: 5, title: 'Cybersecurity programming', track: 'security',
    summary: 'Use programming to understand, test and defend systems you own or are authorized to test.',
    topics: ['Linux fundamentals and Bash automation', 'Python security scripting', 'Networking, TCP/IP and DNS', 'HTTP request and response analysis', 'API security, web authentication and sessions', 'Input validation', 'SQL injection and cross-site scripting: concepts and prevention', 'Access control, file upload and SSRF concepts', 'Cryptographic fundamentals and secure coding', 'Log analysis and digital forensics automation', 'Authorized reconnaissance and security reporting'],
  },
  {
    id: 'level-06', number: 6, title: 'Professional projects', track: 'projects',
    summary: 'Combine everything into complete tools and applications.',
    topics: ['CLI applications', 'Web applications and API clients', 'Database applications', 'Automation frameworks', 'File analyzers and network utilities', 'Log monitoring tools', 'Security assessment tools and web security practice labs', 'Developer productivity tools'],
  },
];
