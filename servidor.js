// Servidor local de desenvolvimento, sem dependências. Uso: npm run dev
const { spawn } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, 'public');
const PORTA = Number(process.env.PORT) || 5500;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png' };

http.createServer((req, res) => {
  let caminho;
  try { caminho = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400).end(); return; }
  const arquivo = path.join(RAIZ, caminho === '/' ? 'index.html' : caminho);
  if (!arquivo.startsWith(RAIZ + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(arquivo, (erro, dados) => {
    if (erro) { res.writeHead(404).end('Não encontrado'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(dados);
  });
}).on('error', erro => {
  console.error(erro.code === 'EADDRINUSE'
    ? `A porta ${PORTA} já está em uso. O site talvez já esteja aberto em outra janela: http://localhost:${PORTA}`
    : erro.message);
  process.exit(1);
}).listen(PORTA, 'localhost', () => {
  const url = `http://localhost:${PORTA}`;
  console.log(`Site em ${url}\nDeixe esta janela aberta. Para desligar, feche-a.`);
  if (process.argv.includes('--abrir')) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    spawn(cmd, args, { stdio: 'ignore' }).on('error', () => console.log(`Abra ${url} no navegador.`));
  }
});
