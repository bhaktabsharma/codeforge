import type { RunResult } from '../runtime/types';

export interface Explanation { title: string; line?: number; what: string; why: string; concept: string; fix: string; avoid: string }
type Text = Omit<Explanation, 'title' | 'line'>;
export type Rule = [name: string, pattern: RegExp | null, build: (m: RegExpMatchArray | null) => Text];

const t = (what: string, why: string, concept: string, fix: string, avoid: string): Text => ({ what, why, concept, fix, avoid });

// Specific rules come before the general rule for the same error name.
export const RULES: Rule[] = [
  ['SyntaxError', /unterminated .*string/, () => t('A piece of text was opened but never closed.', 'A quote is missing at the end of a string.', 'Strings', 'Add the matching quote at the end of the text.', 'Type both quotes first, then fill in the text.')],
  ['SyntaxError', /never closed|unexpected EOF/, () => t('A bracket was opened but never closed.', 'Every (, [ and { needs its partner.', 'Brackets in expressions', 'Add the missing closing bracket.', 'Type brackets in pairs.')],
  ['SyntaxError', /expected ':'/, () => t('Python expected a colon.', 'Lines that start a block (if, for, while, def) must end with a colon.', 'Code blocks', 'Add : at the end of the line.', 'Check the end of every line that introduces a block.')],
  ['SyntaxError', null, () => t('Python could not understand a line, so none of the program ran.', 'Something breaks the grammar of the language.', 'Syntax', 'Look at the reported line and the one above it for a missing quote, bracket, comma or operator.', 'Run often, after small changes.')],
  ['IndentationError', null, () => t('The spaces at the start of a line are wrong.', 'Python uses indentation to know which lines belong together.', 'Indentation', 'Line the code up with its block, using four spaces per level.', 'Indent only after a line that ends with a colon.')],
  ['TabError', null, () => t('Tabs and spaces are mixed.', 'Python cannot tell how deeply the line is indented.', 'Indentation', 'Use spaces only.', 'Let the editor insert the indentation.')],
  ['NameError', /name '(.+?)' is not defined/, (m) => t(`Python does not know the name "${m?.[1]}".`, 'It is misspelled, used before it is created, or text that is missing its quotes.', 'Variables and names', `Check the spelling of "${m?.[1]}" where it is created and used. If it is meant to be text, add quotes.`, 'Create a variable before using it, and keep names consistent.')],
  ['TypeError', /concatenate str|unsupported operand/, () => t('An operator was used on values of types that do not work together.', 'For example, text cannot be added to a number directly.', 'Data types and conversion', 'Convert one value with int(), float() or str().', 'Know what type each variable holds.')],
  ['TypeError', /argument/, () => t('A function received the wrong number or kind of arguments.', 'The call does not match the definition.', 'Parameters and arguments', 'Compare the call with the function definition.', 'Read the definition before calling a function.')],
  ['TypeError', /not callable/, () => t('Something that is not a function was called with ().', 'A variable may be hiding a function with the same name, such as print or len.', 'Functions and names', 'Rename the variable or remove the brackets.', 'Do not reuse built-in names for variables.')],
  ['TypeError', null, () => t('A value has the wrong type for this operation.', 'The operation does not support that kind of value.', 'Data types', 'Check the type with type(value).', 'Convert values when they enter your program.')],
  ['ValueError', null, () => t('A value has the right type but unusable content.', 'For example, int("abc") cannot produce a number.', 'Type conversion', 'Check the value before converting it.', 'Treat all input as possibly wrong.')],
  ['ZeroDivisionError', null, () => t('The program divided by zero.', 'The right side of /, // or % was 0.', 'Conditions', 'Test that the divisor is not zero first.', 'Think about zero and empty input.')],
  ['IndexError', null, () => t('A position outside the list or string was requested.', 'Positions start at 0 and end at length minus one.', 'Indexing', 'Check the index against len().', 'Loop over items instead of guessing positions.')],
  ['KeyError', null, () => t('The dictionary has no such key.', 'It is misspelled or was never added.', 'Dictionaries', 'Use .get() or check with "in" first.', 'Do not assume a key exists.')],
  ['AttributeError', null, () => t('A value does not have the method or attribute you used.', 'It is misspelled or belongs to another type.', 'Objects and methods', 'Check the spelling and the type of the value.', 'Look up which methods a type offers.')],
  ['ModuleNotFoundError', null, () => t('An imported module is not available.', 'It is misspelled, or it is not part of the standard library that runs here.', 'Modules', 'Check the name. Third-party packages are not available in this editor.', 'Use the standard library for these lessons.')],
  ['EOFError', null, () => t('input() asked for a line but none was provided.', 'The program reads more input than it was given.', 'Input', 'Add a line to the program input box, or remove the extra input() call.', 'Match the number of input() calls to the input.')],
  ['RecursionError', null, () => t('A function called itself too many times.', 'There is no reachable base case.', 'Recursion', 'Add a condition that stops the recursion.', 'Write the base case first.')],
];

export const JS_RULES: Rule[] = [
  ['ReferenceError', /(.+?) is not defined/, (m) => t(`JavaScript does not know the name "${m?.[1]}".`, 'It is misspelled or used before it is declared.', 'Variables and scope', 'Check the spelling and declare it with const or let.', 'Declare before use.')],
  ['TypeError', /constant/, () => t('A const was assigned a second time.', 'const names cannot be reassigned.', 'const and let', 'Use let if the value must change.', 'Choose let only when you need to reassign.')],
  ['TypeError', /not a function/, () => t('Something that is not a function was called.', 'The name is misspelled or holds another kind of value.', 'Functions', 'Check the spelling and the type of the value.', 'Check what a name holds before calling it.')],
  ['TypeError', null, () => t('A value has the wrong type for this operation.', 'Often the value is undefined or null.', 'Data types', 'Print the value just before this line.', 'Give variables a starting value.')],
  ['SyntaxError', null, () => t('JavaScript could not understand the code, so none of it ran.', 'A bracket, quote or operator is missing or extra.', 'Syntax', 'Check that brackets and quotes are paired.', 'Run often, after small changes.')],
  ['TypeScriptError', /not assignable/, () => t('A value does not match the declared type.', 'TypeScript checks types before running anything.', 'Static types', 'Change the value, or the type if the value is right.', 'Decide what each variable holds.')],
  ['TypeScriptError', null, () => t('The type checker found a problem, so nothing ran.', 'The message names what does not fit.', 'Type checking', 'Read the message and check the reported line.', 'Fix type errors one at a time.')],
  ['LuaError', null, () => t('The Lua program stopped.', 'The message names the cause, often a nil value or a missing end.', 'Lua syntax and values', 'Check the reported line and the one above.', 'Close every block with end.')],
  ['ShellError', null, () => t('A command failed.', 'It is misspelled, or a file or argument is wrong.', 'Exit status', 'Check the command name and its arguments.', 'Run one command at a time.')],
  ['WatError', null, () => t('The module could not be assembled or run.', 'A bracket, type or name is wrong.', 'WebAssembly text format', 'Check brackets and that each instruction finds the values it needs.', 'Build the module in small steps.')],
  ['AsmError', null, () => t('The program stopped.', 'The message names the faulty instruction.', 'Instructions and registers', 'Check the operands on the reported line.', 'Trace register values by hand.')],
  ['JSONError', null, () => t('This is not valid JSON.', 'Common causes are single quotes, a trailing comma or a comment.', 'JSON syntax', 'Use double quotes and remove trailing commas.', 'Let the editor check as you type.')],
  ['SQLError', /no such table/, () => t('The table does not exist.', 'The name is misspelled.', 'Tables', 'Compare with the tables listed under the editor.', 'Read the table definitions first.')],
  ['SQLError', /no such column/, () => t('The column does not exist.', 'It is misspelled, or text is missing its single quotes.', 'Columns and values', 'Check the column name; put text in single quotes.', 'Read the table definitions first.')],
  ['SQLError', /syntax error|incomplete input/, () => t('The database could not parse the statement.', 'A keyword, comma or bracket is wrong or missing.', 'Statement syntax', 'Check the clause order: SELECT, FROM, WHERE, GROUP BY, ORDER BY, LIMIT.', 'Build a query one clause at a time.')],
];

export function explain(run: Pick<RunResult, 'status' | 'error'>, language = 'python'): Explanation | null {
  if (run.status === 'timeout') return { title: 'The program ran too long', ...t('It was stopped before finishing.', 'Usually a loop whose condition never becomes false.', 'Loops', 'Make sure something in the loop changes the condition.', 'Before running a loop, say how it ends.') };
  if (run.status === 'output-limit') return { title: 'Too much output', ...t('The program printed more than the console can hold.', 'A loop is probably printing forever.', 'Loops', 'Give the loop an ending, or print less.', 'Test loops with small numbers first.') };
  const e = run.error;
  if (run.status !== 'error' || !e) return null;
  for (const [name, pattern, build] of language === 'python' ? RULES : JS_RULES) {
    if (name !== e.name) continue;
    const match = pattern ? e.message.match(pattern) : null;
    if (pattern && !match) continue;
    return { title: `${e.name}: ${e.message}`, line: e.line, ...build(match) };
  }
  return { title: `${e.name}: ${e.message}`, line: e.line, ...t('The program stopped with an error.', 'The message above describes the cause.', 'Exceptions', 'Read the message and inspect the reported line.', 'Change one thing at a time and run again.') };
}
