import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, it } from 'node:test';
import {
  authorizeBearer,
  classifyRecipient,
  collectTargets,
  deliveryMode,
  evaluateAdminNotify,
  handleAdminNotifyHttp,
  normalizeLid,
  normalizePhone,
  parseAdminNotifyBody,
  resolveNotifyToken,
  sendFirstAccepted,
} from './admin-notify.mjs';

const MANAGER = '15551230000';
const MANAGER_JID = `${MANAGER}@s.whatsapp.net`;

describe('authorizeBearer', () => {
  it('fails closed when the token is missing', () => {
    assert.equal(authorizeBearer('Bearer secret', ''), 'unconfigured');
    assert.equal(authorizeBearer('Bearer secret', undefined), 'unconfigured');
  });

  it('rejects a missing or mismatched bearer without throwing on length differences', () => {
    assert.equal(authorizeBearer(undefined, 'secret'), 'unauthorized');
    assert.equal(authorizeBearer('Bearer no', 'secret'), 'unauthorized');
    assert.equal(authorizeBearer('Bearer secret-but-longer', 'secret'), 'unauthorized');
    assert.equal(authorizeBearer('bearer secret', 'secret'), 'unauthorized');
  });

  it('accepts the exact bearer token', () => {
    assert.equal(authorizeBearer('Bearer secret', 'secret'), 'ok');
  });
});

describe('resolveNotifyToken', () => {
  it('prefers a dedicated token and otherwise reuses ADMIN_KEY', () => {
    assert.equal(resolveNotifyToken('  dedicated  ', 'admin-key'), 'dedicated');
    assert.equal(resolveNotifyToken('', 'admin-key'), 'admin-key');
    assert.equal(resolveNotifyToken('   ', 'admin-key'), 'admin-key');
    assert.equal(resolveNotifyToken(undefined, 'admin-key'), 'admin-key');
    assert.equal(resolveNotifyToken(undefined, ''), '');
  });
});

describe('parseAdminNotifyBody', () => {
  it('requires a non-empty message and defaults to the manager', () => {
    assert.deepEqual(parseAdminNotifyBody({ message: '  קופון אושר  ' }), {
      message: 'קופון אושר',
      to: null,
    });
    assert.deepEqual(parseAdminNotifyBody({ message: 'hi', to: '  ' }), { message: 'hi', to: null });
    assert.deepEqual(parseAdminNotifyBody({ message: 'hi', to: null }), { message: 'hi', to: null });
  });

  it('rejects empty, non-string, and invalid recipients', () => {
    assert.deepEqual(parseAdminNotifyBody({}), { error: 'missing_message' });
    assert.deepEqual(parseAdminNotifyBody({ message: '   ' }), { error: 'missing_message' });
    assert.deepEqual(parseAdminNotifyBody({ message: 1 }), { error: 'missing_message' });
    assert.deepEqual(parseAdminNotifyBody(null), { error: 'invalid_json' });
    assert.deepEqual(parseAdminNotifyBody(['hi']), { error: 'invalid_json' });
    assert.deepEqual(parseAdminNotifyBody({ message: 'hi', to: 15551230000 }), { error: 'invalid_to' });
    assert.deepEqual(parseAdminNotifyBody({ message: 'hi', to: 'not a number' }), { error: 'invalid_to' });
  });

  it('keeps an explicit recipient and caps the message', () => {
    const parsed = parseAdminNotifyBody({ message: ` ${'א'.repeat(5000)} `, to: '+1 555 123 0001' });
    assert.equal(parsed.to, '+1 555 123 0001');
    assert.equal(parsed.message.length, 4000);
  });
});

describe('recipient routing', () => {
  it('normalizes phones and LIDs the same way the forwarder does', () => {
    assert.equal(normalizePhone('0501234567'), '972501234567');
    assert.equal(normalizePhone('+1 555-123-0000'), '15551230000');
    assert.equal(normalizeLid('123'), '123@lid');
    assert.equal(normalizeLid('123@lid'), '123@lid');
    assert.equal(normalizeLid(''), null);
  });

  it('classifies phones and JIDs', () => {
    assert.deepEqual(classifyRecipient(null), { type: 'default' });
    assert.deepEqual(classifyRecipient('15551230001'), { type: 'phone', phone: '15551230001' });
    assert.equal(classifyRecipient('12345'), null);
    assert.deepEqual(classifyRecipient('15551230001@s.whatsapp.net'), {
      type: 'jid',
      jid: '15551230001@s.whatsapp.net',
      phone: '15551230001',
    });
    assert.deepEqual(classifyRecipient('999@lid'), { type: 'jid', jid: '999@lid', phone: null });
    assert.equal(classifyRecipient('999@evil.com'), null);
  });

  it('sends an omitted or manager address through the learned manager path', () => {
    const ctx = {
      forwardPhone: MANAGER,
      forwardJid: MANAGER_JID,
      managerJids: ['111@lid'],
      resolvedForwardJid: '111@lid',
    };
    assert.deepEqual(deliveryMode(null, ctx), { mode: 'manager' });
    assert.deepEqual(deliveryMode(MANAGER, ctx), { mode: 'manager' });
    assert.deepEqual(deliveryMode('111@lid', ctx), { mode: 'manager' });
    assert.deepEqual(deliveryMode('15551239999', ctx), { mode: 'phone', phone: '15551239999' });
    assert.deepEqual(deliveryMode('222@lid', ctx), { mode: 'direct', jid: '222@lid' });
    assert.deepEqual(deliveryMode('nope', ctx), { error: 'invalid_to' });
  });

  it('orders manager targets as learned, mapped LID, lookup LID, phone JID', () => {
    assert.deepEqual(
      collectTargets({
        learned: ['111@lid', MANAGER_JID],
        mappedLid: '222@lid',
        lookup: { exists: true, lid: '333', jid: MANAGER_JID },
        pnJid: MANAGER_JID,
        extra: ['111@lid', '444@lid'],
      }),
      ['111@lid', MANAGER_JID, '222@lid', '333@lid', '444@lid']
    );
  });
});

describe('sendFirstAccepted', () => {
  it('skips a JID that rejects the send and returns the one that accepts', async () => {
    const tried = [];
    const result = await sendFirstAccepted(
      ['111@lid', '222@s.whatsapp.net'],
      async (jid) => {
        tried.push(jid);
        if (jid === '111@lid') throw new Error('bad-request');
        return { key: { id: 'abc' } };
      }
    );
    assert.deepEqual(tried, ['111@lid', '222@s.whatsapp.net']);
    assert.equal(result.jid, '222@s.whatsapp.net');
    assert.equal(result.sent.key.id, 'abc');
  });

  it('throws the last error when every candidate fails', async () => {
    await assert.rejects(
      sendFirstAccepted(['111@lid'], async () => {
        throw new Error('bad-request');
      }),
      /bad-request/
    );
    await assert.rejects(sendFirstAccepted([], async () => ({})), /no_forward_targets/);
  });
});

describe('evaluateAdminNotify', () => {
  it('returns 503, 401, and 400 before sending', async () => {
    const send = async () => {
      throw new Error('should not send');
    };
    assert.equal((await evaluateAdminNotify({ authorization: 'Bearer x', token: '', connected: true, body: { message: 'hi' }, send })).status, 503);
    assert.equal(
      (await evaluateAdminNotify({ authorization: 'Bearer no', token: 'secret', connected: true, body: { message: 'hi' }, send })).status,
      401
    );
    assert.equal(
      (await evaluateAdminNotify({ authorization: 'Bearer secret', token: 'secret', connected: false, body: { message: 'hi' }, send })).body
        .reason,
      'whatsapp_not_connected'
    );
    assert.equal(
      (await evaluateAdminNotify({ authorization: 'Bearer secret', token: 'secret', connected: true, body: { message: ' ' }, send })).body
        .reason,
      'missing_message'
    );
  });

  it('returns the destination JID or a send failure', async () => {
    const ok = await evaluateAdminNotify({
      authorization: 'Bearer secret',
      token: 'secret',
      connected: true,
      body: { message: 'story published' },
      send: async ({ message, to }) => {
        assert.equal(message, 'story published');
        assert.equal(to, null);
        return '111@lid';
      },
    });
    assert.deepEqual(ok, { status: 200, body: { ok: true, to: '111@lid' } });

    const failed = await evaluateAdminNotify({
      authorization: 'Bearer secret',
      token: 'secret',
      connected: true,
      body: { message: 'hi' },
      send: async () => {
        throw new Error('sendToManager_exhausted');
      },
    });
    assert.equal(failed.status, 500);
    assert.equal(failed.body.reason, 'send_failed');
    assert.equal(failed.body.detail, 'sendToManager_exhausted');
  });
});

describe('POST /admin/notify', () => {
  function start(deps) {
    const server = http.createServer((req, res) => {
      handleAdminNotifyHttp(req, res, deps);
    });
    return new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve(server));
    });
  }

  async function request(port, { method = 'POST', token, body, raw, auth } = {}) {
    const headers = { 'content-type': 'application/json' };
    if (auth !== undefined) headers.authorization = auth;
    else if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetch(`http://127.0.0.1:${port}/admin/notify`, {
      method,
      headers,
      body: method === 'GET' ? undefined : raw !== undefined ? raw : JSON.stringify(body ?? {}),
    });
    const json = await res.json();
    return { status: res.status, json, allow: res.headers.get('allow') };
  }

  it('does not touch WhatsApp when auth fails or the socket is down', async () => {
    let delivers = 0;
    let connectedChecks = 0;
    const server = await start({
      token: 'secret',
      isConnected: () => {
        connectedChecks += 1;
        return false;
      },
      deliver: async () => {
        delivers += 1;
        return '111@lid';
      },
    });
    try {
      const port = server.address().port;
      const unauth = await request(port, { token: 'nope', body: { message: 'hi' } });
      assert.equal(unauth.status, 401);
      assert.deepEqual(unauth.json, { ok: false, reason: 'unauthorized' });
      assert.equal(connectedChecks, 0);

      const down = await request(port, { token: 'secret', body: { message: 'hi' } });
      assert.equal(down.status, 503);
      assert.equal(down.json.reason, 'whatsapp_not_connected');
      assert.equal(delivers, 0);

      const method = await request(port, { method: 'GET', token: 'secret' });
      assert.equal(method.status, 405);
      assert.equal(method.allow, 'POST');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('sends to the manager by default and to an explicit recipient when asked', async () => {
    const sent = [];
    const server = await start({
      token: 'secret',
      isConnected: () => true,
      deliver: async ({ message, to }) => {
        sent.push({ message, to });
        return to ? '15551239999@s.whatsapp.net' : '111@lid';
      },
      onSent: () => {},
    });
    try {
      const port = server.address().port;
      const manager = await request(port, { token: 'secret', body: { message: 'קופון אושר' } });
      assert.deepEqual(manager.json, { ok: true, to: '111@lid' });

      const explicit = await request(port, {
        token: 'secret',
        body: { message: 'סטורי פורסם', to: '15551239999' },
      });
      assert.equal(explicit.status, 200);
      assert.deepEqual(sent, [
        { message: 'קופון אושר', to: null },
        { message: 'סטורי פורסם', to: '15551239999' },
      ]);

      const bad = await request(port, { token: 'secret', raw: '{', });
      assert.equal(bad.status, 400);
      assert.equal(bad.json.reason, 'invalid_json');

      const huge = await request(port, { token: 'secret', raw: `{"message":"${'a'.repeat(21_000)}"}` });
      assert.equal(huge.status, 413);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('returns 503 when no admin token is configured', async () => {
    const server = await start({
      token: resolveNotifyToken(undefined, ''),
      isConnected: () => true,
      deliver: async () => '111@lid',
    });
    try {
      const res = await request(server.address().port, { token: 'anything', body: { message: 'hi' } });
      assert.equal(res.status, 503);
      assert.equal(res.json.reason, 'admin_token_not_configured');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
