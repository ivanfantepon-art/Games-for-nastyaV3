/**
 * Лёгкий сервер без внешних зависимостей для проведения онлайн-игры в компьютерном классе.
 * Работает на встроенных модулях Node.js (http + SSE + статические файлы).
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { URL } = require('url');
const gameData = require('./src/gameData');
const { GameStore } = require('./src/gameEngine');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 100_000) {
        reject(new Error('Слишком большой запрос'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Некорректный JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function serveStatic(reqPath, res) {
  const safePath = path.normalize(reqPath === '/' ? '/index.html' : reqPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    const ext = path.extname(fullPath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

function createServer(store = new GameStore()) {
  return http.createServer(async (req, res) => {
    const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsed.pathname;

    try {
      if (req.method === 'GET' && pathname === '/api/content') {
        return sendJson(res, 200, gameData);
      }

      if (req.method === 'POST' && pathname === '/api/room/create') {
        const body = await readJsonBody(req);
        const created = store.createRoom(body.hostName || 'Преподаватель');
        return sendJson(res, 200, {
          ...created,
          state: store.getPublicState(created.code)
        });
      }

      if (req.method === 'POST' && pathname === '/api/room/join') {
        const body = await readJsonBody(req);
        const joined = store.joinStudent(body.code, body.name, body.avatarId, body.petId, body.hasCloak);
        return sendJson(res, 200, {
          ...joined,
          state: store.getPublicState(joined.roomCode, joined.studentId)
        });
      }

      if (req.method === 'GET' && pathname === '/api/room/state') {
        const code = parsed.searchParams.get('code');
        const studentId = parsed.searchParams.get('studentId');
        const state = store.getPublicState(code, studentId);
        if (!state) return sendJson(res, 404, { error: 'Комната не найдена' });
        return sendJson(res, 200, state);
      }

      if (req.method === 'POST' && pathname === '/api/host/phase') {
        const body = await readJsonBody(req);
        const state = store.setPhase(body.code, body.hostToken, body.directionOrPhase);
        return sendJson(res, 200, state);
      }

      if (req.method === 'POST' && pathname === '/api/host/goblin') {
        const body = await readJsonBody(req);
        const alert = store.triggerGoblin(body.code, body.hostToken, body.message);
        return sendJson(res, 200, { ok: true, alert });
      }

      if (req.method === 'POST' && pathname === '/api/student/action') {
        const body = await readJsonBody(req);
        const state = store.submitStudentAction(body.code, body.studentId, body.payload);
        return sendJson(res, 200, state);
      }

      if (req.method === 'GET' && pathname === '/api/events') {
        const code = parsed.searchParams.get('code');
        const studentId = parsed.searchParams.get('studentId');
        const state = store.getPublicState(code, studentId);
        if (!state) return sendJson(res, 404, { error: 'Комната не найдена' });

        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive'
        });
        res.write(`data: ${JSON.stringify(state)}\n\n`);
        const detach = store.addListener(code, studentId, res);
        const heartbeat = setInterval(() => {
          try {
            res.write(': ping\n\n');
          } catch {
            clearInterval(heartbeat);
          }
        }, 20000);

        req.on('close', () => {
          clearInterval(heartbeat);
          if (detach) detach();
        });
        return;
      }

      if (req.method === 'GET') {
        return serveStatic(pathname, res);
      }

      sendJson(res, 405, { error: 'Method Not Allowed' });
    } catch (err) {
      sendJson(res, 400, { error: err.message || 'Ошибка сервера' });
    }
  });
}

function getLocalIps() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  return ips;
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n[ОРГ: Эпицентр Смыслов] Сервер запущен!`);
    console.log(`- Локально: http://localhost:${PORT}`);
    for (const ip of getLocalIps()) {
      console.log(`- Для компьютеров в классе: http://${ip}:${PORT}`);
    }
    console.log('');
  });
}

module.exports = { createServer };
