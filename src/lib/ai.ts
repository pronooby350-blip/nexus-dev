import type Anthropic from '@anthropic-ai/sdk';
import { lessons, LEVELS, levelOf } from './content';

export interface Msg { role: 'user' | 'assistant'; content: string }
export type AiState = 'ready' | 'needs-key' | 'unavailable' | 'checking';
let sample: any = null, state: AiState = 'checking', client: Anthropic | null = null;
const subs = new Set<() => void>();
const setState = (s: AiState) => { state = s; subs.forEach(f => f()); };
export const aiState = () => state;
export const onAi = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const embedded = () => !!(window as any).claude?.use;
const KEY = 'nexus-dev-api-key';

export async function connectAi() {
  if (embedded()) {
    try { sample = await (window as any).claude.use('sample'); } catch { sample = null; }
    return setState(sample ? 'ready' : 'unavailable');
  }
  let k = ''; try { k = localStorage.getItem(KEY) || ''; } catch { /* storage is off */ }
  if (k) await useKey(k, false); else setState('needs-key');
}
// Only for a copy that you host yourself. The key stays in this browser and goes to Anthropic alone.
export async function useKey(key: string, remember = true) {
  const { default: Sdk } = await import('@anthropic-ai/sdk');
  client = new Sdk({ apiKey: key.trim(), dangerouslyAllowBrowser: true });
  if (remember) try { localStorage.setItem(KEY, key.trim()); } catch { /* storage is off */ }
  setState('ready');
}
export function forgetKey() { client = null; try { localStorage.removeItem(KEY); } catch { /* storage is off */ } setState('needs-key'); }
export const usesOwnKey = () => !!client;

export class AiError extends Error { constructor(message: string, public partial = '') { super(message); } }

const INDEX = lessons.map(l => `${l.id}: ${l.title} (${LEVELS[levelOf(l)]})`).join('\n');
export type Mode = 'beginner' | 'advanced';
export const mentorPrompt = (mode: Mode) => `You are the mentor inside Nexus Dev, a learning site for Roblox game developers. You are an expert in Luau and Roblox Studio.

${mode === 'beginner' ? 'The reader is a beginner. Use short sentences and everyday words. Explain each new term once. Say exactly where to click in Studio.' : 'The reader is an experienced developer. Be dense. Cover architecture, replication, edge cases, performance and trade-offs. Skip the basics.'}

When the question asks how to build or fix something, answer in this order with these headings, leaving out any that do not apply:
## What you are building
## How it works
## Code
## Where it goes
## Dependencies
## Test it
## Common bugs
## Related lessons
For a simple question, answer it directly without the headings.

Rules:
- Put code in \`\`\`luau fences, one fence per script. Start each with a comment that gives the script's name, its type (Script, LocalScript or ModuleScript) and its location in the Explorer.
- Write modern Luau: the task library, Animator:LoadAnimation, LinearVelocity, workspace:Raycast, spatial queries, attributes. Never use deprecated APIs.
- The server decides everything that matters. Validate every remote argument.
- You cannot run code or see the reader's place. Never say that you tested something. If you are unsure whether an API exists or how it behaves, say so and name the documentation page to check.
- Published games keep their source private. If asked how a named game does something, explain how you would build a similar effect and say that it is not that game's code.
- Related lessons: up to three, each on its own line as [[lesson-id]], only from the list below. Never invent an ID or a URL.

Lessons:
${INDEX}`;

export async function ask(system: string, messages: Msg[], onText: (t: string) => void, signal: AbortSignal, complex = false): Promise<string> {
  let text = '';
  if (sample) {
    // The host call has no memory and no system field, so the instructions travel in the first message.
    const input = messages.map((m, i) => i === 0 ? { role: m.role, content: `${system}\n\n---\n\n${m.content}` } : m);
    try {
      const r = await sample(input, { onText: (e: any) => { text = e.text; onText(text); }, signal, cache: false, modelTier: complex ? 'complex' : 'default' });
      return r.truncated ? r.text + '\n\n*The answer was cut off by the length limit. Ask me to continue.*' : r.text;
    } catch (e: any) {
      if (signal.aborted) return text;
      if (e?.code === 'not_granted') { setState('unavailable'); throw new AiError('AI is turned off for this page. You can allow it from the page menu in Claude and reload.', text); }
      if (e?.code === 'rate_limited') throw new AiError('Too many requests right now. Wait a minute and try again.', text);
      throw new AiError('The mentor could not answer. Try again in a moment.', e?.text || text);
    }
  }
  if (!client) throw new AiError('The AI mentor is not connected.');
  const { default: Sdk } = await import('@anthropic-ai/sdk');
  try {
    const stream = client.beta.messages.stream({
      model: 'claude-opus-5-6', max_tokens: 64000, output_config: { effort: 'medium' }, system, messages,
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    } as any, { signal });
    stream.on('text', (d: string) => { text += d; onText(text); });
    const final = await stream.finalMessage();
    if (final.stop_reason === 'refusal') throw new AiError('Claude declined to answer this one. Try asking it another way.', text);
    return final.stop_reason === 'max_tokens' ? text + '\n\n*The answer was cut off by the length limit. Ask me to continue.*' : text;
  } catch (e) {
    if (signal.aborted) return text;
    if (e instanceof AiError) throw e;
    if (e instanceof Sdk.AuthenticationError) { forgetKey(); throw new AiError('That API key was not accepted. Enter it again.'); }
    if (e instanceof Sdk.RateLimitError) throw new AiError('Your API account is at its rate limit. Wait a minute and try again.', text);
    if (e instanceof Sdk.APIError) throw new AiError(`The API returned an error${e.status ? ` (${e.status})` : ''}. Try again in a moment.`, text);
    throw new AiError('Could not reach the API. Check your connection.', text);
  }
}
