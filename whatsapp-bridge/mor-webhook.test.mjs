import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { MOR_FORWARD_PHONE, MOR_MANAGER_LID } from './fashion-command.mjs';
import {
  MOR_WEBHOOK_TIMEOUT_MS,
  classifyMorBody,
  dispatchMorWhatsAppWebhook,
  publicWebhookError,
  routeMorWebhook,
} from './mor-webhook.mjs';

const FASHION_URL = 'https://fashion.example/webhook';
const KLUMIT_URL = 'https://klumit.example/webhook';
const FASHION_SECRET = 'fashion-secret-do-not-log';
const KLUMIT_SECRET = 'klumit-secret-do-not-log';

const BOTH = {
  FASHIONAI_WEBHOOK_URL: FASHION_URL,
  FASHIONAI_WEBHOOK_SECRET: FASHION_SECRET,
  KLUMIT_BOT_WEBHOOK_URL: KLUMIT_URL,
  KLUMIT_BOT_WEBHOOK_SECRET: KLUMIT_SECRET,
};

function recorder() {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({
      url,
      method: opts.method,
      headers: opts.headers,
      body: JSON.parse(opts.body),
      signal: opts.signal,
    });
    return { ok: true, status: 200 };
  };
  return { calls, fetchImpl };
}

function morMessage(body, extra = {}) {
  return {
    fromMe: false,
    isManager: true,
    body,
    messageId: 'wamid.1',
    chatJid: '972542600177@s.whatsapp.net',
    senderPhone: '972542600177',
    senderName: 'Mor Hayat',
    timestamp: '2026-12-12T10:00:00.000Z',
    env: BOTH,
    ...extra,
  };
}

describe('classifyMorBody', () => {
  it('treats a leading תגיב as the existing customer-reply command', () => {
    assert.equal(classifyMorBody('תגיב היי'), null);
    assert.equal(classifyMorBody('  תגיב ללקוח שההזמנה יצאה'), null);
    assert.equal(classifyMorBody('\nתגיב'), null);
  });

  it('routes fashion prefixes case-insensitively and ignores leading whitespace', () => {
    assert.equal(classifyMorBody('פאשן תכיני לוק'), 'fashionai');
    assert.equal(classifyMorBody('  Fashion drop tonight'), 'fashionai');
    assert.equal(classifyMorBody('\tFASHION'), 'fashionai');
    assert.equal(classifyMorBody('dmi status'), 'fashionai');
    assert.equal(classifyMorBody('  DMI תבדקי'), 'fashionai');
  });

  it('routes every other Mor message to the Klumit bot', () => {
    for (const body of ['מאושר אבל לא בשבת', 'מאשר הכל', 'תגדיל ל-15', 'תעצור', 'תגובה ללקוח', 'hello fashion', 'xdmi']) {
      assert.equal(classifyMorBody(body), 'klumit', body);
    }
  });
});

describe('routeMorWebhook', () => {
  it('never routes customers, from_me echoes, or תגיב', () => {
    assert.equal(routeMorWebhook({ fromMe: false, isManager: false, body: 'פאשן' }), null);
    assert.equal(routeMorWebhook({ fromMe: false, isManager: false, body: 'מאושר אבל לא בשבת' }), null);
    assert.equal(routeMorWebhook({ fromMe: false, isManager: false, body: 'fashion hello' }), null);
    assert.equal(routeMorWebhook({ fromMe: true, isManager: true, body: 'מאשר הכל' }), null);
    assert.equal(routeMorWebhook({ fromMe: false, isManager: true, body: 'תגיב היי' }), null);
  });

  it('routes Mor to exactly one target', () => {
    assert.equal(routeMorWebhook({ fromMe: false, isManager: true, body: 'פאשן לוק' }), 'fashionai');
    assert.equal(routeMorWebhook({ fromMe: false, isManager: true, body: 'fashion לוק' }), 'fashionai');
    assert.equal(routeMorWebhook({ fromMe: false, isManager: true, body: 'dmi לוק' }), 'fashionai');
    assert.equal(routeMorWebhook({ fromMe: false, isManager: true, body: 'מאושר אבל לא בשבת' }), 'klumit');
  });
});

describe('dispatchMorWhatsAppWebhook', () => {
  it('does not call either webhook for תגיב', async () => {
    const { calls, fetchImpl } = recorder();
    const result = await dispatchMorWhatsAppWebhook(morMessage('  תגיב היי ללקוח', { fetchImpl }));
    assert.equal(result.reason, 'not_routed');
    assert.equal(result.target, null);
    assert.equal(calls.length, 0);
  });

  it('posts fashion prefixes only to FashionAI', async () => {
    for (const body of ['פאשן תכיני לוק', '  fashion new drop', 'DMI תבדקי מלאי']) {
      const { calls, fetchImpl } = recorder();
      const result = await dispatchMorWhatsAppWebhook(morMessage(body, { fetchImpl, messageId: `id-${body}` }));
      assert.equal(result.sent, true);
      assert.equal(result.target, 'fashionai');
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, FASHION_URL);
      assert.equal(calls[0].method, 'POST');
      assert.equal(calls[0].headers['Content-Type'], 'application/json');
      assert.equal(calls[0].headers.Authorization, `Bearer ${FASHION_SECRET}`);
      assert.equal(JSON.stringify(calls[0].body).includes(KLUMIT_SECRET), false);
      assert.equal(JSON.stringify(calls[0].headers).includes(KLUMIT_SECRET), false);
      assert.deepEqual(calls[0].body, {
        event: 'mor_whatsapp_message',
        target: 'fashionai',
        messageId: `id-${body}`,
        chatJid: '972542600177@s.whatsapp.net',
        senderPhone: '972542600177',
        senderName: 'Mor Hayat',
        body,
        timestamp: '2026-12-12T10:00:00.000Z',
      });
    }
  });

  it('posts other Mor messages only to the Klumit bot', async () => {
    const { calls, fetchImpl } = recorder();
    const body = 'מאושר אבל לא בשבת';
    const result = await dispatchMorWhatsAppWebhook(morMessage(body, { fetchImpl }));
    assert.equal(result.sent, true);
    assert.equal(result.target, 'klumit');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, KLUMIT_URL);
    assert.equal(calls[0].headers.Authorization, `Bearer ${KLUMIT_SECRET}`);
    assert.equal(calls[0].body.target, 'klumit');
    assert.equal(calls[0].body.event, 'mor_whatsapp_message');
    assert.equal(calls[0].body.body, body);
    assert.equal(JSON.stringify(calls[0]).includes(FASHION_SECRET), false);
  });

  it('posts מאשר הכל, תגדיל ל-15, and תעצור only to Klumit', async () => {
    for (const body of ['מאשר הכל', 'תגדיל ל-15', 'תעצור']) {
      const { calls, fetchImpl } = recorder();
      await dispatchMorWhatsAppWebhook(morMessage(body, { fetchImpl }));
      assert.deepEqual(calls.map((call) => call.url), [KLUMIT_URL]);
      assert.equal(calls[0].body.target, 'klumit');
      assert.equal(calls[0].body.body, body);
    }
  });

  it('makes zero webhook calls for customer messages, even with fashion or approval text', async () => {
    const { calls, fetchImpl } = recorder();
    const bodies = ['פאשן', 'fashion hello', 'dmi', 'תגיב היי', 'מאושר אבל לא בשבת', 'מאשר הכל'];
    for (const body of bodies) {
      const result = await dispatchMorWhatsAppWebhook(
        morMessage(body, { fetchImpl, isManager: false, senderPhone: '972501111111', senderName: 'לקוחה' })
      );
      assert.equal(result.target, null);
      assert.equal(result.reason, 'not_routed');
    }
    const echoed = await dispatchMorWhatsAppWebhook(morMessage('תעצור', { fetchImpl, fromMe: true }));
    assert.equal(echoed.reason, 'not_routed');
    assert.equal(calls.length, 0);
  });

  it('skips a target when its URL or secret is missing and does not fall through to the other', async () => {
    const fashionOnly = recorder();
    const missingFashionSecret = await dispatchMorWhatsAppWebhook(
      morMessage('פאשן', {
        fetchImpl: fashionOnly.fetchImpl,
        env: { ...BOTH, FASHIONAI_WEBHOOK_SECRET: '   ' },
      })
    );
    assert.equal(missingFashionSecret.reason, 'unconfigured');
    assert.equal(missingFashionSecret.target, 'fashionai');
    assert.equal(fashionOnly.calls.length, 0);

    const klumitOnly = recorder();
    const missingKlumitUrl = await dispatchMorWhatsAppWebhook(
      morMessage('מאושר אבל לא בשבת', {
        fetchImpl: klumitOnly.fetchImpl,
        env: { ...BOTH, KLUMIT_BOT_WEBHOOK_URL: '' },
      })
    );
    assert.equal(missingKlumitUrl.reason, 'unconfigured');
    assert.equal(missingKlumitUrl.target, 'klumit');
    assert.equal(klumitOnly.calls.length, 0);
  });

  it('does not post a duplicate delivery of the same message id', async () => {
    const { calls, fetchImpl } = recorder();
    const seenIds = new Set();
    const first = await dispatchMorWhatsAppWebhook(morMessage('תעצור', { fetchImpl, seenIds }));
    const second = await dispatchMorWhatsAppWebhook(morMessage('תעצור', { fetchImpl, seenIds }));
    const replay = await dispatchMorWhatsAppWebhook(morMessage('תעצור', { fetchImpl, fresh: false }));
    assert.equal(first.sent, true);
    assert.equal(second.reason, 'duplicate');
    assert.equal(replay.reason, 'duplicate');
    assert.equal(calls.length, 1);
  });

  it('uses a 10s timeout and still resolves when the webhook fails', async () => {
    assert.equal(MOR_WEBHOOK_TIMEOUT_MS, 10_000);
    const timeouts = [];
    const { fetchImpl } = recorder();
    await dispatchMorWhatsAppWebhook(
      morMessage('מאשר הכל', {
        fetchImpl,
        createTimeout: (ms) => {
          timeouts.push(ms);
          const controller = new AbortController();
          return controller.signal;
        },
      })
    );
    assert.deepEqual(timeouts, [10_000]);

    const errors = [];
    const previous = console.error;
    console.error = (...args) => errors.push(args.join(' '));
    try {
      const result = await dispatchMorWhatsAppWebhook(
        morMessage('מאשר הכל', {
          fetchImpl: async () => {
            const error = new Error(`aborted while sending ${KLUMIT_SECRET}`);
            error.name = 'TimeoutError';
            throw error;
          },
        })
      );
      assert.equal(result.sent, false);
      assert.equal(result.reason, 'error');
      assert.equal(result.target, 'klumit');
    } finally {
      console.error = previous;
    }
    const logged = errors.join('\n');
    assert.match(logged, /timeout/);
    assert.equal(logged.includes(KLUMIT_SECRET), false);
    assert.equal(logged.includes(FASHION_SECRET), false);
  });

  it('does not throw or log the secret when fetch throws', async () => {
    const errors = [];
    const previous = console.error;
    console.error = (...args) => errors.push(args.join(' '));
    try {
      const result = await dispatchMorWhatsAppWebhook(
        morMessage('תגדיל ל-15', {
          fetchImpl: async () => {
            throw new Error(`connect ECONNREFUSED ${KLUMIT_SECRET}`);
          },
        })
      );
      assert.equal(result.sent, false);
      assert.equal(result.reason, 'error');
    } finally {
      console.error = previous;
    }
    const logged = errors.join('\n');
    assert.match(logged, /\[redacted\]/);
    assert.equal(logged.includes(KLUMIT_SECRET), false);
    assert.equal(publicWebhookError(new Error(`bad ${FASHION_SECRET}`), FASHION_SECRET).includes(FASHION_SECRET), false);
  });

  it('recognizes Mor by LID, phone, learned JID, or quoted forward, and posts once', async () => {
    const lid = {
      fromMe: false,
      isGroup: false,
      senderPhone: null,
      chatJid: '190065372352624:4@lid',
      senderJid: MOR_MANAGER_LID,
      forwardPhone: MOR_FORWARD_PHONE,
      managerJids: new Set(),
      quotedForwardChat: null,
    };
    const learned = {
      ...lid,
      chatJid: '15550001111@lid',
      senderJid: '15550001111@lid',
      managerJids: new Set(['15550001111@lid']),
    };
    const quoted = {
      ...lid,
      senderPhone: '972501111111',
      chatJid: '972501111111@s.whatsapp.net',
      senderJid: '972501111111@s.whatsapp.net',
      quotedForwardChat: '972509999999@s.whatsapp.net',
    };

    const fashion = recorder();
    const fashionResult = await dispatchMorWhatsAppWebhook(
      morMessage('פאשן לוק', { fetchImpl: fashion.fetchImpl, identity: lid, chatJid: lid.chatJid, senderPhone: null })
    );
    assert.equal(fashionResult.target, 'fashionai');
    assert.equal(fashion.calls.length, 1);
    assert.equal(fashion.calls[0].url, FASHION_URL);
    assert.equal(fashion.calls[0].body.event, 'mor_whatsapp_message');
    assert.equal(fashion.calls[0].body.target, 'fashionai');

    const klumit = recorder();
    await dispatchMorWhatsAppWebhook(
      morMessage('מאושר אבל לא בשבת', { fetchImpl: klumit.fetchImpl, identity: learned, chatJid: learned.chatJid })
    );
    await dispatchMorWhatsAppWebhook(
      morMessage('תגיב היי', { fetchImpl: klumit.fetchImpl, identity: quoted })
    );
    await dispatchMorWhatsAppWebhook(
      morMessage('dmi', { fetchImpl: klumit.fetchImpl, identity: { ...lid, fromMe: true } })
    );
    await dispatchMorWhatsAppWebhook(
      morMessage('פאשן', {
        fetchImpl: klumit.fetchImpl,
        identity: {
          ...lid,
          senderPhone: '972501111111',
          chatJid: '972501111111@s.whatsapp.net',
          senderJid: '972501111111@s.whatsapp.net',
        },
      })
    );
    assert.deepEqual(
      klumit.calls.map((call) => call.url),
      [KLUMIT_URL]
    );
    assert.equal(klumit.calls[0].body.target, 'klumit');
  });

  it('the bridge calls the shared router and does not also call postFashionAiCommand', () => {
    const source = readFileSync(new URL('./index.mjs', import.meta.url), 'utf8');
    assert.equal(source.includes('postFashionAiCommand('), false);
    assert.equal(source.includes('dispatchMorWhatsAppWebhook('), true);
  });

  it('does not throw when the webhook responds with an error status', async () => {
    const result = await dispatchMorWhatsAppWebhook(
      morMessage('תעצור', {
        fetchImpl: async () => ({ ok: false, status: 503 }),
      })
    );
    assert.equal(result.sent, false);
    assert.equal(result.reason, 'http');
    assert.equal(result.status, 503);
  });
});
