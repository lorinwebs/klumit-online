import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FASHION_WEBHOOK_TIMEOUT_MS,
  MOR_FORWARD_PHONE,
  MOR_MANAGER_LID,
  isFashionAiCommand,
  isMorInbound,
  postFashionAiCommand,
  shouldForwardToFashionAi,
} from './fashion-command.mjs';

const SECRET = 'super-secret-token';
const URL = 'https://fashion.example/webhooks/whatsapp';

function mor(overrides = {}) {
  return {
    fromMe: false,
    isGroup: false,
    senderPhone: MOR_FORWARD_PHONE,
    chatJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
    senderJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
    forwardPhone: MOR_FORWARD_PHONE,
    managerJids: new Set(),
    quotedForwardChat: null,
    ...overrides,
  };
}

test('fashion prefixes ignore leading whitespace and latin case', () => {
  assert.equal(isFashionAiCommand('פאשן תבדקי את התיק'), true);
  assert.equal(isFashionAiCommand('  \nפאשן'), true);
  assert.equal(isFashionAiCommand('fashion status'), true);
  assert.equal(isFashionAiCommand('Fashion'), true);
  assert.equal(isFashionAiCommand('\tFASHION hello'), true);
  assert.equal(isFashionAiCommand('dmi'), true);
  assert.equal(isFashionAiCommand('DMI look'), true);
  assert.equal(isFashionAiCommand('  dMi-now'), true);
});

test('תגיב and unrelated text are not fashion commands', () => {
  assert.equal(isFashionAiCommand('תגיב שלום'), false);
  assert.equal(isFashionAiCommand('  תגיב פאשן'), false);
  assert.equal(isFashionAiCommand('תגיב'), false);
  assert.equal(isFashionAiCommand('hello fashion'), false);
  assert.equal(isFashionAiCommand('xdmi'), false);
  assert.equal(isFashionAiCommand(''), false);
  assert.equal(isFashionAiCommand(null), false);
  assert.equal(isFashionAiCommand(undefined), false);
});

test('Mor is the FORWARD_TO phone, his LID, a learned JID, or a quoted forward', () => {
  assert.equal(isMorInbound(mor()), true);
  assert.equal(
    isMorInbound(
      mor({
        senderPhone: null,
        chatJid: MOR_MANAGER_LID,
        senderJid: MOR_MANAGER_LID,
      })
    ),
    true
  );
  assert.equal(
    isMorInbound(
      mor({
        senderPhone: null,
        chatJid: '190065372352624:4@lid',
        senderJid: '190065372352624:4@lid',
      })
    ),
    true
  );
  const learned = new Set(['15550001111@lid']);
  assert.equal(
    isMorInbound(
      mor({
        senderPhone: null,
        chatJid: '15550001111@lid',
        senderJid: '15550001111@lid',
        managerJids: learned,
      })
    ),
    true
  );
  assert.equal(
    isMorInbound(
      mor({
        senderPhone: '972501111111',
        chatJid: '972501111111@s.whatsapp.net',
        senderJid: '972501111111@s.whatsapp.net',
        quotedForwardChat: '972509999999@s.whatsapp.net',
      })
    ),
    true
  );
});

test('customers, groups, and from_me echoes are not Mor', () => {
  assert.equal(
    isMorInbound(
      mor({
        senderPhone: '972501111111',
        chatJid: '972501111111@s.whatsapp.net',
        senderJid: '972501111111@s.whatsapp.net',
      })
    ),
    false
  );
  assert.equal(isMorInbound(mor({ fromMe: true })), false);
  assert.equal(isMorInbound(mor({ isGroup: true, chatJid: '123@g.us' })), false);
  assert.equal(isMorInbound(), false);
});

test('only Mor fashion commands are eligible', () => {
  assert.equal(shouldForwardToFashionAi('  fashion go', mor()), true);
  assert.equal(shouldForwardToFashionAi('פאשן', mor({ senderPhone: null, chatJid: MOR_MANAGER_LID, senderJid: MOR_MANAGER_LID })), true);
  assert.equal(shouldForwardToFashionAi('תגיב ללקוח', mor()), false);
  assert.equal(
    shouldForwardToFashionAi('fashion go', mor({ senderPhone: '972501111111', chatJid: '972501111111@s.whatsapp.net', senderJid: '972501111111@s.whatsapp.net' })),
    false
  );
  assert.equal(shouldForwardToFashionAi('dmi', mor({ fromMe: true })), false);
});

test('webhook timeout default is 10 seconds', () => {
  assert.equal(FASHION_WEBHOOK_TIMEOUT_MS, 10_000);
});

test('missing url or secret does not call fetch', async () => {
  let called = false;
  const fetchImpl = () => {
    called = true;
    return new Response('{}', { status: 200 });
  };
  const payload = commandPayload('fashion hi');
  assert.deepEqual(
    await postFashionAiCommand(payload, { url: '', secret: SECRET, identity: mor(), fetchImpl }),
    { sent: false, reason: 'not_configured' }
  );
  assert.deepEqual(
    await postFashionAiCommand(payload, { url: URL, secret: '   ', identity: mor(), fetchImpl }),
    { sent: false, reason: 'not_configured' }
  );
  assert.equal(called, false);
});

test('תגיב and customer fashion messages are not posted', async () => {
  let called = false;
  const fetchImpl = () => {
    called = true;
    return new Response('{}', { status: 200 });
  };
  const options = { url: URL, secret: SECRET, fetchImpl };
  assert.equal((await postFashionAiCommand(commandPayload('תגיב היי'), { ...options, identity: mor() })).reason, 'not_eligible');
  assert.equal(
    (
      await postFashionAiCommand(commandPayload('fashion hi'), {
        ...options,
        identity: mor({
          senderPhone: '972501111111',
          chatJid: '972501111111@s.whatsapp.net',
          senderJid: '972501111111@s.whatsapp.net',
        }),
      })
    ).reason,
    'not_eligible'
  );
  assert.equal(called, false);
});

test('eligible command posts the bearer JSON body', async () => {
  /** @type {{ url?: string, init?: RequestInit }} */
  const seen = {};
  const fetchImpl = async (url, init) => {
    seen.url = url;
    seen.init = init;
    return new Response('{"ok":true}', { status: 200 });
  };
  const payload = commandPayload('  פאשן מה חדש');
  const result = await postFashionAiCommand(payload, {
    url: `  ${URL}  `,
    secret: `  ${SECRET}  `,
    identity: mor(),
    fetchImpl,
  });

  assert.deepEqual(result, { sent: true, status: 200 });
  assert.equal(seen.url, URL);
  assert.equal(seen.init?.method, 'POST');
  assert.equal(seen.init?.headers?.['Content-Type'], 'application/json');
  assert.equal(seen.init?.headers?.Authorization, `Bearer ${SECRET}`);
  assert.ok(seen.init?.signal instanceof AbortSignal);
  const body = JSON.parse(String(seen.init?.body));
  assert.deepEqual(Object.keys(body), ['event', 'messageId', 'chatJid', 'senderPhone', 'senderName', 'body', 'timestamp']);
  assert.deepEqual(body, {
    event: 'mor_whatsapp_command',
    messageId: 'wamid.1',
    chatJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
    senderPhone: MOR_FORWARD_PHONE,
    senderName: 'Mor',
    body: '  פאשן מה חדש',
    timestamp: '2026-12-12T08:00:00.000Z',
  });
  assert.equal(JSON.stringify(body).includes(SECRET), false);
});

test('null sender fields are included and HTTP errors do not throw or log the secret', async () => {
  const logs = [];
  const log = {
    error(...args) {
      logs.push(args.join(' '));
    },
  };
  const fetchImpl = async () => new Response(`nope ${SECRET}`, { status: 502 });
  const result = await postFashionAiCommand(
    {
      messageId: 'wamid.2',
      chatJid: MOR_MANAGER_LID,
      senderPhone: null,
      senderName: null,
      body: 'dmi',
      timestamp: '2026-12-12T08:00:01.000Z',
    },
    {
      url: URL,
      secret: SECRET,
      identity: mor({ senderPhone: null, chatJid: MOR_MANAGER_LID, senderJid: MOR_MANAGER_LID }),
      fetchImpl,
      log,
    }
  );
  assert.deepEqual(result, { sent: false, reason: 'http_error', status: 502 });
  assert.equal(logs.length, 1);
  assert.match(logs[0], /502/);
  assert.equal(logs[0].includes(SECRET), false);
});

test('network failures are swallowed and the secret is redacted', async () => {
  const logs = [];
  const log = {
    error(...args) {
      logs.push(args.map(String).join(' '));
    },
  };
  const fetchImpl = async () => {
    throw new Error(`connect ${SECRET} failed`);
  };

  const result = await postFashionAiCommand(commandPayload('fashion now'), {
    url: URL,
    secret: SECRET,
    identity: mor(),
    fetchImpl,
    log,
  });

  assert.deepEqual(result, { sent: false, reason: 'network_error' });
  assert.equal(logs.length, 1);
  assert.match(logs[0], /\[redacted\]/);
  assert.equal(logs[0].includes(SECRET), false);
});

test('the request aborts when the webhook times out', async () => {
  const logs = [];
  const log = {
    error(...args) {
      logs.push(args.map(String).join(' '));
    },
  };
  const fetchImpl = (_url, init) =>
    new Promise((resolve, reject) => {
      assert.ok(init.signal instanceof AbortSignal);
      // A ref'd timer keeps the test alive until AbortSignal.timeout fires.
      const keepAlive = setTimeout(() => resolve(new Response('late', { status: 200 })), 1000);
      init.signal.addEventListener(
        'abort',
        () => {
          clearTimeout(keepAlive);
          reject(new Error(`timeout ${SECRET}`));
        },
        { once: true }
      );
    });

  const started = Date.now();
  const result = await postFashionAiCommand(commandPayload('dmi now'), {
    url: URL,
    secret: SECRET,
    identity: mor(),
    fetchImpl,
    timeoutMs: 40,
    log,
  });

  assert.deepEqual(result, { sent: false, reason: 'network_error' });
  assert.ok(Date.now() - started < 1000);
  assert.equal(logs.some((line) => line.includes(SECRET)), false);
  assert.match(logs.join('\n'), /\[redacted\]/);
});

function commandPayload(body) {
  return {
    messageId: 'wamid.1',
    chatJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
    senderPhone: MOR_FORWARD_PHONE,
    senderName: 'Mor',
    body,
    timestamp: '2026-12-12T08:00:00.000Z',
  };
}
