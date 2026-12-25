import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { MOR_FORWARD_PHONE, isMorInbound } from './fashion-command.mjs';
import { dispatchMorWhatsAppWebhook } from './mor-webhook.mjs';
import {
  STAFF_MEDIA_URL_TTL_SEC,
  STAFF_SENDER_ROLE,
  addStaffJid,
  dispatchStaffWhatsAppWebhook,
  emptyStaffMapping,
  isStaffInbound,
  parseStaffMapping,
  parseStaffPhones,
  phoneForStaffJid,
  staffPhoneFromIdentity,
  staffWebhookPayload,
} from './staff-webhook.mjs';

const STAFF_PHONE = '972505368461';
const STAFF_LID = '155509998887776@lid';
const KLUMIT_URL = 'https://klumit.example/webhook';
const KLUMIT_SECRET = 'klumit-secret-do-not-log';
const FASHION_URL = 'https://fashion.example/webhook';
const FASHION_SECRET = 'fashion-secret-do-not-log';

const ENV = {
  KLUMIT_BOT_WEBHOOK_URL: KLUMIT_URL,
  KLUMIT_BOT_WEBHOOK_SECRET: KLUMIT_SECRET,
  FASHIONAI_WEBHOOK_URL: FASHION_URL,
  FASHIONAI_WEBHOOK_SECRET: FASHION_SECRET,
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

function mappingWithLid() {
  const mapping = emptyStaffMapping();
  addStaffJid(mapping, STAFF_PHONE, `${STAFF_PHONE}@s.whatsapp.net`);
  addStaffJid(mapping, STAFF_PHONE, STAFF_LID);
  return mapping;
}

function staffIdentity(extra = {}) {
  return {
    fromMe: false,
    isGroup: false,
    senderPhone: STAFF_PHONE,
    chatJid: `${STAFF_PHONE}@s.whatsapp.net`,
    senderJid: `${STAFF_PHONE}@s.whatsapp.net`,
    staffPhones: [STAFF_PHONE],
    staffMapping: mappingWithLid(),
    ...extra,
  };
}

function staffMessage(body, extra = {}) {
  return {
    isStaff: true,
    body,
    messageId: 'wamid.staff.1',
    chatJid: `${STAFF_PHONE}@s.whatsapp.net`,
    senderPhone: STAFF_PHONE,
    senderName: 'Moshe Hayat',
    senderJid: `${STAFF_PHONE}@s.whatsapp.net`,
    timestamp: '2026-12-25T09:00:00.000Z',
    env: ENV,
    ...extra,
  };
}

describe('parseStaffPhones', () => {
  it('reads a comma-separated list and drops the manager phone', () => {
    assert.deepEqual(parseStaffPhones(` ${STAFF_PHONE}, 0505368461, +972-50-536-8461 `), [STAFF_PHONE]);
    assert.deepEqual(parseStaffPhones(`${STAFF_PHONE},${MOR_FORWARD_PHONE}`, { excludePhone: MOR_FORWARD_PHONE }), [
      STAFF_PHONE,
    ]);
    assert.deepEqual(parseStaffPhones(''), []);
    assert.deepEqual(parseStaffPhones(undefined), []);
  });
});

describe('staff LID mapping', () => {
  it('matches a later @lid-only message after the staff phone was learned', () => {
    const mapping = mappingWithLid();
    assert.equal(phoneForStaffJid(mapping, STAFF_LID, [STAFF_PHONE]), STAFF_PHONE);
    assert.equal(phoneForStaffJid(mapping, '155509998887776:4@lid', [STAFF_PHONE]), STAFF_PHONE);
    assert.equal(
      isStaffInbound(
        staffIdentity({
          senderPhone: null,
          chatJid: '155509998887776:4@lid',
          senderJid: STAFF_LID,
        })
      ),
      true
    );
    assert.equal(
      staffPhoneFromIdentity({
        senderPhone: null,
        chatJid: STAFF_LID,
        senderJid: STAFF_LID,
        staffPhones: [STAFF_PHONE],
        staffMapping: mapping,
      }),
      STAFF_PHONE
    );
  });

  it('round-trips staff-jids.json and ignores phones that are no longer configured', () => {
    const loaded = parseStaffMapping({
      byPhone: {
        [STAFF_PHONE]: [`${STAFF_PHONE}@s.whatsapp.net`, STAFF_LID],
        '972509999999': ['15550001111@lid'],
      },
    });
    assert.equal(isStaffInbound(staffIdentity({ staffMapping: loaded, senderPhone: null, chatJid: STAFF_LID, senderJid: STAFF_LID })), true);
    assert.equal(
      isStaffInbound({
        senderPhone: null,
        chatJid: '15550001111@lid',
        senderJid: '15550001111@lid',
        staffPhones: [STAFF_PHONE],
        staffMapping: loaded,
      }),
      false
    );
  });
});

describe('isStaffInbound', () => {
  it('recognizes Moshe by phone and keeps him separate from Mor', () => {
    assert.equal(isStaffInbound(staffIdentity()), true);
    assert.equal(
      isMorInbound({
        fromMe: false,
        isGroup: false,
        senderPhone: STAFF_PHONE,
        chatJid: `${STAFF_PHONE}@s.whatsapp.net`,
        senderJid: `${STAFF_PHONE}@s.whatsapp.net`,
        forwardPhone: MOR_FORWARD_PHONE,
        managerJids: new Set(),
        quotedForwardChat: null,
      }),
      false
    );
    assert.equal(
      isStaffInbound(
        staffIdentity({
          senderPhone: MOR_FORWARD_PHONE,
          chatJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
          senderJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
        })
      ),
      false
    );
  });

  it('does not treat customers, groups, or from_me echoes as staff', () => {
    assert.equal(
      isStaffInbound(
        staffIdentity({
          senderPhone: '972501111111',
          chatJid: '972501111111@s.whatsapp.net',
          senderJid: '972501111111@s.whatsapp.net',
        })
      ),
      false
    );
    assert.equal(isStaffInbound(staffIdentity({ fromMe: true })), false);
    assert.equal(isStaffInbound(staffIdentity({ isGroup: true, chatJid: '123@g.us' })), false);
    assert.equal(isStaffInbound({ staffPhones: [] }), false);
  });
});

describe('dispatchStaffWhatsAppWebhook', () => {
  it('posts staff text to the Klumit bot with sender metadata', async () => {
    const { calls, fetchImpl } = recorder();
    const body = 'נכנס תיק שחור מדגם לונדון';
    const result = await dispatchStaffWhatsAppWebhook(staffMessage(body, { fetchImpl, identity: staffIdentity() }));
    assert.equal(result.sent, true);
    assert.equal(result.target, 'klumit');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, KLUMIT_URL);
    assert.equal(calls[0].headers.Authorization, `Bearer ${KLUMIT_SECRET}`);
    assert.deepEqual(calls[0].body, {
      event: 'staff_whatsapp_message',
      target: 'klumit',
      messageId: 'wamid.staff.1',
      chatJid: `${STAFF_PHONE}@s.whatsapp.net`,
      senderPhone: STAFF_PHONE,
      senderName: 'Moshe Hayat',
      senderRole: STAFF_SENDER_ROLE,
      senderJid: `${STAFF_PHONE}@s.whatsapp.net`,
      body,
      timestamp: '2026-12-25T09:00:00.000Z',
      messageType: null,
      hasMedia: false,
      mediaPath: null,
      mediaUrl: null,
      mediaMime: null,
    });
    assert.equal(JSON.stringify(calls[0]).includes(FASHION_SECRET), false);
  });

  it('posts a bag photo with or without a caption, including the media reference', async () => {
    for (const body of ['', 'התיק החדש במלאי']) {
      const { calls, fetchImpl } = recorder();
      const result = await dispatchStaffWhatsAppWebhook(
        staffMessage(body, {
          fetchImpl,
          identity: staffIdentity(),
          messageId: `img-${body || 'captionless'}`,
          hasMedia: true,
          mediaPath: `${STAFF_PHONE}/wamid.staff.img.jpg`,
          mediaUrl: 'https://supabase.example/signed/bag.jpg',
          mediaMime: 'image/jpeg',
          messageType: 'image',
        })
      );
      assert.equal(result.sent, true);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, KLUMIT_URL);
      assert.equal(calls[0].body.body, body);
      assert.equal(calls[0].body.hasMedia, true);
      assert.equal(calls[0].body.mediaPath, `${STAFF_PHONE}/wamid.staff.img.jpg`);
      assert.equal(calls[0].body.mediaUrl, 'https://supabase.example/signed/bag.jpg');
      assert.equal(calls[0].body.mediaMime, 'image/jpeg');
      assert.equal(calls[0].body.messageType, 'image');
      assert.equal(calls[0].body.senderRole, 'staff');
    }
  });

  it('still posts staff תגיב and fashion prefixes to Klumit, never FashionAI', async () => {
    for (const body of ['תגיב היי', 'פאשן תכיני לוק', 'fashion drop', 'dmi status']) {
      const { calls, fetchImpl } = recorder();
      const result = await dispatchStaffWhatsAppWebhook(
        staffMessage(body, { fetchImpl, identity: staffIdentity(), messageId: `staff-${body}` })
      );
      assert.equal(result.sent, true);
      assert.deepEqual(
        calls.map((call) => call.url),
        [KLUMIT_URL]
      );
      assert.equal(calls[0].body.event, 'staff_whatsapp_message');
      assert.equal(calls[0].body.body, body);
    }
  });

  it('does not post customers, Mor, groups, or from_me echoes', async () => {
    const { calls, fetchImpl } = recorder();
    const customer = await dispatchStaffWhatsAppWebhook(
      staffMessage('מלאי', {
        fetchImpl,
        isStaff: false,
        identity: staffIdentity({
          senderPhone: '972501111111',
          chatJid: '972501111111@s.whatsapp.net',
          senderJid: '972501111111@s.whatsapp.net',
        }),
      })
    );
    const mor = await dispatchStaffWhatsAppWebhook(
      staffMessage('מאושר אבל לא בשבת', {
        fetchImpl,
        isStaff: false,
        identity: staffIdentity({
          senderPhone: MOR_FORWARD_PHONE,
          chatJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
          senderJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
        }),
      })
    );
    const echoed = await dispatchStaffWhatsAppWebhook(staffMessage('מלאי', { fetchImpl, fromMe: true, isStaff: true }));
    assert.equal(customer.reason, 'not_routed');
    assert.equal(mor.reason, 'not_routed');
    assert.equal(echoed.reason, 'not_routed');
    assert.equal(calls.length, 0);
  });

  it('does not change Mor webhook routing', async () => {
    const { calls, fetchImpl } = recorder();
    const result = await dispatchMorWhatsAppWebhook({
      fromMe: false,
      isManager: true,
      body: 'מאושר אבל לא בשבת',
      messageId: 'wamid.mor.1',
      chatJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
      senderPhone: MOR_FORWARD_PHONE,
      senderName: 'Mor Hayat',
      timestamp: '2026-12-12T10:00:00.000Z',
      env: ENV,
      fetchImpl,
    });
    assert.equal(result.sent, true);
    assert.equal(result.target, 'klumit');
    assert.equal(calls[0].body.event, 'mor_whatsapp_message');
    assert.equal(calls[0].body.senderRole, undefined);
    assert.equal(calls[0].body.hasMedia, undefined);
  });

  it('skips the POST when the Klumit URL or secret is missing, and does not call FashionAI', async () => {
    const { calls, fetchImpl } = recorder();
    const result = await dispatchStaffWhatsAppWebhook(
      staffMessage('מלאי', {
        fetchImpl,
        identity: staffIdentity(),
        env: { ...ENV, KLUMIT_BOT_WEBHOOK_SECRET: '  ' },
      })
    );
    assert.equal(result.reason, 'unconfigured');
    assert.equal(calls.length, 0);
  });

  it('does not post a duplicate staff message id', async () => {
    const { calls, fetchImpl } = recorder();
    const seenIds = new Set();
    const first = await dispatchStaffWhatsAppWebhook(staffMessage('מלאי', { fetchImpl, seenIds, identity: staffIdentity() }));
    const second = await dispatchStaffWhatsAppWebhook(staffMessage('מלאי', { fetchImpl, seenIds, identity: staffIdentity() }));
    const replay = await dispatchStaffWhatsAppWebhook(staffMessage('מלאי', { fetchImpl, fresh: false, identity: staffIdentity() }));
    assert.equal(first.sent, true);
    assert.equal(second.reason, 'duplicate');
    assert.equal(replay.reason, 'duplicate');
    assert.equal(calls.length, 1);
  });

  it('redacts the secret when fetch throws', async () => {
    const errors = [];
    const previous = console.error;
    console.error = (...args) => errors.push(args.join(' '));
    try {
      const result = await dispatchStaffWhatsAppWebhook(
        staffMessage('מלאי', {
          identity: staffIdentity(),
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
  });
});

describe('staffWebhookPayload', () => {
  it('always marks the sender as staff', () => {
    const payload = staffWebhookPayload({ senderPhone: STAFF_PHONE, body: 'עדכון' });
    assert.equal(payload.senderRole, 'staff');
    assert.equal(payload.event, 'staff_whatsapp_message');
    assert.equal(STAFF_MEDIA_URL_TTL_SEC, 24 * 60 * 60);
  });
});

describe('bridge staff wiring', () => {
  it('keeps staff JIDs out of manager-jids.json and does not forward staff chats to Mor', () => {
    const source = readFileSync(new URL('./index.mjs', import.meta.url), 'utf8');
    assert.equal(source.includes('staff-jids.json'), true);
    assert.equal(source.includes('dispatchStaffWhatsAppWebhook('), true);
    assert.equal(source.includes('STAFF_WEBHOOK_PHONES'), true);
    assert.equal(source.includes('rememberManagerJid(staff'), false);

    const staffStart = source.indexOf('Staff inventory updates');
    const customerStart = source.indexOf('Customer message → forward to manager');
    assert.ok(staffStart > 0 && customerStart > staffStart);
    const staffBranch = source.slice(staffStart, customerStart);
    assert.equal(staffBranch.includes('handleManagerCommand'), false);
    assert.equal(staffBranch.includes('dispatchMorWhatsAppWebhook'), false);
    assert.equal(staffBranch.includes('rememberManagerJid'), false);
    assert.equal(staffBranch.includes('sendToManager'), false);
    assert.match(staffBranch, /return;/);
  });
});
