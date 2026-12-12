import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { handleProcessError, installProcessGuard, isTransientBaileysError } from './process-guard.mjs';

/** Production crash from Railway, 2026-12-12. messages-recv.js:661 does not await the retry. */
function productionBoom() {
  const error = new Error('bad-request');
  error.data = 400;
  error.isBoom = true;
  error.isServer = true;
  error.stack = [
    'Error: bad-request',
    '    at assertNodeErrorFree (file:///app/node_modules/@whiskeysockets/baileys/lib/WABinary/generic-utils.js:46:15)',
    '    at query (file:///app/node_modules/@whiskeysockets/baileys/lib/Socket/socket.js:140:13)',
    '    at async assertSessions (file:///app/node_modules/@whiskeysockets/baileys/lib/Socket/messages-send.js:176:28)',
    '    at async Object.transaction (file:///app/node_modules/@whiskeysockets/baileys/lib/Utils/auth-utils.js:126:26)',
    '    at async relayMessage (file:///app/node_modules/@whiskeysockets/baileys/lib/Socket/messages-send.js:288:9)',
    '    at async sendPeerDataOperationMessage (file:///app/node_modules/@whiskeysockets/baileys/lib/Socket/messages-send.js:211:23)',
    '    at async sendRetryRequest (file:///app/node_modules/@whiskeysockets/baileys/lib/Socket/messages-recv.js:100:27)',
    '    at async file:///app/node_modules/@whiskeysockets/baileys/lib/Socket/messages-recv.js:661:33',
  ].join('\n');
  return error;
}

function sessionError(message = 'No matching sessions found for message') {
  const error = new Error(message);
  error.name = 'SessionError';
  error.type = 'SessionError';
  return error;
}

describe('isTransientBaileysError', () => {
  it('matches the production sendRetryRequest bad-request on an undecryptable fromMe @lid message', () => {
    const error = productionBoom();
    error.fromMe = true;
    error.remoteJid = '84572318470192@lid';
    assert.equal(isTransientBaileysError(error), true);
  });

  it('matches a retry-path 400 whose text was omitted', () => {
    const error = new Error('Unknown error');
    error.data = 400;
    error.isBoom = true;
    error.stack = productionBoom().stack.replace('Error: bad-request', 'Error: Unknown error');
    assert.equal(isTransientBaileysError(error), true);
  });

  it('matches SessionError and MessageCounterError from undecryptable messages', () => {
    assert.equal(isTransientBaileysError(sessionError()), true);
    const counter = new Error('Key used already or never filled');
    counter.name = 'MessageCounterError';
    assert.equal(isTransientBaileysError(counter), true);
    assert.equal(
      isTransientBaileysError('Session error:MessageCounterError: Key used already or never filled'),
      true
    );
    assert.equal(isTransientBaileysError('Failed to decrypt message with any known session'), true);
    assert.equal(
      isTransientBaileysError({ type: 'SessionError', message: 'No matching sessions found for message' }),
      true
    );
  });

  it('follows a wrapped cause', () => {
    const wrapped = new Error('retry failed');
    wrapped.cause = productionBoom();
    assert.equal(isTransientBaileysError(wrapped), true);
  });

  it('does not treat our own send, webhook, or startup failures as transient', () => {
    const send = new Error('bad-request');
    send.data = 400;
    send.isBoom = true;
    send.isServer = true;
    send.stack = [
      'Error: bad-request',
      '    at assertNodeErrorFree (file:///app/node_modules/@whiskeysockets/baileys/lib/WABinary/generic-utils.js:46:15)',
      '    at async relayMessage (file:///app/node_modules/@whiskeysockets/baileys/lib/Socket/messages-send.js:288:9)',
      '    at async sendMessage (file:///app/node_modules/@whiskeysockets/baileys/lib/Socket/messages-send.js:500:1)',
      '    at async sendToManager (file:///app/index.mjs:339:3)',
    ].join('\n');
    assert.equal(isTransientBaileysError(send), false);
    assert.equal(isTransientBaileysError(new Error('bad-request')), false);
    assert.equal(isTransientBaileysError(new Error('DB insert failed: timeout')), false);
    assert.equal(isTransientBaileysError(new Error('mor webhook failed')), false);
    assert.equal(isTransientBaileysError(new Error('Missing env: SUPABASE_URL')), false);
    assert.equal(isTransientBaileysError(new Error('restart failed')), false);
    assert.equal(isTransientBaileysError(null), false);
    assert.equal(isTransientBaileysError(undefined), false);
  });
});

describe('handleProcessError', () => {
  it('logs the production rejection and does not exit', () => {
    const logs = [];
    const exits = [];
    const exited = handleProcessError('unhandledRejection', productionBoom(), {
      exit: (code) => exits.push(code),
      log: (...args) => logs.push(args),
    });
    assert.equal(exited, false);
    assert.deepEqual(exits, []);
    assert.match(logs[0][0], /transient baileys unhandledRejection \(bridge stays up\)/);
    assert.match(String(logs[0][1]), /bad-request/);
    assert.match(String(logs[0][1]), /data=400/);
  });

  it('still exits on an unexpected unhandled error', () => {
    const logs = [];
    const exits = [];
    const error = new Error('DB insert failed: timeout');
    const exited = handleProcessError('uncaughtException', error, {
      exit: (code) => exits.push(code),
      log: (...args) => logs.push(args),
    });
    assert.equal(exited, true);
    assert.deepEqual(exits, [1]);
    assert.equal(logs[0][0], 'fatal uncaughtException');
    assert.equal(logs[0][1], error);
  });
});

function runGuard(body) {
  const guard = new URL('./process-guard.mjs', import.meta.url).href;
  const source = `import { installProcessGuard } from ${JSON.stringify(guard)};\ninstallProcessGuard();\n${body}`;
  return spawnSync(process.execPath, ['--unhandled-rejections=throw', '--input-type=module', '-e', source], {
    encoding: 'utf8',
    timeout: 5000,
  });
}

describe('installProcessGuard', () => {
  it('attaches and removes both process listeners', () => {
    const rejections = process.listenerCount('unhandledRejection');
    const exceptions = process.listenerCount('uncaughtException');
    const uninstall = installProcessGuard({ exit() {}, log() {} });
    assert.equal(process.listenerCount('unhandledRejection'), rejections + 1);
    assert.equal(process.listenerCount('uncaughtException'), exceptions + 1);
    uninstall();
    assert.equal(process.listenerCount('unhandledRejection'), rejections);
    assert.equal(process.listenerCount('uncaughtException'), exceptions);
  });

  it('does not crash the process on the production Baileys retry rejection', () => {
    const error = productionBoom();
    const result = runGuard(`
      const error = new Error('bad-request');
      error.data = 400;
      error.isBoom = true;
      error.isServer = true;
      error.stack = ${JSON.stringify(error.stack)};
      Promise.reject(error);
      setTimeout(() => process.exit(0), 200);
    `);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /transient baileys unhandledRejection \(bridge stays up\)/);
    assert.match(result.stderr, /bad-request/);
  });

  it('does not crash on a SessionError from an undecryptable message', () => {
    const result = runGuard(`
      const error = new Error('No matching sessions found for message');
      error.name = 'SessionError';
      error.type = 'SessionError';
      Promise.reject(error);
      setTimeout(() => process.exit(0), 200);
    `);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /SessionError: No matching sessions found for message/);
  });

  it('still exits when a non-Baileys rejection is unhandled', () => {
    const result = runGuard(`
      Promise.reject(new Error('restart failed'));
      setTimeout(() => process.exit(0), 200);
    `);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /fatal unhandledRejection/);
    assert.doesNotMatch(result.stderr, /bridge stays up/);
  });
});
