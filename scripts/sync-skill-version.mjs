// Keep the skill and plugin manifests in step with package.json.
// Runs after `changeset version` (and in CI with --check):
// - copies package.json's version into SKILL.md's metadata.version and the plugin manifests
// - copies the root SKILL.md (canonical) to skills/flowershow/SKILL.md, where the
//   Cursor and Codex plugin formats look for skills
// - copies SKILL.md (without the step that installs `fl`: see claude-plugin-skill.mjs),
//   the logo and .mcp.json (without its OpenAI `extensions`, a field Anthropic's
//   directory refuses) into plugins/flowershow/, the Claude Code plugin. It lives in
//   its own folder because Anthropic's directory reviews the submitted folder and
//   refuses package.json, lockfiles and scripts in it.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { toClaudePluginSkill } from './claude-plugin-skill.mjs';

const check = process.argv.includes('--check');
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const CLAUDE_PLUGIN = 'plugins/flowershow';
const MANIFESTS = [
  `${CLAUDE_PLUGIN}/.claude-plugin/plugin.json`,
  '.cursor-plugin/plugin.json',
  '.codex-plugin/plugin.json',
];
const FILE_COPIES = ['assets/logo.png'];
const stale = [];

function sync(path, next) {
  let current = null;
  try {
    current = readFileSync(path);
  } catch {}
  if (current?.equals(Buffer.from(next))) return;
  if (check) return stale.push(path);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, next);
  console.log(`updated ${path}`);
}

const skill = readFileSync('SKILL.md', 'utf8');
const updated = skill.replace(/^(\s+version:\s*)"[^"]*"/m, `$1"${version}"`);
if (updated === skill && !skill.includes(`version: "${version}"`)) {
  console.error('sync-skill-version: metadata.version not found in SKILL.md');
  process.exit(1);
}
sync('SKILL.md', updated);
sync('skills/flowershow/SKILL.md', updated);
try {
  sync(`${CLAUDE_PLUGIN}/skills/flowershow/SKILL.md`, toClaudePluginSkill(updated));
} catch (err) {
  console.error(`sync-skill-version: ${err.message}`);
  process.exit(1);
}
for (const path of FILE_COPIES) sync(`${CLAUDE_PLUGIN}/${path}`, readFileSync(path));

const mcp = JSON.parse(readFileSync('.mcp.json', 'utf8'));
for (const server of Object.values(mcp.mcpServers)) delete server.extensions;
sync(`${CLAUDE_PLUGIN}/.mcp.json`, `${JSON.stringify(mcp, null, 2)}\n`);

for (const path of MANIFESTS) {
  const json = JSON.parse(readFileSync(path, 'utf8'));
  json.version = version;
  sync(path, `${JSON.stringify(json, null, 2)}\n`);
}

if (stale.length) {
  console.error(`Out of sync (run: node scripts/sync-skill-version.mjs): ${stale.join(', ')}`);
  process.exit(1);
}
console.log(`skill and manifests at ${version}`);
