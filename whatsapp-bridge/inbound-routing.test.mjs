import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  CIPHERTEXT_STUB_TYPE,
  LIVE_APPEND_MAX_AGE_MS,
  STAFF_APPEND_CATCHUP_MS,
  inboundForwardDecision,
  isUndecryptableStub,
  routeStaffInboundWebhook,
  staffWebhookAlreadyHandled,
  staffWebhookShouldPost,
} from './inbound-routing.mjs';
import { addStaffJid, emptyStaffMapping } from './staff-webhook.mjs';

const STAFF_PHONE = '972505368461';
const CUSTOMER_PHONE = '972501111111';
const KLUMIT_URL = 'https://klumit.example/webhook';
const KLUMIT_SECRET = 'klumit-secret-do-not-log';
const NOW = Date.parse('2026-12-25T17:16:00.000Z');

const ENV = {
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
    });
    return { ok: true, status: 200 };
  };
  return { calls, fetchImpl };
}

function mapping() {
  const staffMapping = emptyStaffMapping();
  addStaffJid(staffMapping, STAFF_PHONE, `${STAFF_PHONE}@s.whatsapp.net`);
  return staffMapping;
}

function staffIdentity() {
  return {
    fromMe: false,
    isGroup: false,
    senderPhone: STAFF_PHONE,
    chatJid: `${STAFF_PHONE}@s.whatsapp.net`,
    senderJid: `${STAFF_PHONE}@s.whatsapp.net`,
    staffPhones: [STAFF_PHONE],
    staffMapping: mapping(),
  };
}

function unixSecondsAgo(ageMs, now = NOW) {
  return Math.floor((now - ageMs) / 1000);
}

function staffMsg({ id = 'wamid.staff.late', ageMs = 15 * 60_000, text = 'נכנס תיק שחור', extra = {} } = {}) {
  return {
    key: {
      id,
      remoteJid: `${STAFF_PHONE}@s.whatsapp.net`,
      fromMe: false,
    },
    message: { conversation: text },
    messageTimestamp: unixSecondsAgo(ageMs),
    pushName: 'Moshe Hayat',
    ...extra,
  };
}

function stubMsg({ id = 'wamid.staff.late' } = {}) {
  return {
    key: {
      id,
      remoteJid: `${STAFF_PHONE}@s.whatsapp.net`,
      fromMe: false,
    },
    message: null,
    messageStubType: CIPHERTEXT_STUB_TYPE,
    messageTimestamp: unixSecondsAgo(12 * 60_000),
    pushName: 'Moshe Hayat',
  };
}

async function routeStaff(msg, extra = {}) {
  const { calls, fetchImpl } = extra.recorder || recorder();
  const result = await routeStaffInboundWebhook({
    msg,
    upsertType: extra.upsertType ?? 'append',
    now: extra.now ?? NOW,
    isStaff: extra.isStaff ?? true,
    forwardedAt: extra.forwardedAt ?? null,
    seenIds: extra.seenIds ?? new Set(),
    identity: extra.identity ?? staffIdentity(),
    body: extra.body ?? msg?.message?.conversation ?? '',
    senderPhone: STAFF_PHONE,
    senderName: 'Moshe Hayat',
    senderJid: `${STAFF_PHONE}@s.whatsapp.net`,
    timestamp: '2026-12-25T17:04:00.000Z',
    env: ENV,
    fetchImpl,
  });
  return { result, calls, fetchImpl };
}

describe('inboundForwardDecision', () => {
  it('forwards a 15-minute-old staff append and a 2-hour-old staff append', () => {
    for (const ageMs of [15 * 60_000, 2 * 60 * 60_000]) {
      const decision = inboundForwardDecision({
        upsertType: 'append',
        messageTimestamp: unixSecondsAgo(ageMs),
        isStaff: true,
        now: NOW,
      });
      assert.equal(decision.forward, true);
      assert.equal(decision.reason, 'staff_catchup');
    }
  });

  it('still skips a staff append older than 24 hours', () => {
    const decision = inboundForwardDecision({
      upsertType: 'append',
      messageTimestamp: unixSecondsAgo(STAFF_APPEND_CATCHUP_MS + 60_000),
      isStaff: true,
      now: NOW,
    });
    assert.equal(decision.forward, false);
    assert.equal(decision.reason, 'skip_old_staff_append');
  });

  it('keeps the 3-minute append window for non-staff senders', () => {
    const fresh = inboundForwardDecision({
      upsertType: 'append',
      messageTimestamp: unixSecondsAgo(LIVE_APPEND_MAX_AGE_MS - 5_000),
      isStaff: false,
      now: NOW,
    });
    const stale = inboundForwardDecision({
      upsertType: 'append',
      messageTimestamp: unixSecondsAgo(LIVE_APPEND_MAX_AGE_MS + 5_000),
      isStaff: false,
      now: NOW,
    });
    assert.equal(fresh.forward, true);
    assert.equal(stale.forward, false);
    assert.equal(stale.reason, 'skip_old_append');
  });
});

describe('late staff append webhook', () => {
  it('posts a 15-minute-old staff append to the Klumit bot', async () => {
    const { result, calls } = await routeStaff(staffMsg({ ageMs: 15 * 60_000 }));
    assert.equal(result.sent, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, KLUMIT_URL);
    assert.equal(calls[0].body.event, 'staff_whatsapp_message');
    assert.equal(calls[0].body.senderPhone, STAFF_PHONE);
    assert.equal(calls[0].body.messageId, 'wamid.staff.late');
    assert.equal(calls[0].body.body, 'נכנס תיק שחור');
  });

  it('posts a 2-hour-old staff append to the Klumit bot', async () => {
    const { result, calls } = await routeStaff(staffMsg({ id: 'wamid.staff.2h', ageMs: 2 * 60 * 60_000 }));
    assert.equal(result.sent, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].body.messageId, 'wamid.staff.2h');
  });

  it('does not post a staff append older than 24 hours', async () => {
    const { result, calls } = await routeStaff(
      staffMsg({ id: 'wamid.staff.ancient', ageMs: STAFF_APPEND_CATCHUP_MS + 60_000 })
    );
    assert.equal(result.sent, false);
    assert.equal(result.reason, 'skip_old_staff_append');
    assert.equal(calls.length, 0);
  });

  it('does not post a non-staff append older than 3 minutes', async () => {
    const msg = {
      key: { id: 'wamid.customer.late', remoteJid: `${CUSTOMER_PHONE}@s.whatsapp.net`, fromMe: false },
      message: { conversation: 'יש תיק?' },
      messageTimestamp: unixSecondsAgo(15 * 60_000),
    };
    const decision = inboundForwardDecision({
      upsertType: 'append',
      messageTimestamp: msg.messageTimestamp,
      isStaff: false,
      now: NOW,
    });
    assert.equal(decision.forward, false);
    assert.equal(decision.reason, 'skip_old_append');

    const { result, calls } = await routeStaff(msg, {
      isStaff: false,
      identity: {
        fromMe: false,
        isGroup: false,
        senderPhone: CUSTOMER_PHONE,
        chatJid: `${CUSTOMER_PHONE}@s.whatsapp.net`,
        senderJid: `${CUSTOMER_PHONE}@s.whatsapp.net`,
        staffPhones: [STAFF_PHONE],
        staffMapping: mapping(),
      },
      senderPhone: CUSTOMER_PHONE,
    });
    assert.equal(result.sent, false);
    assert.equal(calls.length, 0);
  });

  it('does not fire the staff webhook twice for a replayed late append', async () => {
    const seenIds = new Set();
    const rec = recorder();
    const msg = staffMsg({ id: 'wamid.staff.replay', ageMs: 15 * 60_000 });

    const first = await routeStaff(msg, { seenIds, recorder: rec });
    assert.equal(first.result.sent, true);
    assert.equal(rec.calls.length, 1);

    const replaySameProcess = await routeStaff(msg, { seenIds, recorder: rec });
    assert.equal(replaySameProcess.result.sent, false);
    assert.equal(replaySameProcess.result.reason, 'duplicate');
    assert.equal(rec.calls.length, 1);

    const replayAfterRestart = await routeStaff(msg, {
      seenIds: new Set(),
      forwardedAt: '2026-12-25T17:16:05.000Z',
      recorder: rec,
    });
    assert.equal(replayAfterRestart.result.sent, false);
    assert.equal(replayAfterRestart.result.reason, 'duplicate');
    assert.equal(rec.calls.length, 1);
    assert.equal(
      staffWebhookAlreadyHandled({
        forwardedAt: '2026-12-25T17:16:05.000Z',
        seenIds: new Set(),
        messageId: msg.key.id,
      }),
      true
    );
  });

  it('catch-up posts a previously dropped late staff row, and skips an on-time live duplicate', () => {
    assert.equal(
      staffWebhookShouldPost({
        inserted: true,
        forwardedAt: null,
        decisionReason: 'staff_catchup',
      }),
      true
    );
    assert.equal(
      staffWebhookShouldPost({
        inserted: false,
        forwardedAt: null,
        createdAt: '2026-12-25T17:16:00.000Z',
        waTimestamp: '2026-12-25T17:04:00.000Z',
        decisionReason: 'staff_catchup',
      }),
      true
    );
    assert.equal(
      staffWebhookShouldPost({
        inserted: false,
        forwardedAt: null,
        createdAt: '2026-12-25T17:04:02.000Z',
        waTimestamp: '2026-12-25T17:04:00.000Z',
        decisionReason: 'staff_catchup',
      }),
      false
    );
    assert.equal(
      staffWebhookShouldPost({
        inserted: false,
        forwardedAt: '2026-12-25T17:16:05.000Z',
        createdAt: '2026-12-25T17:16:00.000Z',
        waTimestamp: '2026-12-25T17:04:00.000Z',
        decisionReason: 'staff_catchup',
      }),
      false
    );
  });
});

describe('undecryptable stub then readable copy', () => {
  it('does not treat a ciphertext stub as readable content', () => {
    assert.equal(isUndecryptableStub(stubMsg()), true);
    assert.equal(isUndecryptableStub({ message: null, messageStubType: 2 }), true);
    assert.equal(isUndecryptableStub(staffMsg()), false);
  });

  it('ignores a stub without claiming the id, then posts the later readable copy', async () => {
    const seenIds = new Set();
    const rec = recorder();
    const id = 'wamid.staff.stub-then-read';

    const stub = await routeStaff(stubMsg({ id }), { seenIds, recorder: rec, upsertType: 'append' });
    assert.equal(stub.result.sent, false);
    assert.equal(stub.result.reason, 'undecryptable');
    assert.equal(stub.result.claimed, false);
    assert.equal(seenIds.has(id), false);
    assert.equal(rec.calls.length, 0);

    const readableAppend = await routeStaff(staffMsg({ id, ageMs: 12 * 60_000 }), {
      seenIds,
      recorder: rec,
      upsertType: 'append',
    });
    assert.equal(readableAppend.result.sent, true);
    assert.equal(rec.calls.length, 1);
    assert.equal(rec.calls[0].body.messageId, id);

    const readableUpdate = await routeStaff(staffMsg({ id, ageMs: 12 * 60_000 }), {
      seenIds,
      recorder: rec,
      upsertType: 'notify',
    });
    assert.equal(readableUpdate.result.reason, 'duplicate');
    assert.equal(rec.calls.length, 1);
  });
});

describe('bridge inbound wiring', () => {
  it('lets staff catch-up run before the old-append skip and never claims stub ids', () => {
    const source = readFileSync(new URL('./index.mjs', import.meta.url), 'utf8');
    assert.equal(source.includes('inboundForwardDecision'), true);
    assert.equal(source.includes('isUndecryptableStub'), true);
    assert.equal(source.includes('STAFF_APPEND_CATCHUP_MS') || source.includes('staff_catchup'), true);
    assert.equal(source.includes('forwarded_at'), true);

    const stubReturn = source.indexOf('ignored unparsed message');
    const staffIds = source.indexOf('staffWebhookIds');
    assert.ok(stubReturn > 0 && staffIds > 0);

    const handleAt = source.indexOf('async function handleMessage');
    const handleSrc = source.slice(handleAt);
    const identifyAt = handleSrc.indexOf('identifyStaffSender(');
    const decisionAt = handleSrc.indexOf('inboundForwardDecision(');
    const staffWebhookAt = handleSrc.indexOf('dispatchStaffWhatsAppWebhook(');
    assert.ok(identifyAt > 0 && decisionAt > identifyAt);
    assert.ok(staffWebhookAt > decisionAt);
    assert.equal(handleSrc.includes('staffWebhookShouldPost('), true);
    const staffStart = handleSrc.indexOf('Staff inventory updates');
    const customerStart = handleSrc.indexOf('Customer message → forward to manager');
    const staffBranch = handleSrc.slice(staffStart, customerStart);
    assert.equal(staffBranch.includes('fresh: shouldPost'), true);
    assert.equal(staffBranch.includes('forwarded_at'), true);

    const unparsedBlock = source.slice(source.indexOf('if (!parsed)'), source.indexOf('const quotedId'));
    assert.equal(unparsedBlock.includes('staffWebhookIds'), false);
    assert.equal(unparsedBlock.includes('morWebhookIds'), false);
    assert.match(unparsedBlock, /return;/);
  });
});
