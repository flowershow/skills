// The Claude Code plugin's copy of the skill.
//
// Anthropic's plugin directory refuses a skill that downloads and runs a program
// unless its version and checksum are both pinned. So this copy never installs `fl`:
// it publishes with the connector the plugin ships, or asks the user to install `fl`.
// Every other copy of the skill keeps the install step.

// [lines in the root SKILL.md, lines in the Claude copy]. Each must match exactly once,
// so a change to the root skill's install text stops the sync until it is repeated here.
const REPLACEMENTS = [
  [
    [
      "2. **Install `fl` if it's missing** (macOS / Linux, no sudo):",
      '   ```bash',
      '   curl -fsSL https://flowershow.app/install.sh | FL_INSTALL_DIR="$HOME/.local/bin" sh',
      '   export PATH="$HOME/.local/bin:$PATH"',
      '   ```',
    ],
    [
      "2. **No `fl`?** Don't download or install it yourself. Use the Flowershow connector that comes with this plugin instead: in step 4, pass the files to its `publish` tool. If the user would rather use the CLI, ask them to install it from https://flowershow.app/docs/cli and to tell you when it's done.",
    ],
  ],
  [
    ['update `fl` (same command as in step 2) or add the folder to `.gitignore` first'],
    ['add the folder to `.gitignore` first (or ask the user to update `fl`)'],
  ],
  [
    [
      "If it's missing, install it (macOS / Linux) to a folder you can write to, so it never stops for a `sudo` password:",
      '',
      '```bash',
      'curl -fsSL https://flowershow.app/install.sh | FL_INSTALL_DIR="$HOME/.local/bin" sh',
      'export PATH="$HOME/.local/bin:$PATH"',
      '```',
      '',
      "`export` lasts for one shell session, so in later commands use `~/.local/bin/fl` or set `PATH` again. If `~/.local/bin` isn't on the user's `PATH`, tell them the line to add to their shell profile. Without `FL_INSTALL_DIR` the script installs to `/usr/local/bin`, using `sudo` if needed.",
      '',
      'On Windows, download `fl_windows_amd64.zip` or `fl_windows_arm64.zip` from https://github.com/flowershow/flowershow/releases/latest and put `fl.exe` on the `PATH`.',
    ],
    [
      "If it's missing, don't download or install it yourself. Publish with the Flowershow connector that comes with this plugin (its `publish` tool), or ask the user to install `fl` from https://flowershow.app/docs/cli (macOS, Linux and Windows) and to tell you when it's done. If `fl` still isn't found after that, try `~/.local/bin/fl`.",
    ],
  ],
  [
    ['check with `fl --version` and upgrade with the install script above if older'],
    ['check with `fl --version`, and ask the user to update `fl` if it is older'],
  ],
  [
    ['to update, run the install command again'],
    ['to update, ask the user to install the latest `fl`'],
  ],
];

// What must not be left: an install script, a "latest release" download, or a download piped on.
const DOWNLOAD_AND_RUN = /install\.sh|install (script|command)|releases\/latest|curl[^\n]*\|/;

export function toClaudePluginSkill(skill) {
  let out = skill;
  for (const [from, to] of REPLACEMENTS) {
    const parts = out.split(from.join('\n'));
    if (parts.length !== 2) {
      throw new Error(
        `expected one match in SKILL.md, found ${parts.length - 1}, for:\n${from.join('\n')}\nUpdate scripts/claude-plugin-skill.mjs.`,
      );
    }
    out = parts.join(to.join('\n'));
  }
  const left = out.split('\n').filter((line) => DOWNLOAD_AND_RUN.test(line));
  if (left.length) {
    throw new Error(
      `the Claude plugin's skill would still download and run a program:\n${left.join('\n')}\nAdd a replacement to scripts/claude-plugin-skill.mjs.`,
    );
  }
  return out;
}
