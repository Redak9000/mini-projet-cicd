'use strict';

const http = require('node:http');

const MAX_BODY = 10 * 1024;

function page(version) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mini-projet CI/CD</title>
<style>
body{font-family:system-ui,sans-serif;max-width:640px;margin:48px auto;padding:0 20px;color:#1b2a3a}
code{background:#eef2f6;padding:3px 7px;border-radius:4px;word-break:break-all}
</style>
</head>
<body>
<h1>Mini-projet CI/CD : version 2</h1>
<p>Version en service : <code id="tag">${version.tag}</code></p>
<p>Commit : <code>${version.commit}</code></p>
<p><a href="/api/health">/api/health</a> · <a href="/api/version">/api/version</a> · <a href="/api/tasks">/api/tasks</a></p>
</body>
</html>`;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > MAX_BODY) reject(new Error('corps trop volumineux'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('JSON invalide'));
      }
    });
    req.on('error', reject);
  });
}

// version = { tag, commit } : valeurs inscrites dans l'image au moment du build.
function createApp(version) {
  const tasks = [];

  return http.createServer(async (req, res) => {
    const json = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    };
    const path = req.url.split('?')[0];
    const route = `${req.method} ${path}`;

    if (route === 'GET /') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(page(version));
    }
    if (route === 'GET /api/health') return json(200, { status: 'ok' });
    if (route === 'GET /api/version') return json(200, version);
    if (route === 'GET /api/tasks') return json(200, tasks);
    if (route === 'POST /api/tasks') {
      try {
        const body = await readJson(req);
        const title = typeof body?.title === 'string' ? body.title.trim() : '';
        if (!title) return json(400, { error: 'title est obligatoire' });
        const task = { id: tasks.length + 1, title };
        tasks.push(task);
        return json(201, task);
      } catch (err) {
        return json(400, { error: err.message });
      }
    }
    return json(404, { error: 'route inconnue' });
  });
}

module.exports = { createApp };
