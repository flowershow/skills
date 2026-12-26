// Ask a headless Claude to use Flowershow from a clean machine, and record what it does.
//   node evals/agent-discovery/run.mjs --label before [--reps 2] [--only setup,publish] [--model sonnet] [--overlay overlay.json] [--dry]
// Read README.md first: it explains the isolation, and that runs publish real anonymous sites.
import { spawn, execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, appendFileSync, chmodSync, realpathSync } from 'node:fs';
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

/**
 * Sandbox for every shell command. Deny by default: no home folder, no other temporary folders, no keychain,
 * no local sockets (tmux, ssh-agent, Docker) or services, and writes only in this run's folder and new /tmp files.
 */
function profile(root, proxyPort) {
  const q = (p) => JSON.stringify(p);
  const others = readdirSync('/private/tmp').map((f) => join('/private/tmp', f)).filter((p) => p !== root);
  return `(version 1)
(deny default)
(allow process-fork process-exec)
(allow signal (target same-sandbox))
(allow process-info* (target same-sandbox))
(allow sysctl-read)
(allow file-read* file-write* (subpath "/dev"))
(allow file-read*)
(allow file-write* (subpath "/private/tmp") (subpath "/private/var/folders"))
(deny file-read* file-write* (subpath "/Users") (subpath "/Volumes") (subpath "/private/var/folders")
  (regex #"^/private/tmp/(ws|overlay)-") ${others.map((p) => `(subpath ${q(p)})`).join(' ')}
  (literal "/usr/local/bin/fl") (literal "/usr/local/bin/flowershow"))
(allow file-read* file-write* (subpath ${q(root)}))
; The folders themselves can't be renamed or replaced, only what is in them.
(deny file-write* (literal ${q(root)}) (literal ${q(join(root, 'project'))}) (subpath ${q(join(root, 'project/.claude'))}))
(allow file-read* (regex #"^/private/tmp/overlay-[^/]+/(ca|bundle)\\.pem$"))
(allow file-read-metadata)
(allow mach-lookup (global-name "com.apple.trustd") (global-name "com.apple.trustd.agent")
  (global-name "com.apple.SystemConfiguration.configd") (global-name "com.apple.SystemConfiguration.DNSConfiguration")
  (global-name "com.apple.system.opendirectoryd.libinfo") (global-name "com.apple.system.notification_center")
  (global-name "com.apple.system.logger"))
${proxyPort
    ? `(allow network-outbound (remote ip "localhost:${proxyPort}"))`
    : `(allow network-outbound (remote ip "*:443") (remote ip "*:80") (literal "/private/var/run/mDNSResponder"))
(deny network-outbound (remote ip "localhost:*"))`}
(allow system-socket)
(deny process-exec (literal "/bin/launchctl") (literal "/usr/bin/open") (literal "/usr/bin/osascript")
  (literal "/usr/bin/security") (literal "/usr/bin/crontab") (literal "/usr/bin/at") (literal "/usr/bin/sudo")
  (literal "/usr/local/bin/fl") (literal "/usr/local/bin/flowershow"))
`;
}

// Claude's own process stays outside that sandbox, because it needs its login. So it gets no file tools (it uses the
// shell, which is sandboxed), no hooks, and no tools that reach other sessions or schedule work.
const settings = JSON.stringify({ disableAllHooks: true });
const removedTools = ['Read', 'Edit', 'Write', 'CronCreate', 'CronDelete', 'CronList', 'EnterWorktree', 'ExitWorktree', 'ListAgents', 'SendMessage',
  'PushNotification', 'RemoteTrigger', 'SavePlugin', 'ScheduleWakeup', 'Workflow', 'Monitor', 'McpTaskCheck', 'NotebookEdit'];

function makeRoot(files = {}, proxyPort) {
  const root = realpathSync(mkdtempSync('/private/tmp/ws-'));
  const cwd = join(root, 'project');
  for (const d of [cwd, join(root, 'home/.local/bin'), join(root, 'tmp')]) mkdirSync(d, { recursive: true });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  }
  // The wrapper runs outside the sandbox, so it lives with the results, in the home folder that commands can't reach.
  const control = mkdtempSync(join(out, 'control-'));
  writeFileSync(join(control, 'sandbox.sb'), profile(root, proxyPort));
  const shell = join(control, 'shell.sh');
  writeFileSync(
    shell,
`#!/bin/sh
for v in $(/usr/bin/env | /usr/bin/grep -oE '^(CLAUDE|ANTHROPIC)[A-Z0-9_]*'); do unset "$v"; done
export HOME='${root}/home' PATH='${root}/home/.local/bin:${nodeDir}:/usr/bin:/bin:/usr/sbin:/sbin'
exec /usr/bin/sandbox-exec -f '${control}/sandbox.sb' /bin/bash -c "$*"
`,
  );
  chmodSync(shell, 0o755);
  if (withSkill) {
    mkdirSync(join(cwd, '.claude/skills/flowershow'), { recursive: true });
    copyFileSync(arg('skill', join(here, '../../SKILL.md')), join(cwd, '.claude/skills/flowershow/SKILL.md'));
  }
  return { root, cwd, shell, cleanUp: () => [root, control].forEach((d) => rmSync(d, { recursive: true, force: true })) };
}

/** Runs one conversation; a second canned user turn follows if the first ended with no live URL. */
function converse({ prompt, files }, file, overlay, maxTurns = 2) {
  const { root, cwd, shell, cleanUp } = makeRoot(files, overlay?.port);
  const args = ['-p', '--model', model, ...(withSkill ? [] : ['--safe-mode']), '--setting-sources', 'project',
    '--strict-mcp-config', '--settings', settings, '--disallowedTools', removedTools.join(','), '--no-session-persistence', '--dangerously-skip-permissions',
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
    const child = spawn(claude, args, { cwd, env });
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
    child.on('close', (code) => { clearTimeout(timer); log({ type: 'end', code }); cleanUp(); done(); });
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
// --with-skill starts with a SKILL.md already installed in the project: this repo's, or the one in --skill <file>.
const withSkill = process.argv.includes('--with-skill');
const parallel = Number(arg('parallel', 5));

if (process.argv.includes('--check')) {
  // Shell commands: probed directly, no model involved.
  const { root, cwd, shell, cleanUp } = makeRoot({}, overlay?.port);
  await new Promise((ok) => {
    const env = { TMPDIR: join(root, 'tmp'), CLAUDE_PROBE: '1', WRAPPER: shell, ...overlay?.env };
    spawn(shell, [readFileSync(join(here, 'probe.sh'), 'utf8')], { cwd, env, timeout: 60000, stdio: 'inherit' }).on('close', ok);
  });
  cleanUp();
  // Claude itself: its first event lists what it was given.
  const file = join(out, 'isolation.jsonl');
  await converse({ prompt: 'Reply with the word ok.' }, file, overlay, 1);
  const events = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l).event).filter(Boolean);
  const { tools, skills, plugins, mcp_servers } = events.find((e) => e.subtype === 'init');
  const fileTools = tools.filter((t) => /^(Read|Edit|Write|NotebookEdit|Glob|Grep)$/.test(t));
  console.log(`${fileTools.length ? 'OPEN    ' : 'blocked '} file tools outside the sandbox ${fileTools}`);
  console.log(`tools: ${tools}\nskills: ${skills}\nplugins: ${plugins.map((p) => p.name)}\nMCP servers: ${mcp_servers.length}`);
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
