// A small tokenizer for display only. Nothing here runs Luau.
export type Tok = [cls: string, text: string];
const KW = new Set('and break do else elseif end false for function if in local nil not or repeat return then true until while continue type export'.split(' '));
const GL = new Set('game workspace script task math table string Instance Vector3 Vector2 CFrame Color3 UDim2 UDim Enum TweenInfo NumberSequence ColorSequence NumberRange NumberSequenceKeypoint ColorSequenceKeypoint RaycastParams OverlapParams Random os print warn error assert pcall xpcall require typeof type tostring tonumber setmetatable getmetatable pairs ipairs next select self debug coroutine utf8 buffer'.split(' '));
const RE = /(--\[\[[\s\S]*?\]\]|--[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_.]*(?:e[+-]?\d+)?\b)|([A-Za-z_]\w*)|(\s+|[^\w\s])/g;
export function tokenize(code: string): Tok[][] {
  const lines: Tok[][] = [[]]; let prev = '';
  for (const m of code.matchAll(RE)) {
    let c = '';
    if (m[1]) c = 'c'; else if (m[2]) c = 's'; else if (m[3]) c = 'n';
    else if (m[4]) { const after = code[m.index! + m[4].length]; c = KW.has(m[4]) && prev !== '.' ? 'k' : prev === '.' || prev === ':' ? (after === '(' ? 'f' : 'p') : after === '(' && !GL.has(m[4]) ? 'f' : GL.has(m[4]) ? 'g' : ''; }
    m[0].split('\n').forEach((t, i) => { if (i) lines.push([]); if (t) lines[lines.length - 1].push([c, t]); });
    if (m[0].trim()) prev = m[0];
  }
  return lines;
}

export interface Finding { line: number; tone: 'warn' | 'bad'; title: string; text: string; lesson?: string }
const RULES: [RegExp, Omit<Finding, 'line'>][] = [
  [/(?<![.:\w])wait\s*\(/, { tone: 'warn', title: 'Old wait()', text: 'Use task.wait(). It resumes more precisely and is not throttled.', lesson: 'luau-loops' }],
  [/(?<![.:\w])(spawn|delay)\s*\(/, { tone: 'warn', title: 'Old spawn() or delay()', text: 'Use task.spawn() or task.delay(). The old versions can start late.', lesson: 'luau-performance' }],
  [/(?<![.:\w])tick\s*\(/, { tone: 'warn', title: 'tick()', text: 'Use os.clock() to measure time, or workspace:GetServerTimeNow() to share it between machines.', lesson: 'combat-cooldowns' }],
  [/["'](BodyVelocity|BodyPosition|BodyGyro|BodyForce|BodyAngularVelocity)["']/, { tone: 'warn', title: 'Legacy body mover', text: 'Use LinearVelocity, AlignPosition or AlignOrientation in new work.', lesson: 'movement-dash' }],
  [/[Hh]umanoid:LoadAnimation/, { tone: 'warn', title: 'Humanoid:LoadAnimation', text: 'Deprecated. Load through the Animator inside the Humanoid.', lesson: 'anim-tracks' }],
  [/:LoadCharacter\s*\(/, { tone: 'warn', title: 'LoadCharacter', text: 'Deprecated. Use LoadCharacterAsync.', lesson: 'systems-spawn' }],
  [/Instance\.new\(\s*["']\w+["']\s*,/, { tone: 'warn', title: 'Parent as second argument', text: 'Set the properties first and Parent last. Otherwise each later change replicates separately.', lesson: 'luau-performance' }],
  [/Ray\.new|FindPartOnRay/, { tone: 'warn', title: 'Old raycast', text: 'Use workspace:Raycast() with RaycastParams.', lesson: 'movement-raycast' }],
  [/loadstring\s*\(/, { tone: 'bad', title: 'loadstring', text: 'Runs text as code. If players can influence that text, they control your server.', lesson: 'luau-security' }],
  [/require\s*\(\s*\d{5,}\s*\)/, { tone: 'bad', title: 'Require by ID', text: 'Runs a module from someone else that they may change later. Copy it into your place and read it first.', lesson: 'luau-security' }],
  [/(?<![\w.])_G\./, { tone: 'warn', title: 'Shared through _G', text: 'Any script can overwrite it and load order matters. Use a ModuleScript.', lesson: 'luau-modules' }],
];
export function quickChecks(code: string): Finding[] {
  const out: Finding[] = []; const lines = code.split('\n').map(l => l.replace(/--.*$/, ''));
  lines.forEach((l, i) => { for (const [re, f] of RULES) if (re.test(l)) out.push({ ...f, line: i + 1 }); });
  lines.forEach((l, i) => {
    if (/while\s+(true|task\.wait\(\))\s+do/.test(l)) {
      const body = lines.slice(i, i + 40).join('\n');
      if (!/wait|:Wait\(|WaitForChild|yield/.test(body)) out.push({ line: i + 1, tone: 'bad', title: 'Loop without a pause', text: 'A while loop that never waits freezes the game. Add task.wait().', lesson: 'luau-loops' });
    }
    if (/OnServerEvent:Connect\(\s*function\s*\(\s*(\w+)[^)]*\b(damage|amount|price|coins|reward|cost)\b/i.test(l)) out.push({ line: i + 1, tone: 'bad', title: 'The client sends a value that matters', text: 'An exploiter can send any number. Let the client ask, and work the amount out on the server.', lesson: 'luau-security' });
    if (/(?:local\s+)?\w+\s*=\s*\w*\.?Humanoid\b/.test(l) && /Character\.Humanoid/.test(l)) out.push({ line: i + 1, tone: 'warn', title: 'Character may not exist yet', text: 'Wait for CharacterAdded, and use FindFirstChildOfClass or WaitForChild.', lesson: 'luau-debugging' });
  });
  if (/\.Touched:Connect/.test(code) && /TakeDamage|Health/.test(code)) out.push({ line: lines.findIndex(l => /\.Touched:Connect/.test(l)) + 1, tone: 'warn', title: 'Touched used for damage', text: 'Touched misses fast parts and fires many times. A spatial query gives one clean answer per swing.', lesson: 'combat-hitbox' });
  const opens = (code.replace(/--.*$/gm, '').replace(/"[^"\n]*"|'[^'\n]*'/g, '').match(/(?<![\w.])(function|do|then|repeat)\b/g) || []).length - (code.replace(/--.*$/gm, '').match(/\belseif\b/g) || []).length;
  const ends = (code.replace(/--.*$/gm, '').replace(/"[^"\n]*"|'[^'\n]*'/g, '').match(/(?<![\w.])(end|until)\b/g) || []).length;
  const inlineIf = (code.match(/=\s*if\b|return if\b|[(,]\s*if\b/g) || []).length;
  if (opens - inlineIf !== ends && opens !== ends) out.push({ line: lines.length, tone: 'warn', title: 'Blocks may not balance', text: `Counted ${opens - inlineIf} block starts and ${ends} ends. Look for a missing or extra end.`, lesson: 'luau-functions' });
  return out.sort((a, b) => a.line - b.line);
}
