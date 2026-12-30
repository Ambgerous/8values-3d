/* Headless smoke test for 8values-3d app.js using node:vm with DOM stubs. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ASSETS = path.join(__dirname, '..', 'assets');

function makeCtx(opts = {}) {
  const storage = new Map(Object.entries(opts.storage || {}));
  const listeners = { doc: {}, canvas: [] };
  const gradient = { addColorStop() {} };
  const ctx2d = new Proxy({}, {
    get(t, p) {
      if (p === 'measureText') return () => ({ width: 42 });
      if (p === 'createRadialGradient' || p === 'createLinearGradient') return () => gradient;
      if (p === 'canvas') return {};
      if (!(p in t)) t[p] = () => {};
      return t[p];
    },
    set(t, p, v) { t[p] = v; return true; }
  });
  function makeEl(id) {
    const el = {
      id, style: {}, dataset: {}, innerHTML: '', textContent: '', className: '',
      classList: { add() {}, remove() {}, toggle() {} },
      addEventListener(type, fn) { (el._handlers[type] = el._handlers[type] || []).push(fn); },
      _handlers: {},
      setAttribute() {}, getAttribute() { return null; },
      focus() {}, click() { (el._handlers.click || []).forEach((f) => f({ preventDefault() {}, target: el })); },
      querySelectorAll() { return []; },
      querySelector() { return null; },
      appendChild() {}, remove() {}, select() {},
      getBoundingClientRect() { return { width: 800, height: 600, left: 0, top: 0 }; },
      getContext() { return ctx2d; },
      clientWidth: 800, clientHeight: 600, offsetWidth: 100, offsetHeight: 40,
      scrollIntoView() {}, width: 0, height: 0, disabled: false,
      setPointerCapture() {}, releasePointerCapture() {},
    };
    return el;
  }
  const elements = {};
  const locationStub = { search: opts.search || '', pathname: '/index.html', href: 'file:///index.html' + (opts.search || '') };
  const sandbox = {
    console,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    location: locationStub,
    history: { replaceState(_a, _b, url) {
      const i = String(url).indexOf('?');
      locationStub.search = i >= 0 ? String(url).slice(i) : '';
      locationStub.href = 'file:///index.html' + locationStub.search;
    } },
    navigator: { clipboard: { writeText: async () => {} } },
    performance: { now: () => Date.now() },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    devicePixelRatio: 1,
    scrollTo() {},
    URLSearchParams,
    ResizeObserver: class { observe() {} disconnect() {} },
    AbortController,
    confirm: () => true,
    document: {
      getElementById(id) { return (elements[id] = elements[id] || makeEl(id)); },
      querySelectorAll() { return []; },
      querySelector() { return null; },
      addEventListener(type, fn) { listeners.doc[type] = fn; },
      createElement(tag) { return makeEl(tag); },
      body: makeEl('body')
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  return { sandbox, storage, elements, listeners };
}

function boot(ctx, opts = {}) {
  const code = [
    fs.readFileSync(path.join(ASSETS, 'data.js'), 'utf8'),
    fs.readFileSync(path.join(ASSETS, 'data-12axes.js'), 'utf8'),
    fs.readFileSync(path.join(ASSETS, 'chart.js'), 'utf8'),
    fs.readFileSync(path.join(ASSETS, 'app.js'), 'utf8')
  ].join('\n;\n');
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'bundle.js' });
  return ctx;
}

const appHtml = () => vmResult.app.document.getElementById('app').innerHTML;
let vmResult = null;

function run(name, fn) {
  try { fn(); console.log('PASS', name); }
  catch (e) { console.log('FAIL', name, '-', e.message); process.exitCode = 1; }
}

function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

// --- test 1: axes12 fully answered -> result view with 12 rows + bank URL
run('axes12 full answers -> result page', () => {
  const answers = new Array(288).fill(0).map((_, i) => ((i % 24) < 12 ? 2 : -2));
  const c = makeCtx({ storage: { '8values3d.bank.v1': 'axes12', '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }) } });
  vmResult = { app: c.sandbox.document, sandbox: c };
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('你的意识形态坐标'), 'result heading missing');
  assert(html.includes('十二个价值轴'), '12-axis card missing');
  assert(html.includes('你的意识形态最接近'), 'match card missing');
  assert(html.includes('98.0%'), 'axis pct 98% missing (all-extreme answers)');
});

// --- test 2: shared axes12 URL -> result view directly
run('axes12 shared URL -> result page', () => {
  const q = '?bank=axes12&' + 'abcdefghijkl'.split('').map((k) => k + '=62.5').join('&');
  const c = makeCtx({ search: q });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('你的意识形态坐标'), 'result heading missing');
  assert(html.includes('这个结果链接只包含四轴聚合分数') === false, 'should include 12-axis rows');
  assert(html.includes('中间'), 'axis label 中间 missing');
});

// --- test 3: eight bank full answers -> result, legacy URL
run('eight full answers -> result page', () => {
  const answers = new Array(70).fill(1);
  const c = makeCtx({ storage: { '8values3d.answers.v1': JSON.stringify({ answers, index: 0 }) } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('你的意识形态坐标'), 'result heading missing');
  assert(html.includes('四个价值轴'), '4-axis card missing');
  assert(html.includes('8values 原始百分比'), 'legacy axes card label missing');
  assert(/axis-bar/.test(html), 'axis bars missing');
});

// --- test 4: legacy shared URL still works
run('legacy shared URL -> result page', () => {
  const c = makeCtx({ search: '?e=80&d=30&g=30&s=70' });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('你的意识形态坐标'), 'result heading missing');
  assert(html.includes('国有社会主义'), 'expected sample ideology 国有社会主义');
});

// --- test 5: landing with bank picker
run('landing -> bank picker present', () => {
  const c = makeCtx({});
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('8values 经典版') && html.includes('12Axes 扩展版'), 'bank cards missing');
  assert(html.includes('开始测试'), 'start button missing');
});

// --- test 6: axes12 scoring math (opposite extreme -> pct 2)
run('axes12 scoring math (opposite extreme -> pct 2)', () => {
  const answers = new Array(288).fill(0).map((_, i) => ((i % 24) < 12 ? -2 : 2));
  const c = makeCtx({ storage: { '8values3d.bank.v1': 'axes12', '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }) } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('2.0%'), 'axis pct 2% missing (opposite extreme answers)');
  // shared URL from a live finish would carry bank=axes12; verify via parseQuery path instead:
  const c2 = makeCtx({ search: '?bank=axes12&' + 'abcdefghijkl'.split('').map((k) => k + '=2.0').join('&') });
  boot(c2.sandbox);
  assert(c2.sandbox.document.getElementById('app').innerHTML.includes('2.0%'), 'shared URL pct 2 missing');
});

console.log('done');
