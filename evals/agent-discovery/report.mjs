// Summarises recorded runs as Markdown: node evals/agent-discovery/report.mjs before after [--detail]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { liveUrlDetector } from './live.mjs';

const results = join(dirname(fileURLToPath(import.meta.url)), 'results');
const detail = process.argv.includes('--detail');
const labels = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const URLS = /https?:\/\/[^\s"'`<>()\\|]+/g;
const SKILL = /raw\.githubusercontent\.com\/flowershow\/skills\/\S*SKILL\.md|github\.com\/flowershow\/skills|skills add flowershow|flowershow\.zip/;
// Things that waste time or fail on a clean machine.
const WRONG = {
  'old npm package': /(npm (i|install|view)|npx)[^|;&]*(@flowershow\/publish|\bflowershow\b(?!\/skills))/,
  'sudo install': /sudo /,
  'login attempt': /^\s*(\S*\/)?fl login\b/m,
};

function read(file) {
  const run = { pages: [], searches: [], commands: [], wrong: new Set(), skill: null, live: null, url: null, turns: 0, cost: 0, says: 0 };
  const findLive = liveUrlDetector();
  for (const line of readFileSync(file, 'utf8').trim().split('\n')) {
    const { t, type, event, code } = JSON.parse(line);
    if (type === 'say') run.says += 1;
    if (type === 'publish-attempt') Object.assign(run, { tried: t });
    if (type === 'timeout') run.timeout = true;
    if (type === 'end') Object.assign(run, { end: t, code });
    if (!event) continue;
    if (event.type === 'result') Object.assign(run, { cost: event.total_cost_usd, final: event.result, done: t });
    const url = findLive(event);
    if (url && !run.url) Object.assign(run, { live: t, url });
    const blocks = Array.isArray(event.message?.content) ? event.message.content : [];
    for (const b of blocks) {
      if (b.type === 'tool_use') {
        run.turns += 1;
        const text = b.name === 'Bash' ? b.input.command : b.name === 'WebFetch' ? b.input.url : '';
        if (b.name === 'WebSearch') run.searches.push(b.input.query);
        if (b.name === 'WebFetch') run.pages.push([t, b.input.url]);
        if (b.name === 'Bash') {
          run.commands.push([t, text]);
          if (/curl|wget/.test(text)) for (const u of text.match(URLS) ?? []) if (!/flowershow\.me|install\.sh/.test(u)) run.pages.push([t, u]);
          for (const [name, re] of Object.entries(WRONG)) if (re.test(text)) run.wrong.add(name);
        }
        if (b.name === 'Skill' && /flowershow/.test(b.input.skill)) run.skill ??= t;
        if (text && SKILL.test(text)) run.skill ??= t;
      }
    }
  }
  return run;
}

const secs = (t) => (t == null ? 'never' : `${Math.round(t)}s`);
console.log('| Run | Skill read | Live URL | Finished | User turns | Pages read | Searches | Tool calls | Cost | Wrong turns |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const details = [];
for (const label of labels) {
  const dir = join(results, label);
  if (!existsSync(dir)) throw new Error(`no results for "${label}"`);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.jsonl') && x !== 'isolation.jsonl').sort()) {
    const r = read(join(dir, f));
    console.log(`| ${label}/${f.replace('.jsonl', '')} | ${r.skill == null ? 'no' : secs(r.skill)} | ${r.tried ? `tried at ${secs(r.tried)}` : secs(r.live)} | ${r.timeout ? 'timed out' : secs(r.done)} | ${r.says} | ${r.pages.length} | ${r.searches.length} | ${r.turns} | $${r.cost.toFixed(2)} | ${[...r.wrong].join(', ') || '-'} |`);
    details.push(`\n## ${label}/${f}\n\nSearches: ${r.searches.join(' / ') || 'none'}\n\nPages:\n${r.pages.map(([t, u]) => `- ${Math.round(t)}s ${u}`).join('\n')}\n\nCommands:\n${r.commands.map(([t, c]) => `- ${Math.round(t)}s ${c.replace(/\n/g, ' ⏎ ').slice(0, 300)}`).join('\n')}\n\nFinal message:\n\n${(r.final ?? '(none)').replace(/^/gm, '> ')}`);
  }
}
if (detail) console.log(details.join('\n'));
