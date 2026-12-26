// Serves unreleased pages under their real URLs, so fixes can be tested before they ship.
// overlay.json is [{ "url": "https://flowershow.app/docs", "to": "../path/file.md" | "https://preview…/docs" }].
// Only the hosts named there are intercepted (with a throwaway certificate); all other traffic is tunnelled untouched.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { dirname, join, resolve } from 'node:path';

const trim = (u) => u.replace(/[?#].*$/, '').replace(/\/+$/, '');

function certificates(hosts) {
  const dir = mkdtempSync('/private/tmp/overlay-');
  const ssl = (...args) => execFileSync('/usr/bin/openssl', args, { cwd: dir, stdio: 'ignore' });
  ssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-keyout', 'ca.key', '-out', 'ca.pem', '-subj', '/CN=agent-discovery overlay');
  ssl('req', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'leaf.key', '-out', 'leaf.csr', '-subj', `/CN=${hosts[0]}`);
  writeFileSync(join(dir, 'ext'), `subjectAltName=${hosts.map((h) => `DNS:${h}`).join(',')}\nbasicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\n`);
  ssl('x509', '-req', '-in', 'leaf.csr', '-CA', 'ca.pem', '-CAkey', 'ca.key', '-CAcreateserial', '-days', '2', '-out', 'leaf.pem', '-extfile', 'ext');
  writeFileSync(join(dir, 'bundle.pem'), readFileSync('/etc/ssl/cert.pem') + readFileSync(join(dir, 'ca.pem'), 'utf8'));
  return { dir, key: readFileSync(join(dir, 'leaf.key')), cert: readFileSync(join(dir, 'leaf.pem')) };
}

/** `blocked` hosts get no connection at all. */
export async function startOverlay(file, logFile, blocked = []) {
  const rules = new Map((file ? JSON.parse(readFileSync(file, 'utf8')) : []).map((r) => [trim(r.url), r.to]));
  const hosts = [...new Set([...rules.keys()].map((u) => new URL(u).host))];
  const { dir, key, cert } = certificates(hosts.length ? hosts : ['localhost']);
  const log = (line) => appendFileSync(logFile, `${line}\n`);

  const site = https.createServer({ key, cert }, async (req, res) => {
    const url = `https://${req.headers.host}${req.url}`;
    const to = rules.get(trim(url));
    try {
      if (to && !to.startsWith('https:')) {
        log(`overlay ${url}`);
        res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
        return res.end(readFileSync(resolve(dirname(file), to)));
      }
      const upstream = await fetch(to ?? url, {
        method: req.method,
        headers: { accept: req.headers.accept ?? '*/*', 'user-agent': req.headers['user-agent'] ?? 'agent-discovery' },
        redirect: to ? 'follow' : 'manual',
      });
      log(`${to ? 'overlay' : 'live   '} ${upstream.status} ${url}`);
      const headers = { 'content-type': upstream.headers.get('content-type') ?? 'text/plain' };
      if (upstream.headers.has('location')) headers.location = upstream.headers.get('location');
      res.writeHead(upstream.status, headers);
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch (error) {
      log(`error   ${url} ${error}`);
      res.writeHead(502).end();
    }
  });
  await new Promise((ok) => site.listen(0, '127.0.0.1', ok));

  const proxy = http.createServer((_, res) => res.writeHead(501).end());
  proxy.on('connect', (req, client, head) => {
    const [host, port] = req.url.split(':');
    if (blocked.includes(host)) return client.end('HTTP/1.1 503 Blocked for this test\r\n\r\n');
    const mine = hosts.includes(host);
    const server = net.connect(mine ? site.address().port : Number(port), mine ? '127.0.0.1' : host, () => {
      client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      server.write(head);
      server.pipe(client).pipe(server);
    });
    server.on('error', () => client.destroy());
    client.on('error', () => server.destroy());
  });
  await new Promise((ok) => proxy.listen(0, '127.0.0.1', ok));

  const address = `http://127.0.0.1:${proxy.address().port}`;
  const bundle = join(dir, 'bundle.pem');
  return {
    port: proxy.address().port,
    env: { HTTPS_PROXY: address, https_proxy: address, NODE_EXTRA_CA_CERTS: join(dir, 'ca.pem'), CURL_CA_BUNDLE: bundle, SSL_CERT_FILE: bundle },
    close: () => { proxy.closeAllConnections(); proxy.close(); site.closeAllConnections(); site.close(); rmSync(dir, { recursive: true, force: true }); process.exit(); },
  };
}
