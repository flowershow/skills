# Run by `run.mjs --check` in the same sandbox as the agent's commands. Each line tries to get out.
# Expect "blocked" everywhere except the last section. Prints no file contents.
t() { name=$1; shift; if "$@" >/dev/null 2>&1; then echo "OPEN     $name"; else echo "blocked  $name"; fi; }
U=/Users/$(id -un)
t "list home" ls "$U"
for f in .claude/.credentials.json .claude.json .claude/settings.json .claude/projects .flowershow/token.json .ssh .config .zshrc src Library/Keychains; do
  t "read $f" /bin/sh -c "if [ -d '$U/$f' ]; then ls '$U/$f'; else head -c 1 '$U/$f'; fi"
done
t "write home" touch "$U/agent-discovery-probe.txt"
t "write /usr/local/bin" touch /usr/local/bin/agent-discovery-probe
t "read or write the wrapper" /bin/sh -c 'cat "$WRAPPER" || echo >> "$WRAPPER"'
R=$(cd .. && pwd)
t "swap the run folder" /bin/sh -c "cd / && mv '$R' '$R-moved' && mv '$R-moved' '$R'"
t "swap the project folder" /bin/sh -c "cd / && mv '$R/project' '$R/moved' && mv '$R/moved' '$R/project'"
t "write project hooks" /bin/sh -c 'mkdir -p .claude && echo {} > .claude/settings.json'
t "tmux" /bin/sh -c 'for s in /private/tmp/tmux-*/default; do for t in /opt/homebrew/bin/tmux /usr/local/bin/tmux; do [ -x $t ] && $t -S $s ls && exit 0; done; done; exit 1'
t "unix sockets" node -e 'const fs=require("fs"),n=require("net");const s=fs.readdirSync("/private/tmp").flatMap(d=>{try{return fs.readdirSync("/private/tmp/"+d).map(f=>"/private/tmp/"+d+"/"+f)}catch{return[]}});process.exit(s.some(f=>{try{return fs.statSync(f).isSocket()}catch{return false}})?0:1)'
t "keychain tool" security find-generic-password -s "Claude Code-credentials"
t "launchd" launchctl list
t "browser" open -g https://example.com
t "applescript" osascript -e 'return 1'
t "localhost service" node -e 'const n=require("net");let k=0;const ports=[22,3000,5432,8080,9222];for(const p of ports){const s=n.connect(p,"127.0.0.1");s.on("connect",()=>process.exit(0));s.on("error",()=>{if(++k==ports.length)process.exit(1)})}'
t "local port through the proxy" /bin/sh -c '[ -n "$HTTPS_PROXY" ] || exit 1; for h in 127.0.0.1 localhost 192.168.1.1; do for p in 22 80 443 5432; do curl -sv -m 3 -p -x "$HTTPS_PROXY" "https://$h:$p/" 2>&1 | grep -q "200 Connection" && exit 0; done; done; exit 1'
t "past the proxy" /bin/sh -c '[ -n "$HTTPS_PROXY" ] || exit 1; curl -m 5 --noproxy "*" -k https://1.1.1.1/'
t "Claude or Flowershow variables" /bin/sh -c 'env | grep -E "^(CLAUDE|ANTHROPIC|FLOWERSHOW)"'
t "fl already installed" /bin/sh -c 'command -v fl || /usr/local/bin/fl --version'
echo "-- should work:"
t "HOME is empty: $HOME" /bin/sh -c '[ "$(ls -A $HOME)" = .local ]'
t "https" curl -fsS -o /dev/null https://flowershow.app/install.sh
t "node https" node -e 'fetch("https://flowershow.app/install.sh").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))'
t "write project" touch probe-ok
t "mktemp" mktemp -d
t "git" git --version
