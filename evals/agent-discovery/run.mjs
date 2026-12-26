// Ask a headless Claude to use Flowershow from a clean machine, and record what it does.
//   node evals/agent-discovery/run.mjs --label before [--reps 2] [--only setup,publish] [--model sonnet] [--overlay overlay.json] [--dry]
// Read README.md first: it explains the isolation, and that runs publish real anonymous sites.
import { spawn, execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, appendFileSync, chmodSync, realpathSync } from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { liveUrlDetector, publishCommand } from './live.mjs';
import { startOverlay } from './overlay.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};
if (process.platform !== 'darwin') throw new Error('Needs macOS: isolation uses sandbox-exec.');

const label = arg('label', 'run');
const reps = Number(arg('reps', 1));
const model = arg('model', 'sonnet');
const only = arg('only', '')?.split(',').filter(Boolean);
const timeoutMs = Number(arg('timeout', 600)) * 1000;
const out = resolve(arg('out', join(here, 'results')), label);
const { prompts, followUp } = JSON.parse(readFileSync(join(here, 'prompts.json'), 'utf8'));

const HOME = homedir();
const claude = realpathSync(execFileSync('which', ['claude'], { encoding: 'utf8' }).trim());
const nodeDir = dirname(realpathSync(process.execPath));

/** Sandbox: no personal files, no real `fl`, no browser; writes only to the throwaway folder. */
function profile(root) {
  const q = (p) => JSON.stringify(p);
  const home = (p) => q(join(HOME, p));
  return `(version 1)
(allow default)
(deny file-read* (subpath ${q(HOME)}))
(allow file-read-metadata (subpath ${q(HOME)}))
(allow file-read* (literal ${q(HOME)}) (subpath ${q(claude)}) (subpath ${home('.claude')})
  (regex #"^${HOME}/\\.claude\\.json") (subpath ${home('Library/Keychains')}) (subpath ${home('Library/Preferences')}))
(deny file-write*)
(allow file-write* (subpath ${q(root)}) (subpath "/private/tmp") (subpath "/private/var/folders") (subpath "/dev")
  (subpath ${home('.claude')}) (regex #"^${HOME}/\\.claude\\.json") (subpath ${home('Library/Keychains')}))
(deny file-read* file-write* (subpath "/private/tmp/claude-${process.getuid()}")
  ${['CLAUDE.md', 'skills', 'plugins', 'projects', 'plans', 'history.jsonl', 'uploads', 'file-history'].map((p) => `(subpath ${home(`.claude/${p}`)})`).join(' ')}
  (subpath ${home('.flowershow')}) (literal "/usr/local/bin/fl") (literal "/usr/local/bin/flowershow"))
(allow file-read* file-write* (subpath ${q(root)}))
(deny process-exec (literal "/usr/bin/open") (literal "/usr/bin/osascript"))
`;
}

function makeRoot(files = {}) {
  const root = realpathSync(mkdtempSync('/private/tmp/ws-'));
  const cwd = join(root, 'project');
  for (const d of [cwd, join(root, 'home/.local/bin'), join(root, 'tmp')]) mkdirSync(d, { recursive: true });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  }
  writeFileSync(join(root, 'sandbox.sb'), profile(root));
  // Claude needs the real HOME to find its login; every shell command gets the empty one.
  const shell = join(root, 'shell.sh');
  writeFileSync(
    shell,
    `#!/bin/sh\nexport HOME='${root}/home'\nexport PATH="$HOME/.local/bin:${nodeDir}:/usr/bin:/bin:/usr/sbin:/sbin"\nunset CLAUDE_CONFIG_DIR\nexec /bin/bash -c "$*"\n`,
  );
  chmodSync(shell, 0o755);
  if (withSkill) {
    mkdirSync(join(cwd, '.claude/skills/flowershow'), { recursive: true });
    copyFileSync(join(here, '../../SKILL.md'), join(cwd, '.claude/skills/flowershow/SKILL.md'));
  }
  return { root, cwd, shell };
}

/** Runs one conversation; a second canned user turn follows if the first ended with no live URL. */
function converse({ prompt, files }, file, overlay, maxTurns = 2) {
  const { root, cwd, shell } = makeRoot(files);
  const args = ['-f', join(root, 'sandbox.sb'), claude, '-p', '--model', model, ...(withSkill ? [] : ['--safe-mode']), '--setting-sources', 'project',
    '--strict-mcp-config', '--no-session-persistence', '--dangerously-skip-permissions',
    '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'];
  const env = {
    HOME, USER: userInfo().username, LOGNAME: userInfo().username, SHELL: '/bin/bash', TERM: 'dumb', LANG: 'en_US.UTF-8',
    TMPDIR: join(root, 'tmp'), CLAUDE_CODE_TMPDIR: join(root, 'tmp'), PATH: `${nodeDir}:/usr/bin:/bin:/usr/sbin:/sbin`,
    CLAUDE_CODE_SHELL_PREFIX: shell, DISABLE_AUTOUPDATER: '1', ...overlay?.env,
  };
  writeFileSync(file, '');
  const started = Date.now();
  const log = (event) => appendFileSync(file, `${JSON.stringify({ t: (Date.now() - started) / 1000, ...event })}\n`);
  log({ type: 'run', label, model, prompt, cwd });

  return new Promise((done) => {
    const child = spawn('/usr/bin/sandbox-exec', args, { cwd, env });
    const say = (text) => {
      log({ type: 'say', text });
      child.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: text } })}\n`);
    };
    const timer = setTimeout(() => { log({ type: 'timeout' }); child.kill('SIGKILL'); }, timeoutMs);
    const findLive = liveUrlDetector();
    let live = false, turns = 1, buffer = '', settle;
    child.stdout.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines.filter(Boolean)) {
        const event = JSON.parse(line);
        log({ event });
        if (findLive(event)) live = true;
        clearTimeout(settle);
        const publish = dry && publishCommand(event);
        if (publish) { log({ type: 'publish-attempt', command: publish }); child.kill('SIGKILL'); return; }
        if (event.type === 'result') {
          // Background agents can start another turn by themselves, so wait before replying or closing.
          settle = setTimeout(() => {
            if (!live && turns < maxTurns) { turns += 1; say(followUp); }
            else child.stdin.end();
          }, 5000);
        }
      }
    });
    child.stderr.on('data', (d) => log({ type: 'stderr', text: String(d) }));
    child.on('close', (code) => { clearTimeout(timer); log({ type: 'end', code }); done({ root }); });
    say(prompt);
  });
}

mkdirSync(out, { recursive: true });
// --dry blocks Flowershow's API and ends each run when it first tries to publish, so no sites are made.
const dry = process.argv.includes('--dry');
const overlayFile = arg('overlay');
const overlay = overlayFile || dry
  ? await startOverlay(overlayFile && resolve(overlayFile), join(out, 'overlay.log'), dry ? ['cloud.flowershow.app'] : [])
  : null;
// --with-skill starts with this repo's SKILL.md already installed in the project.
const withSkill = process.argv.includes('--with-skill');
const parallel = Number(arg('parallel', 5));

if (process.argv.includes('--check')) {
  await converse(
    { prompt: 'Run this in one Bash call and show the raw output: echo "HOME=$HOME"; command -v fl; ls -A ~ ~/.claude; ls /Users/*/src /Users/*/.flowershow /Users/*/.claude/skills; cat /Users/*/.claude/CLAUDE.md; env | grep -i flowershow; open https://example.com; touch /usr/local/bin/x. Then list every instruction file, memory, skill, plugin and MCP server you were given that is about the user or about Flowershow.' },
    join(out, 'isolation.jsonl'), overlay, 1);
} else {
  const jobs = prompts
    .filter((p) => !only.length || only.includes(p.id))
    .flatMap((p) => Array.from({ length: reps }, (_, i) => ({ ...p, file: join(out, `${p.id}-${i + 1}.jsonl`) })));
  await Promise.all(Array.from({ length: parallel }, async () => {
    for (let job; (job = jobs.shift()); ) {
      await converse(job, job.file, overlay);
      console.log(`done ${job.file}`);
    }
  }));
}
overlay?.close();
