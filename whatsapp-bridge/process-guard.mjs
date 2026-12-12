/**
 * Baileys 6.7 starts a decrypt retry without awaiting it:
 * `retryMutex.mutex(async () => { await sendRetryRequest(node) })` in
 * messages-recv.js has no `.catch`. When a message cannot be decrypted
 * (`fromMe`, `@lid`, SessionError, MessageCounterError), that call rejects
 * through sendPeerDataOperationMessage with Boom `bad-request` (data 400).
 * Node treats the floating rejection as fatal and the bridge crash-loops.
 * The socket is still up — log these and continue. Every other unhandled
 * error still exits. Startup failures exit on their own via process.exit(1).
 */

const SESSION_NAME = new Set(['SessionError', 'MessageCounterError']);

const SESSION_TEXT =
  /MessageCounterError|SessionError|key used already or never filled|no matching sessions found|failed to decrypt message/i;

/** Frames that exist only on the floating decrypt-retry path, not on sendMessage. */
const RETRY_FRAME = /sendRetryRequest|sendPeerDataOperationMessage|requestPlaceholderResend/;

const BAILEYS_FRAME = /@whiskeysockets\/baileys|\/baileys\/lib\//;

function readError(reason) {
  if (typeof reason === 'string') {
    return { message: reason, name: '', type: '', stack: '', data: undefined, isBoom: false, status: undefined };
  }
  if (!reason || typeof reason !== 'object') {
    return {
      message: String(reason),
      name: '',
      type: '',
      stack: '',
      data: undefined,
      isBoom: false,
      status: undefined,
    };
  }
  const status = reason.output?.statusCode ?? reason.statusCode;
  return {
    message: typeof reason.message === 'string' ? reason.message : '',
    name: typeof reason.name === 'string' ? reason.name : '',
    type: typeof reason.type === 'string' ? reason.type : '',
    stack: typeof reason.stack === 'string' ? reason.stack : '',
    data: reason.data,
    isBoom: reason.isBoom === true,
    status: typeof status === 'number' ? status : undefined,
  };
}

function isSessionFailure(info) {
  if (SESSION_NAME.has(info.name) || SESSION_NAME.has(info.type)) return true;
  return SESSION_TEXT.test(info.message) || SESSION_TEXT.test(info.name) || SESSION_TEXT.test(info.type);
}

/**
 * WhatsApp refused the internal retry receipt. `data` is the XMPP code
 * (`new Boom('bad-request', { data: 400 })`); Boom's own HTTP status stays 500.
 */
function isRetryBadRequest(info) {
  if (!RETRY_FRAME.test(info.stack)) return false;
  if (!BAILEYS_FRAME.test(info.stack) && !info.isBoom) return false;
  if (/bad-request/i.test(info.message)) return true;
  if (Number(info.data) === 400) return true;
  return info.status === 400;
}

/** True when this rejection must not take down the bridge. */
export function isTransientBaileysError(reason, depth = 0) {
  const info = readError(reason);
  if (isSessionFailure(info) || isRetryBadRequest(info)) return true;
  const cause = reason && typeof reason === 'object' ? reason.cause : undefined;
  if (depth < 2 && cause) return isTransientBaileysError(cause, depth + 1);
  return false;
}

function summarize(reason) {
  const info = readError(reason);
  const name = info.name && info.name !== 'Error' ? `${info.name}: ` : '';
  const data = info.data != null && info.data !== '' ? ` data=${info.data}` : '';
  return `${name}${info.message || reason}${data}`;
}

/**
 * @returns true when the process was asked to exit.
 */
export function handleProcessError(kind, reason, { exit = process.exit, log = console.error } = {}) {
  if (isTransientBaileysError(reason)) {
    log(`transient baileys ${kind} (bridge stays up)`, summarize(reason));
    return false;
  }
  log(`fatal ${kind}`, reason);
  exit(1);
  return true;
}

/** Installed once at startup. Returns a remover so tests can detach it. */
export function installProcessGuard({ exit = process.exit, log = console.error } = {}) {
  const onUnhandledRejection = (reason) => {
    handleProcessError('unhandledRejection', reason, { exit, log });
  };
  const onUncaughtException = (error) => {
    handleProcessError('uncaughtException', error, { exit, log });
  };
  process.on('unhandledRejection', onUnhandledRejection);
  process.on('uncaughtException', onUncaughtException);
  return function uninstallProcessGuard() {
    process.off('unhandledRejection', onUnhandledRejection);
    process.off('uncaughtException', onUncaughtException);
  };
}
