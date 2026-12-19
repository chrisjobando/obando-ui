import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const address = '127.0.0.1';
const port = 4173;
const guide = new URL('../guide.html', import.meta.url);

createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  if (request.headers.host !== `${address}:${port}` || !['/', '/index.html'].includes(request.url)) {
    response.writeHead(404).end('Not found');
    return;
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }
  try {
    const html = await readFile(guide);
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
  } catch (error) {
    if (error.code === 'ENOENT') {
      response.writeHead(503).end('Run pnpm build, then reload.');
      return;
    }
    console.error(error);
    response.writeHead(500).end('Could not read the guide.');
  }
}).listen(port, address, () => console.log(`Obando UI: http://${address}:${port}/`));
