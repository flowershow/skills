/**
 * Finds the first live URL a run produced. Feed it every stream event; it returns the URL when a shell
 * command (never a fetched docs page, which quotes the same message) reports a successful publish.
 */
export function liveUrlDetector() {
  const shell = new Set();
  return (event) => {
    const blocks = Array.isArray(event.message?.content) ? event.message.content : [];
    for (const b of blocks) {
      if (b.type === 'tool_use' && b.name === 'Bash') shell.add(b.id);
      if (b.type !== 'tool_result' || !shell.has(b.tool_use_id)) continue;
      const text = typeof b.content === 'string' ? b.content : (b.content ?? []).map((c) => c.text ?? '').join('\n');
      const url = text.match(/(?:Published[^\n]*|Live at[^\n]*|"url": ?")(https:\/\/[a-z0-9-]+\.flowershow\.me)\b/i)?.[1];
      // k3x9q2mf is the example in the CLI docs, which agents may read with curl.
      if (url && !/k3x9q2mf/.test(url)) return url;
    }
    return null;
  };
}

/** The shell command in this event that would publish with `fl`, if any (not install, login, --help…). */
export function publishCommand(event) {
  const blocks = Array.isArray(event.message?.content) ? event.message.content : [];
  const isPublish = /(?:^|[\s/"'])(?:fl|flowershow)["']?\s+(?!login|whoami|list|settings|delete|logout|annotations|help|--version|--help|-v\b|-h\b)[^\n;&|]*(?:--anon|--yes|--name|\.\/|\s\.|^\.)/m;
  // Heredocs are files being written, which may quote a publish command.
  return blocks
    .filter((b) => b.type === 'tool_use' && b.name === 'Bash')
    .map((b) => b.input.command)
    .find((c) => isPublish.test(c.replace(/<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\s*\1\b/g, '')) || /\bfl["']?\s+\.(\s|$)/m.test(c));
}
