'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

const version = { tag: 'sha-0123456789ab', commit: '0123456789ab' };
let server;
let base;

before(async () => {
  server = createApp(version);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  server.closeAllConnections();
});

const post = (body) =>
  fetch(`${base}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

test('GET /api/health répond 200 avec le statut ok', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('GET /api/version renvoie le tag et le commit', async () => {
  const res = await fetch(`${base}/api/version`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), version);
});

test("la page d'accueil affiche la version", async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /sha-0123456789ab/);
});

test('POST /api/tasks crée une tâche', async () => {
  const res = await post(JSON.stringify({ title: 'Préparer la soutenance' }));
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { id: 1, title: 'Préparer la soutenance' });
  const list = await (await fetch(`${base}/api/tasks`)).json();
  assert.equal(list.length, 1);
});

test('POST /api/tasks refuse un titre vide ou un JSON invalide', async () => {
  assert.equal((await post(JSON.stringify({ title: '  ' }))).status, 400);
  assert.equal((await post('{')).status, 400);
});

test('une route inconnue répond 404', async () => {
  assert.equal((await fetch(`${base}/api/absente`)).status, 404);
});
