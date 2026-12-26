import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  handleResetSessionsHttp,
  isResettableAuthFile,
  parseResetSessionsBody,
  resetSignalSessions,
} from './session-reset.mjs';

const AUTH_FILES = {
  'creds.json': '{"registered":true}',
  'pre-key-1.json': '{"pre":1}',
  'pre-key-22.json': '{"pre":22}',
  'app-state-sync-key-AAAA.json': '{"sync":"key"}',
  'app-state-sync-version-critical_block.json': '{"sync":"version"}',
  'manager-jids.json': '["190065372352624@lid"]',
  'staff-jids.json': '{"byPhone":{"972505368461":["972505368461@s.whatsapp.net"]}}',
  'session-972505368461.0.json': '{"session":"staff"}',
  'session-190065372352624.0.json': '{"session":"mor"}',
  'sender-key-1203630@g.us::97250.json': '{"sender":true}',
  'sender-key-status@broadcast::me.json': '{"sender":"status"}',
};

async function makeAuthDir() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'klumit-auth-'));
  const authDir = path.join(root, 'auth');
  await mkdir(authDir);
  for (const [name, contents] of Object.entries(AUTH_FILES)) {
    await writeFile(path.join(authDir, name), contents);
  }
  return { root, authDir };
}

async function names(dir) {
  return (await readdir(dir)).sort();
}

describe('parseResetSessionsBody', () => {
  it('defaults to session files only and a restart', () => {
    assert.deepEqual(parseResetSessionsBody(undefined), { includeSenderKeys: false, restart: true });
    assert.deepEqual(parseResetSessionsBody({}), { includeSenderKeys: false, restart: true });
    assert.deepEqual(parseResetSessionsBody({ includeSenderKeys: false, restart: true }), {
      includeSenderKeys: false,
      restart: true,
    });
  });

  it('honors includeSenderKeys true and restart false', () => {
    assert.deepEqual(parseResetSessionsBody({ includeSenderKeys: true, restart: false }), {
      includeSenderKeys: true,
      restart: false,
    });
  });
});

describe('isResettableAuthFile', () => {
  it('selects session files, and sender-key files only when asked', () => {
    assert.equal(isResettableAuthFile('session-972505368461.0.json'), true);
    assert.equal(isResettableAuthFile('sender-key-abc.json'), false);
    assert.equal(isResettableAuthFile('sender-key-abc.json', { includeSenderKeys: true }), true);
    for (const name of [
      'creds.json',
      'pre-key-1.json',
      'app-state-sync-key-AAAA.json',
      'manager-jids.json',
      'staff-jids.json',
    ]) {
      assert.equal(isResettableAuthFile(name), false);
      assert.equal(isResettableAuthFile(name, { includeSenderKeys: true }), false);
    }
  });
});

describe('resetSignalSessions', () => {
  it('backs up AUTH_DIR and deletes only session-*.json by default', async () => {
    const { root, authDir } = await makeAuthDir();
    try {
      const now = 1_735_142_400_000;
      const result = await resetSignalSessions(authDir, { now });
      assert.equal(result.backupDir, `${path.resolve(authDir)}-backup-${now}`);
      assert.deepEqual(result.deletedFiles, ['session-190065372352624.0.json', 'session-972505368461.0.json']);
      assert.equal(result.deletedCount, 2);

      const remaining = await names(authDir);
      assert.deepEqual(remaining, [
        'app-state-sync-key-AAAA.json',
        'app-state-sync-version-critical_block.json',
        'creds.json',
        'manager-jids.json',
        'pre-key-1.json',
        'pre-key-22.json',
        'sender-key-1203630@g.us::97250.json',
        'sender-key-status@broadcast::me.json',
        'staff-jids.json',
      ]);
      assert.equal(await readFile(path.join(authDir, 'creds.json'), 'utf8'), AUTH_FILES['creds.json']);
      assert.equal(await readFile(path.join(authDir, 'manager-jids.json'), 'utf8'), AUTH_FILES['manager-jids.json']);
      assert.equal(await readFile(path.join(authDir, 'staff-jids.json'), 'utf8'), AUTH_FILES['staff-jids.json']);

      const backedUp = await names(result.backupDir);
      assert.deepEqual(backedUp, Object.keys(AUTH_FILES).sort());
      assert.equal(
        await readFile(path.join(result.backupDir, 'session-972505368461.0.json'), 'utf8'),
        AUTH_FILES['session-972505368461.0.json']
      );
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(`${path.resolve(authDir)}-backup-1735142400000`, { recursive: true, force: true });
    }
  });

  it('also deletes sender-key-*.json when includeSenderKeys is true', async () => {
    const { root, authDir } = await makeAuthDir();
    const now = 1_735_142_400_001;
    try {
      const result = await resetSignalSessions(authDir, { includeSenderKeys: true, now });
      assert.deepEqual(result.deletedFiles, [
        'sender-key-1203630@g.us::97250.json',
        'sender-key-status@broadcast::me.json',
        'session-190065372352624.0.json',
        'session-972505368461.0.json',
      ]);
      const remaining = await names(authDir);
      assert.equal(remaining.includes('creds.json'), true);
      assert.equal(remaining.includes('pre-key-1.json'), true);
      assert.equal(remaining.includes('app-state-sync-key-AAAA.json'), true);
      assert.equal(remaining.includes('manager-jids.json'), true);
      assert.equal(remaining.includes('staff-jids.json'), true);
      assert.equal(remaining.some((name) => name.startsWith('session-')), false);
      assert.equal(remaining.some((name) => name.startsWith('sender-key-')), false);
      assert.deepEqual(await names(result.backupDir), Object.keys(AUTH_FILES).sort());
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(`${path.resolve(authDir)}-backup-${now}`, { recursive: true, force: true });
    }
  });
});

describe('POST /admin/reset-sessions', () => {
  function start(deps) {
    const server = http.createServer((req, res) => {
      handleResetSessionsHttp(req, res, deps);
    });
    return new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve(server));
    });
  }

  async function request(port, { method = 'POST', token, body, auth } = {}) {
    const headers = { 'content-type': 'application/json' };
    if (auth !== undefined) headers.authorization = auth;
    else if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetch(`http://127.0.0.1:${port}/admin/reset-sessions`, {
      method,
      headers,
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    });
    const json = await res.json();
    return { status: res.status, json };
  }

  it('uses the same bearer check as /admin/notify and does not delete on auth failure', async () => {
    const { root, authDir } = await makeAuthDir();
    let closed = 0;
    const server = await start({
      token: 'admin-secret',
      authDir,
      closeSocket: async () => {
        closed += 1;
      },
    });
    try {
      const { port } = server.address();
      const missing = await request(port, { body: {} });
      const wrong = await request(port, { token: 'nope', body: {} });
      assert.equal(missing.status, 401);
      assert.equal(wrong.status, 401);
      assert.equal(closed, 0);
      assert.equal((await names(authDir)).includes('session-972505368461.0.json'), true);
    } finally {
      server.close();
      await rm(root, { recursive: true, force: true });
    }
  });

  it('closes the socket, resets sessions, and reports restarting', async () => {
    const { root, authDir } = await makeAuthDir();
    const order = [];
    const now = 1_735_142_400_002;
    const server = await start({
      token: 'admin-secret',
      authDir,
      now: () => now,
      closeSocket: async () => {
        order.push('close');
      },
      scheduleRestart: () => {
        order.push('restart');
      },
    });
    try {
      const { port } = server.address();
      const res = await request(port, { token: 'admin-secret', body: {} });
      assert.equal(res.status, 200);
      assert.equal(res.json.ok, true);
      assert.equal(res.json.restarting, true);
      assert.equal(res.json.deletedCount, 2);
      assert.deepEqual(res.json.deletedFiles, ['session-190065372352624.0.json', 'session-972505368461.0.json']);
      assert.equal(res.json.backupDir, `${path.resolve(authDir)}-backup-${now}`);
      assert.deepEqual(order, ['close', 'restart']);
      assert.equal((await names(authDir)).includes('creds.json'), true);
      assert.equal((await names(authDir)).includes('session-972505368461.0.json'), false);
    } finally {
      server.close();
      await rm(root, { recursive: true, force: true });
      await rm(`${path.resolve(authDir)}-backup-${now}`, { recursive: true, force: true });
    }
  });
});
