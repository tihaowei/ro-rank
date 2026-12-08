import { clearConnectedCharacters, plain, setConnectedCharacters } from './reading-data.js';

const extensionId = 'loalomamlfpmlnhflaejejkpihjfonhe';
const timeout = 17000;
export const readerGuide = '/assets/extension-guide.html';
export const readerStatusEvent = 'roweb:reader-status';
const currentRelease = [1, 3, 0];

let status = { connection: 'unknown', sessionRevision: '', actions: [] };
let pendingStatus;
let pendingProfile;
let profileSeen = false;

export function readerStatus() {
  return status;
}

export function readerUpdateAvailable() {
  const installed = status.release?.split('.').map(Number);
  if (!installed) return false;
  const firstDifference = currentRelease.findIndex((part, index) => part !== installed[index]);
  return firstDifference !== -1 && installed[firstDifference] < currentRelease[firstDifference];
}

function updateStatus(next) {
  const changedSession = next.sessionRevision !== status.sessionRevision;
  if (JSON.stringify(next) === JSON.stringify(status)) return status;
  status = next;
  if (changedSession) clearConnectedCharacters();
  window.dispatchEvent(new CustomEvent(readerStatusEvent, { detail: status }));
  return status;
}

function readerError(code) {
  return Object.assign(new Error(code), { code });
}

function send(action, params) {
  const runtime = globalThis.chrome?.runtime;
  if (typeof runtime?.sendMessage !== 'function') return Promise.reject(readerError('no-extension'));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(readerError('timeout')), timeout);
    try {
      runtime.sendMessage(extensionId, { app: 'rohans', version: 1, action, params }, reply => {
        clearTimeout(timer);
        if (runtime.lastError || !reply || typeof reply.ok !== 'boolean') {
          reject(readerError('no-extension'));
        } else if (!reply.ok) {
          reject(readerError(plain(reply.code, 40) || 'format'));
        } else {
          resolve(reply.data);
        }
      });
    } catch {
      clearTimeout(timer);
      reject(readerError('no-extension'));
    }
  });
}

export function refreshReader() {
  if (pendingStatus) return pendingStatus;
  pendingStatus = send('status').then(result => {
    const sessionRevision = plain(result?.sessionRevision, 128);
    const connected = result?.connected === true && Boolean(sessionRevision);
    const actions = Array.isArray(result?.actions) ? result.actions.filter(action => typeof action === 'string').slice(0, 60) : [];
    const release = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(result?.release) ? result.release : undefined;
    return updateStatus({ connection: connected ? 'connected' : 'signed-out', sessionRevision: connected ? sessionRevision : '', actions, release });
  }).catch(error => updateStatus({
    connection: error.code === 'no-extension' ? 'unavailable' : 'offline', sessionRevision: '', actions: [],
  })).finally(() => { pendingStatus = undefined; });
  return pendingStatus;
}

export async function readHANS(action, params, { publicRead = false } = {}) {
  const before = await refreshReader();
  if (before.connection !== 'connected' && !(publicRead && before.connection === 'signed-out')) {
    throw readerError(before.connection === 'signed-out' ? 'signed-out' : before.connection === 'offline' ? 'offline' : 'no-extension');
  }
  if (before.actions.length && !before.actions.includes(action)) throw readerError('unsupported');
  try {
    const data = await send(action, params);
    if (before.sessionRevision !== status.sessionRevision
      || !publicRead && plain(data?.sessionRevision, 128) !== before.sessionRevision) {
      await refreshReader();
      throw readerError('stale');
    }
    return data;
  } catch (error) {
    if (['expired', 'signed-out', 'no-extension'].includes(error.code)) await refreshReader();
    throw error;
  }
}

export function refreshReaderProfile() {
  profileSeen = true;
  if (pendingProfile) return pendingProfile;
  pendingProfile = readHANS('profile').then(data => {
    setConnectedCharacters(data, status.sessionRevision);
    return data;
  }).finally(() => { pendingProfile = undefined; });
  return pendingProfile;
}

export function observeReader() {
  const refreshOnReturn = () => {
    if (document.visibilityState !== 'visible' || !profileSeen && status.connection === 'unknown') return;
    if (profileSeen) void refreshReaderProfile().catch(() => {});
    else void refreshReader();
  };
  window.addEventListener('focus', refreshOnReturn);
  document.addEventListener('visibilitychange', refreshOnReturn);
}

export function readerConnectionLabel(ctx) {
  const { t } = ctx;
  const labels = {
    unknown: ['正在檢查元件', '正在检查组件'],
    unavailable: ['尚未安裝讀取元件', '尚未安装读取组件'],
    'signed-out': ['請在元件登入 HANS', '请在组件登录 HANS'],
    connected: ['HANS 已連結', 'HANS 已连接'],
    offline: ['元件暫時無法連線', '组件暂时无法连接'],
  };
  return t(...labels[status.connection]);
}

export function readerErrorText(error, ctx) {
  const { t } = ctx;
  const labels = {
    'no-extension': ['請先安裝讀取元件。', '请先安装读取组件。'],
    'signed-out': ['請在 Edge 工具列開啟元件並登入 HANS。', '请在 Edge 工具栏打开组件并登录 HANS。'],
    expired: ['遊戲登入已過期，請在元件重新登入。', '游戏登录已过期，请在组件重新登录。'],
    'rate-limited': ['HANS 要求放慢讀取，稍後再試。', 'HANS 要求放慢读取，稍后再试。'],
    maintenance: ['HANS 正在維護，遊戲恢復後再試。', 'HANS 正在维护，游戏恢复后再试。'],
    denied: ['目前的 HANS 登入沒有這項資料的讀取權限。', '当前的 HANS 登录没有这项资料的读取权限。'],
    unsupported: ['尚無已驗證的即時讀取來源，可使用現有本機資料。', '尚无已验证的实时读取来源，可使用现有本机资料。'],
    'unsupported-response': ['此次 HANS 回傳未提供這項資料。', '此次 HANS 返回未提供这项资料。'],
    'bad-params': ['HANS 無法接受目前的條件。若有指定角色，請先到帳號頁更新。', 'HANS 无法接受当前的条件。如果指定了角色，请先到账号页更新。'],
    stale: ['連結已變更，請重新讀取。', '连接已变更，请重新读取。'],
    range: ['目前的查詢條件無法由 HANS 讀取。', '当前的查询条件无法由 HANS 读取。'],
    format: ['HANS 回傳的資料格式與預期不同。', 'HANS 返回的资料格式与预期不同。'],
    offline: ['暫時無法連線到 HANS，請稍後再試。', '暂时无法连接到 HANS，请稍后再试。'],
    timeout: ['等待讀取逾時，請稍後再試。', '等待读取超时，请稍后再试。'],
    busy: ['元件正在讀取資料，請稍後再試。', '组件正在读取资料，请稍后再试。'],
  };
  return t(...(labels[error?.code] ?? ['讀取未完成。請稍後再試。', '读取未完成。请稍后再试。']));
}
