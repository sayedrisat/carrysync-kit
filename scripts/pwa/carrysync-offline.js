// CarrySync offline readiness for built app artifacts (Claude Code). Injected by build-app-pwa.mjs;
// precached with the app shell. It renders nothing: apps read the verified state and may display it.
//
//   document.documentElement.dataset.carrysyncOffline
//     'checking' | 'ready' | 'update-ready' | 'unavailable' | 'unsupported'
//   window.addEventListener('carrysync:offline', (event) => event.detail.state)
//   window.carrysyncOffline.check({ repair: true })   // e.g. from a "Retry offline setup" button
//
// 'ready' means: an activated worker controls this page, it belongs to this exact build (entry
// script), and every essential file is in its cache. Registration alone is never reported as ready.
// No records, payloads, identity or camera data pass through this module or the worker.

const moduleUrl = import.meta.url;
const workerUrl = new URL('./sw.js', document.baseURI).href;
let registration;
let checking;
let recheck = false;
let state = 'checking';

function publish(next) {
  state = next;
  document.documentElement.dataset.carrysyncOffline = next;
  window.dispatchEvent(new CustomEvent('carrysync:offline', { detail: { state: next } }));
}

function entryScript() {
  return [...document.querySelectorAll('script[type="module"][src]')].map((script) => script.src).find((src) => src !== moduleUrl);
}

// Only this app's own worker counts. On a site that also hosts a parent-scope worker (the camera
// harness at /carrysync-kit/), that worker can control the first visit until ours claims the page.
const ownController = () => navigator.serviceWorker.controller?.scriptURL === workerUrl;

async function waitForController() {
  const started = Date.now();
  while (!ownController()) {
    const idle = !registration.installing && !registration.waiting && !registration.active;
    if ((idle && Date.now() - started > 1000) || Date.now() - started > 30000) throw new Error('not controlled');
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

function askWorker(repair) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => { channel.port1.close(); reject(new Error('timeout')); }, 10000);
    channel.port1.onmessage = ({ data }) => { clearTimeout(timer); channel.port1.close(); resolve(Boolean(data?.ready)); };
    navigator.serviceWorker.controller.postMessage({ type: 'CHECK_OFFLINE', entry: entryScript(), repair }, [channel.port2]);
  });
}

async function run(repair) {
  if (!isSecureContext || !('serviceWorker' in navigator)) { publish('unsupported'); return state; }
  if (state !== 'ready' && state !== 'update-ready') publish('checking');
  try {
    // Normal lifecycle: no skipWaiting, so an update never interrupts an in-progress import.
    registration ??= await navigator.serviceWorker.register(workerUrl, { scope: './', updateViaCache: 'none' });
    registration.onupdatefound = () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed' && registration.waiting) void check(); });
    };
    await waitForController();
    if (!(await askWorker(repair))) throw new Error('cache incomplete');
    publish(registration.waiting ? 'update-ready' : 'ready');
  } catch {
    publish('unavailable');
  }
  return state;
}

function check({ repair = false } = {}) {
  // A controller change during a check must not be lost: run once more after the current one.
  if (checking) { recheck = true; return checking; }
  checking = run(repair).finally(() => {
    checking = undefined;
    if (recheck) { recheck = false; void check(); }
  });
  if (repair) void registration?.update().catch(() => undefined);
  return checking;
}

window.carrysyncOffline = { get state() { return state; }, check };
navigator.serviceWorker?.addEventListener('controllerchange', () => { void check(); });
for (const type of ['online', 'offline', 'pageshow']) window.addEventListener(type, () => { void check(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
void check();
