import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { MOR_FORWARD_PHONE, isMorInbound } from './fashion-command.mjs';
import { dispatchMorWhatsAppWebhook } from './mor-webhook.mjs';
import {
  messageWithUnwrappedContent,
  parseMessageContent,
  quotedStanzaId,
  unwrapMessageContent,
} from './message-content.mjs';
import {
  addStaffJid,
  dispatchStaffWhatsAppWebhook,
  emptyStaffMapping,
  isStaffInbound,
} from './staff-webhook.mjs';

const STAFF_PHONE = '972505368461';
const STAFF_LID = '144104944042007@lid';
const KLUMIT_URL = 'https://klumit.example/webhook';
const KLUMIT_SECRET = 'klumit-secret-do-not-log';
const ENV = {
  KLUMIT_BOT_WEBHOOK_URL: KLUMIT_URL,
  KLUMIT_BOT_WEBHOOK_SECRET: KLUMIT_SECRET,
};

function recorder() {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, body: JSON.parse(opts.body) });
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

describe('unwrapMessageContent', () => {
  it('unwraps disappearing-message text and image captions', () => {
    const text = parseMessageContent({
      ephemeralMessage: { message: { conversation: 'הכחול ישנו במלאי' } },
    });
    assert.deepEqual(text, { type: 'text', text: 'הכחול ישנו במלאי' });

    const image = parseMessageContent({
      ephemeralMessage: {
        message: { imageMessage: { caption: 'התיק הכחול במלאי', mimetype: 'image/jpeg' } },
      },
    });
    assert.equal(image.type, 'image');
    assert.equal(image.text, 'התיק הכחול במלאי');
    assert.equal(image.media.kind, 'image');
    assert.equal(image.media.mime, 'image/jpeg');
  });

  it('unwraps nested view-once, document-with-caption, edited, and device-sent envelopes', () => {
    assert.equal(
      parseMessageContent({
        viewOnceMessageV2: { message: { imageMessage: { caption: 'once', mimetype: 'image/jpeg' } } },
      }).text,
      'once'
    );
    assert.equal(
      parseMessageContent({
        viewOnceMessageV2Extension: { message: { conversation: 'extension' } },
      }).text,
      'extension'
    );
    assert.equal(
      parseMessageContent({
        documentWithCaptionMessage: {
          message: { documentMessage: { caption: 'מלאי.pdf', mimetype: 'application/pdf', fileName: 'stock.pdf' } },
        },
      }).text,
      'מלאי.pdf'
    );
    assert.equal(
      parseMessageContent({
        ephemeralMessage: {
          message: { editedMessage: { message: { conversation: 'תוקן במלאי' } } },
        },
      }).text,
      'תוקן במלאי'
    );
    assert.equal(
      parseMessageContent({
        deviceSentMessage: { destinationJid: STAFF_LID, message: { extendedTextMessage: { text: 'מהמכשיר' } } },
      }).text,
      'מהמכשיר'
    );
  });

  it('leaves ordinary text unchanged and ignores protocol envelopes', () => {
    assert.deepEqual(parseMessageContent({ conversation: 'שלום' }), { type: 'text', text: 'שלום' });
    assert.equal(parseMessageContent({ protocolMessage: { type: 3 } }), null);
    assert.equal(parseMessageContent(null), null);
    assert.deepEqual(unwrapMessageContent({ conversation: 'שלום' }), { conversation: 'שלום' });
  });

  it('exposes unwrapped media for download and reads a quoted stanza from an envelope', () => {
    const wrapped = {
      key: { id: 'wamid.img' },
      message: {
        ephemeralMessage: {
          message: {
            imageMessage: {
              caption: 'תיק',
              mimetype: 'image/jpeg',
              contextInfo: { stanzaId: 'quoted-1' },
            },
          },
        },
      },
    };
    const unwrapped = messageWithUnwrappedContent(wrapped);
    assert.equal(unwrapped.message.imageMessage.caption, 'תיק');
    assert.equal(unwrapped.message.ephemeralMessage, undefined);
    assert.equal(quotedStanzaId(wrapped.message), 'quoted-1');
  });
});

describe('staff and manager disappearing-message routing', () => {
  it('posts an ephemeral staff reply, including a @lid-only Moshe chat', async () => {
    const parsed = parseMessageContent({
      ephemeralMessage: { message: { extendedTextMessage: { text: 'הכחול ישנו במלאי' } } },
    });
    const identity = {
      fromMe: false,
      isGroup: false,
      senderPhone: null,
      chatJid: STAFF_LID,
      senderJid: STAFF_LID,
      staffPhones: [STAFF_PHONE],
      staffMapping: mappingWithLid(),
    };
    assert.equal(isStaffInbound(identity), true);
    assert.equal(
      isMorInbound({
        fromMe: false,
        isGroup: false,
        senderPhone: null,
        chatJid: STAFF_LID,
        senderJid: STAFF_LID,
        forwardPhone: MOR_FORWARD_PHONE,
        managerJids: new Set(),
        quotedForwardChat: null,
      }),
      false
    );

    const { calls, fetchImpl } = recorder();
    const result = await dispatchStaffWhatsAppWebhook({
      identity,
      body: parsed.text,
      messageId: 'wamid.staff.ephemeral',
      chatJid: STAFF_LID,
      senderPhone: STAFF_PHONE,
      senderName: 'Moshe Hayat',
      senderJid: STAFF_LID,
      timestamp: '2026-12-25T10:20:00.000Z',
      messageType: parsed.type,
      env: ENV,
      fetchImpl,
    });
    assert.equal(result.sent, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].body.event, 'staff_whatsapp_message');
    assert.equal(calls[0].body.body, 'הכחול ישנו במלאי');
    assert.equal(calls[0].body.chatJid, STAFF_LID);
    assert.equal(calls[0].body.senderPhone, STAFF_PHONE);
  });

  it('posts an ephemeral staff image caption with media metadata', async () => {
    const parsed = parseMessageContent({
      ephemeralMessage: {
        message: { imageMessage: { caption: 'התיק הכחול במלאי', mimetype: 'image/jpeg' } },
      },
    });
    const { calls, fetchImpl } = recorder();
    const result = await dispatchStaffWhatsAppWebhook({
      identity: {
        fromMe: false,
        isGroup: false,
        senderPhone: STAFF_PHONE,
        chatJid: STAFF_LID,
        senderJid: STAFF_LID,
        staffPhones: [STAFF_PHONE],
        staffMapping: mappingWithLid(),
      },
      body: parsed.text,
      messageId: 'wamid.staff.ephemeral.img',
      chatJid: STAFF_LID,
      senderPhone: STAFF_PHONE,
      senderJid: STAFF_LID,
      timestamp: '2026-12-25T10:20:00.000Z',
      hasMedia: true,
      mediaPath: `${STAFF_PHONE}/wamid.staff.ephemeral.img.jpg`,
      mediaMime: parsed.media.mime,
      messageType: parsed.type,
      env: ENV,
      fetchImpl,
    });
    assert.equal(result.sent, true);
    assert.equal(calls[0].body.body, 'התיק הכחול במלאי');
    assert.equal(calls[0].body.hasMedia, true);
    assert.equal(calls[0].body.messageType, 'image');
  });

  it('still routes an ephemeral manager message to the Klumit bot', async () => {
    const parsed = parseMessageContent({
      ephemeralMessage: { message: { conversation: 'מאושר אבל לא בשבת' } },
    });
    const { calls, fetchImpl } = recorder();
    const result = await dispatchMorWhatsAppWebhook({
      fromMe: false,
      isManager: true,
      body: parsed.text,
      messageId: 'wamid.mor.ephemeral',
      chatJid: `${MOR_FORWARD_PHONE}@s.whatsapp.net`,
      senderPhone: MOR_FORWARD_PHONE,
      senderName: 'Mor Hayat',
      timestamp: '2026-12-25T10:20:00.000Z',
      env: ENV,
      fetchImpl,
    });
    assert.equal(result.sent, true);
    assert.equal(result.target, 'klumit');
    assert.equal(calls[0].body.event, 'mor_whatsapp_message');
    assert.equal(calls[0].body.body, 'מאושר אבל לא בשבת');
  });
});

describe('bridge envelope wiring', () => {
  it('parses unwrapped content, downloads unwrapped media, and handles message updates', () => {
    const source = readFileSync(new URL('./index.mjs', import.meta.url), 'utf8');
    assert.equal(source.includes('parseMessageContent'), true);
    assert.equal(source.includes('messageWithUnwrappedContent'), true);
    assert.equal(source.includes("sock.ev.on('messages.update'"), true);
    assert.equal(source.includes('flushBufferedEvents'), true);
    assert.equal(source.includes('ignored unparsed message'), true);
    assert.equal(source.includes('staff webhook'), true);
  });
});
