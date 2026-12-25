/**
 * Unwrap WhatsApp future-proof envelopes before parsing or downloading media.
 *
 * Disappearing-message chats wrap the real payload in `ephemeralMessage`.
 * Baileys also uses view-once, document-with-caption, edited, and device-sent
 * wrappers. Reading `msg.message.conversation` without unwrapping drops those
 * messages as non-content.
 */

const WRAPPER_KEYS = [
  'ephemeralMessage',
  'viewOnceMessage',
  'viewOnceMessageV2',
  'viewOnceMessageV2Extension',
  'documentWithCaptionMessage',
  'editedMessage',
  'deviceSentMessage',
];

function wrapperInner(message) {
  if (!message || typeof message !== 'object') return null;
  for (const key of WRAPPER_KEYS) {
    const inner = message[key]?.message;
    if (inner && typeof inner === 'object') return inner;
  }
  return null;
}

/** Peel nested envelopes. Caps iterations so a corrupt payload cannot loop. */
export function unwrapMessageContent(message) {
  let current = message;
  for (let i = 0; i < 6 && current; i++) {
    const inner = wrapperInner(current);
    if (!inner) break;
    current = inner;
  }
  return current || null;
}

/** Top-level keys of the raw and unwrapped payloads, for logs that must not include bodies. */
export function messageContentKeys(message) {
  const raw = message && typeof message === 'object' ? Object.keys(message) : [];
  const unwrapped = unwrapMessageContent(message);
  const inner = unwrapped && unwrapped !== message && typeof unwrapped === 'object' ? Object.keys(unwrapped) : [];
  return { raw, inner };
}

/**
 * Returns `{ type, text, media?: { kind, mime, fileName, ptt } }` or null
 * for reactions, protocol messages, ciphertext stubs, and other non-content.
 */
export function parseMessageContent(message) {
  const m = unwrapMessageContent(message);
  if (!m) return null;
  if (m.conversation) return { type: 'text', text: m.conversation };
  if (m.extendedTextMessage) return { type: 'text', text: m.extendedTextMessage.text || '' };
  if (m.imageMessage) {
    return { type: 'image', text: m.imageMessage.caption || '', media: { kind: 'image', mime: m.imageMessage.mimetype } };
  }
  if (m.videoMessage) {
    return { type: 'video', text: m.videoMessage.caption || '', media: { kind: 'video', mime: m.videoMessage.mimetype } };
  }
  if (m.audioMessage) {
    return {
      type: 'audio',
      text: '',
      media: { kind: 'audio', mime: m.audioMessage.mimetype, ptt: !!m.audioMessage.ptt },
    };
  }
  if (m.documentMessage) {
    return {
      type: 'document',
      text: m.documentMessage.caption || '',
      media: { kind: 'document', mime: m.documentMessage.mimetype, fileName: m.documentMessage.fileName || 'file' },
    };
  }
  if (m.stickerMessage) return { type: 'sticker', text: '', media: { kind: 'sticker', mime: m.stickerMessage.mimetype } };
  if (m.locationMessage) {
    const { degreesLatitude: lat, degreesLongitude: lng } = m.locationMessage;
    return { type: 'location', text: `https://maps.google.com/?q=${lat},${lng}` };
  }
  if (m.contactMessage) return { type: 'contact', text: m.contactMessage.displayName || m.contactMessage.vcard || '' };
  return null;
}

/** Clone a WAMessage with envelopes removed so media download sees the inner type. */
export function messageWithUnwrappedContent(msg) {
  if (!msg || typeof msg !== 'object') return msg;
  const unwrapped = unwrapMessageContent(msg.message);
  if (!unwrapped || unwrapped === msg.message) return msg;
  return { ...msg, message: unwrapped };
}

export function quotedStanzaId(message) {
  const m = unwrapMessageContent(message);
  return (
    m?.extendedTextMessage?.contextInfo?.stanzaId ||
    m?.imageMessage?.contextInfo?.stanzaId ||
    m?.videoMessage?.contextInfo?.stanzaId ||
    m?.documentMessage?.contextInfo?.stanzaId ||
    null
  );
}
