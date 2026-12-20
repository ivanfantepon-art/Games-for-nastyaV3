/**
 * Сервер для RPG-игры «ОРГ: Эпицентр Смыслов» (Семинар 6).
 * Отдаёт статику из public/, выдаёт случайный набор вопросов и хранит общий табель лидеров.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { URL } = require('url');
const gameData = require('./src/gameData');
const { MAX_HEARTS, drawRandomRun, drawSingleRandomQuestion, evaluateAnswer, LeaderboardStore } = require('./src/gameEngine');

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
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate'
  });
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
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    });
    res.end(content);
  });
}

function createServer(leaderboard = new LeaderboardStore()) {
  return http.createServer(async (req, res) => {
    const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsed.pathname;

    try {
      if (req.method === 'GET' && pathname === '/api/content') {
        return sendJson(res, 200, gameData);
      }

      if (req.method === 'GET' && pathname === '/api/run') {
        const exclude = (parsed.searchParams.get('exclude') || '').split(',').filter(Boolean);
        return sendJson(res, 200, {
          maxHearts: MAX_HEARTS,
          run: drawRandomRun(6, exclude)
        });
      }

      if (req.method === 'GET' && pathname === '/api/question') {
        const exclude = (parsed.searchParams.get('exclude') || '').split(',').filter(Boolean);
        return sendJson(res, 200, { question: drawSingleRandomQuestion(exclude) });
      }

      if (req.method === 'POST' && pathname === '/api/evaluate') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, evaluateAnswer(body.questionId, body.optionId));
      }

      if (req.method === 'GET' && pathname === '/api/leaderboard') {
        return sendJson(res, 200, { entries: leaderboard.getTop(30) });
      }

      if (req.method === 'POST' && pathname === '/api/leaderboard') {
        const body = await readJsonBody(req);
        const saved = leaderboard.addEntry(body);
        return sendJson(res, 200, { saved, entries: leaderboard.getTop(30) });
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
    console.log(`\n[ОРГ: Эпицентр Смыслов — RPG] Сервер запущен!`);
    console.log(`- Локально: http://localhost:${PORT}`);
    for (const ip of getLocalIps()) {
      console.log(`- В сети: http://${ip}:${PORT}`);
    }
    console.log('');
  });
}

module.exports = { createServer };
