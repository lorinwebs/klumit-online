/**
 * Reset poisoned Baileys Signal sessions on the persistent AUTH_DIR volume.
 *
 * MessageCounterError ("Key used already or never filled") survives process
 * restarts because `session-*.json` stays on disk. This helper backs up the
 * whole auth directory, then deletes only session files (and optionally
 * sender-key files). Login creds, pre-keys, app-state, and learned JIDs stay.
 */

import { cp, mkdir, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { authorizeBearer, readFailure, readJson } from './admin-notify.mjs';

export const SESSION_RESET_FLUSH_MS = 300;

const SESSION_FILE_RE = /^session-.+\.json$/;
const SENDER_KEY_FILE_RE = /^sender-key-.+\.json$/;

export function parseResetSessionsBody(body) {
  const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  return {
    includeSenderKeys: payload.includeSenderKeys === true,
    restart: payload.restart !== false,
  };
}

export function isResettableAuthFile(name, { includeSenderKeys = false } = {}) {
  if (typeof name !== 'string' || !name) return false;
  if (SESSION_FILE_RE.test(name)) return true;
  return includeSenderKeys && SENDER_KEY_FILE_RE.test(name);
}

export function backupDirFor(authDir, now = Date.now()) {
  return `${path.resolve(authDir)}-backup-${now}`;
}

async function assertAuthDir(authDir) {
  const resolved = path.resolve(authDir);
  let info;
  try {
    info = await stat(resolved);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      const missing = new Error('auth_dir_missing');
      missing.code = 'auth_dir_missing';
      throw missing;
    }
    throw error;
  }
  if (!info.isDirectory()) {
    const invalid = new Error('auth_dir_invalid');
    invalid.code = 'auth_dir_invalid';
    throw invalid;
  }
  return resolved;
}

/**
 * Copy AUTH_DIR to a timestamped sibling, then delete only session files
 * (and sender-key files when requested). Never touches creds or pre-keys.
 */
export async function resetSignalSessions(
  authDir,
  { includeSenderKeys = false, now = Date.now() } = {}
) {
  const resolved = await assertAuthDir(authDir);
  const backupDir = backupDirFor(resolved, now);
  await mkdir(path.dirname(backupDir), { recursive: true });
  await cp(resolved, backupDir, { recursive: true, errorOnExist: true, force: false });

  const entries = await readdir(resolved, { withFileTypes: true });
  const deletedFiles = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!isResettableAuthFile(entry.name, { includeSenderKeys })) continue;
    await rm(path.join(resolved, entry.name), { force: true });
    deletedFiles.push(entry.name);
  }
  deletedFiles.sort();
  return {
    backupDir,
    deletedCount: deletedFiles.length,
    deletedFiles,
  };
}

function writeJson(res, status, body, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

/**
 * POST /admin/reset-sessions.
 * Uses the same Bearer token as POST /admin/notify. Auth is checked before the body is read.
 */
export async function handleResetSessionsHttp(req, res, deps) {
  try {
    if (req.method !== 'POST') {
      return writeJson(res, 405, { ok: false, reason: 'method_not_allowed' }, { Allow: 'POST' });
    }

    const auth = authorizeBearer(req.headers.authorization, deps.token);
    if (auth === 'unconfigured') return writeJson(res, 503, { ok: false, reason: 'admin_token_not_configured' });
    if (auth !== 'ok') return writeJson(res, 401, { ok: false, reason: 'unauthorized' });

    let payload = {};
    try {
      payload = await readJson(req);
    } catch (error) {
      const fail = readFailure(error);
      return writeJson(res, fail.status, fail.body);
    }

    const { includeSenderKeys, restart } = parseResetSessionsBody(payload);

    try {
      await deps.closeSocket?.();
    } catch (error) {
      console.error('session reset socket close failed', error?.message || error);
    }

    let result;
    try {
      result = await resetSignalSessions(deps.authDir, {
        includeSenderKeys,
        now: deps.now?.() ?? Date.now(),
      });
    } catch (error) {
      const reason = error?.code === 'auth_dir_missing' || error?.code === 'auth_dir_invalid' ? error.code : 'reset_failed';
      deps.onFailed?.(String(error?.message || error).slice(0, 160));
      return writeJson(res, 500, {
        ok: false,
        reason,
        detail: String(error?.message || error).slice(0, 160),
      });
    }

    const body = {
      ok: true,
      backupDir: result.backupDir,
      deletedCount: result.deletedCount,
      deletedFiles: result.deletedFiles,
      restarting: restart,
    };
    deps.onReset?.(body);
    writeJson(res, 200, body);
    if (restart) deps.scheduleRestart?.();
    return body;
  } catch (error) {
    console.error('session reset failed', error?.message || error);
    if (!res.writableEnded) {
      writeJson(res, 500, {
        ok: false,
        reason: 'reset_failed',
        detail: String(error?.message || error).slice(0, 160),
      });
    }
  }
}
