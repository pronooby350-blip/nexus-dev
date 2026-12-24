// Says in plain words what each line does. Fixed patterns, not AI.
const v = (s: string) => '`' + s.trim() + '`';
const LINES: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^--\s*(.*)$/, m => `A note for people: "${m[1]}". Luau skips it.`],
  [/^(?:local\s+)?function\s+([\w.:]+)\s*\((.*?)\)/, m => `Makes a function called ${v(m[1])}${m[2].trim() ? ` that receives ${v(m[2])}` : ''}. The lines inside run only when someone calls it.`],
  [/^local\s+(\w+)\s*(?::[^=]+)?=\s*game:GetService\(["'](\w+)["']\)/, m => `Gets the Roblox service ${v(m[2])} and calls it ${v(m[1])}.`],
  [/^local\s+(\w+)\s*(?::[^=]+)?=\s*Instance\.new\(["'](\w+)["']\)/, m => `Creates a new ${v(m[2])} and calls it ${v(m[1])}. It is not in the game until it gets a Parent.`],
  [/^local\s+(\w+)\s*(?::[^=]+)?=\s*\{(.*)$/, m => `Makes a table called ${v(m[1])}${m[2].trim() === '}' ? '. It is empty for now' : ', a list or set of values'}.`],
  [/^local\s+([\w\s,]+?)\s*(?::[^=]+)?=\s*(.+)$/, m => `Makes ${m[1].includes(',') ? 'the variables' : 'a variable called'} ${v(m[1])} and stores ${v(m[2])} in ${m[1].includes(',') ? 'them' : 'it'}.`],
  [/^local\s+([\w\s,]+)$/, m => `Makes ${v(m[1])}, still empty (nil).`],
  [/^for\s+(\w+)\s*=\s*(.+?),\s*([^,]+?)(?:,\s*(.+?))?\s+do\b/, m => `Repeats the lines inside. ${v(m[1])} counts from ${v(m[2])} to ${v(m[3])}${m[4] ? ` in steps of ${v(m[4])}` : ''}.`],
  [/^for\s+(.+?)\s+in\s+(.+?)\s+do\b/, m => `Goes through everything in ${v(m[2])}, one at a time, as ${v(m[1])}.`],
  [/^while\s+(.+?)\s+do\b/, m => `Repeats the lines inside for as long as ${v(m[1])} is true.`], [/^repeat\b/, () => 'Starts a loop that always runs at least once.'], [/^until\s+(.+)$/, m => `Stops the loop once ${v(m[1])} is true.`],
  [/^if\s+(.+?)\s+then\b/, m => `Runs the next lines only if ${v(m[1])} is true.`], [/^elseif\s+(.+?)\s+then\b/, m => `Otherwise, tests whether ${v(m[1])} is true.`], [/^else\b/, () => 'Runs if none of the tests above were true.'],
  [/^return\s*(.*)$/, m => m[1] ? `Leaves the function and hands back ${v(m[1])}.` : 'Leaves the function here.'], [/^break\b/, () => 'Stops the loop at once.'], [/^continue\b/, () => 'Skips to the next round of the loop.'],
  [/^(.+?):Connect\(function\((.*?)\)/, m => `Listens to ${v(m[1])}. Each time it happens, the lines inside run${m[2].trim() ? ` with ${v(m[2])}` : ''}.`],
  [/^print\((.*)\)$/, m => `Shows ${v(m[1])} in the Output window.`], [/^warn\((.*)\)$/, m => `Shows ${v(m[1])} in orange in the Output window.`], [/^task\.wait\((.*)\)$/, m => `Pauses this script for ${m[1] ? `${v(m[1])} seconds` : 'one frame'}.`], [/^task\.(spawn|delay|defer)\(/, m => m[1] === 'delay' ? 'Runs a function later, without holding up this script.' : 'Runs a function on the side, without holding up this script.'],
  [/^table\.insert\((.+?),\s*(.+)\)$/, m => `Adds ${v(m[2])} to the list ${v(m[1])}.`], [/^(\w+):(Fire\w+)\((.*)\)$/, m => `Sends a message through ${v(m[1])}${m[3] ? ` with ${v(m[3])}` : ''}.`], [/^(.+?):Destroy\(\)$/, m => `Deletes ${v(m[1])} for good.`], [/^(.+?)\.Parent\s*=\s*(.+)$/, m => `Puts ${v(m[1])} inside ${v(m[2])}.`],
  [/^(.+?)\s*\.\.=\s*(.+)$/, m => `Adds ${v(m[2])} to the end of the text ${v(m[1])}.`], [/^(.+?)\s*([+\-*/])=\s*(.+)$/, m => ({ '+': `Adds ${v(m[3])} to ${v(m[1])}.`, '-': `Takes ${v(m[3])} away from ${v(m[1])}.`, '*': `Multiplies ${v(m[1])} by ${v(m[3])}.`, '/': `Divides ${v(m[1])} by ${v(m[3])}.` })[m[2]]!], [/^([\w.\[\]"']+)\s*=\s*(.+)$/, m => `Changes ${v(m[1])} to ${v(m[2])}.`],
  [/^end\)/, () => 'Closes the function and the bracket that was opened with it.'], [/^end\b/, () => 'Closes the block above.'], [/^\}[,)]?$/, () => 'Closes the table.'], [/^([\w.:]+)\((.*)\)$/, m => `Calls ${v(m[1])}${m[2] ? ` with ${v(m[2])}` : ''}.`],
];
export const explainLines = (code: string) => code.split('\n').map((s, i) => ({ n: i + 1, s: s.trim() })).filter(l => l.s && l.s !== '--!strict').map(({ n, s }) => { const c = s.startsWith('--') ? s : s.replace(/\s+--(?!\[).*$/, ''); for (const [r, f] of LINES) { const m = r.exec(c); if (m) return { n, text: f(m) }; } return { n, text: '' }; }).filter(l => l.text);
