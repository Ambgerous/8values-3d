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
      querySelectorAll(sel) {
        if (sel !== '.sample-tab') return [];
        const html = el.innerHTML || '';
        if (el._tabCacheHtml !== html) {
          el._tabCacheHtml = html;
          el._tabCache = [];
          const re = /data-sample="([a-z0-9]+)"/g;
          let m;
          while ((m = re.exec(html))) {
            const tab = makeEl('tab');
            tab.dataset = { sample: m[1] };
            el._tabCache.push(tab);
          }
        }
        return el._tabCache;
      },
      querySelector() { return null; },
      appendChild() {}, remove() {}, select() {},
      getBoundingClientRect() { return { width: 800, height: 600, left: 0, top: 0 }; },
      getContext() { return ctx2d; },
      clientWidth: 800, clientHeight: 600, offsetWidth: 100, offsetHeight: 40,
      scrollIntoView() {}, width: 0, height: 0, disabled: false, hidden: true,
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
  const pre = [
    fs.readFileSync(path.join(ASSETS, 'data.js'), 'utf8'),
    fs.readFileSync(path.join(ASSETS, 'data-12axes.js'), 'utf8'),
    fs.readFileSync(path.join(ASSETS, 'consistency-check.js'), 'utf8'),
    fs.readFileSync(path.join(ASSETS, 'ideology-info.js'), 'utf8'),
    fs.readFileSync(path.join(ASSETS, 'chart.js'), 'utf8')
  ].join('\n;\n');
  const appCode = fs.readFileSync(path.join(ASSETS, 'app.js'), 'utf8');
  vm.createContext(ctx);
  vm.runInContext(pre, ctx, { filename: 'bundle-pre.js' });
  if (opts.captureChart) {
    const RealChart = ctx.IdeologyChart;
    ctx.IdeologyChart = function (canvas, options) {
      const inst = new RealChart(canvas, options);
      ctx.__lastChart = inst;
      return inst;
    };
  }
  vm.runInContext(appCode, ctx, { filename: 'app.js' });
  // 首页是唯一入口；测试里需要直接看结果时显式点“查看上次结果”。
  if (!opts.entry) {
    const btn = ctx.document.getElementById('viewSavedBtn');
    if (btn) btn.click();
  }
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
  boot(c.sandbox, { entry: true });
  assert(c.sandbox.document.getElementById('app').innerHTML.includes('查看上次结果'), 'entry should stay on the homepage');
  c.sandbox.document.getElementById('viewSavedBtn').click();
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('你的意识形态坐标'), 'result heading missing');
  assert(html.includes('十二个价值轴'), '12-axis card missing');
  assert(html.includes('你的意识形态最接近'), 'match card missing');
  assert(html.includes('100.0%'), 'axis pct 100% missing (all-extreme answers)');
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
  boot(c.sandbox, { entry: true });
  assert(c.sandbox.document.getElementById('app').innerHTML.includes('查看上次结果'), 'entry should stay on the homepage');
  c.sandbox.document.getElementById('viewSavedBtn').click();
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

// --- test 5b: complete saved answers must not hijack the entry page
run('complete saved answers still open the homepage', () => {
  const answers = new Array(288).fill(2);
  const c = makeCtx({ storage: { '8values3d.bank.v1': 'axes12', '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }) } });
  boot(c.sandbox, { entry: true });
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('查看上次结果'), 'homepage should offer the saved result');
  assert(!html.includes('你的意识形态坐标'), 'entry must not jump into a result page');
  assert(!html.includes('示例结果'), 'entry must not show the sample result');
});

// --- test 5b: fresh entry must show the homepage, never the sample result
run('fresh entry lands on the homepage, not the sample', () => {
  const c = makeCtx({});
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('开始测试'), 'fresh entry should show the landing page');
  assert(!html.includes('示例结果'), 'fresh entry must not render the sample result');

  // 旧链接 ?sample= 不能再把首页顶掉：示例结果已经不走 URL
  const c2 = makeCtx({ search: '?sample=axes12' });
  boot(c2.sandbox);
  const html2 = c2.sandbox.document.getElementById('app').innerHTML;
  assert(html2.includes('开始测试'), 'stale ?sample= link must still land on the homepage');
});

// --- test 5c: sample results are centered and switchable for both banks
run('sample result is centered for both banks', () => {
  const c = makeCtx({});
  boot(c.sandbox);
  const app = c.sandbox.document.getElementById('app');

  c.sandbox.document.getElementById('navSample').click();
  const eight = app.innerHTML;
  assert(eight.includes('示例结果'), 'sample badge missing');
  assert(eight.includes('8values 经典版 · 示例'), '8values sample tab missing');
  assert(eight.includes('中间主义'), '8values sample should land on 中间主义');
  assert(/50\.0%/.test(eight), '8values sample axes should read 50.0%');
  assert(!eight.includes('立场张力报告') && !eight.includes('作答一致性'), 'sample must not show diagnostic cards');

  const tabs = app.querySelectorAll('.sample-tab');
  assert(tabs.length === 2, 'expected two sample tabs');
  tabs[1].click();
  const axes12 = app.innerHTML;
  assert(axes12.includes('12Axes 扩展版 · 示例'), '12Axes sample tab missing');
  assert(axes12.includes('中间主义'), '12Axes sample should land on 中间主义');
  assert(axes12.includes('12Axes 原始百分比'), '12-axis card missing in sample');
  assert(!axes12.includes('立场张力报告'), 'sample must not show tension report');
});

// --- test 6: axes12 scoring math (opposite extreme -> pct 0)
run('axes12 scoring math (opposite extreme -> pct 0)', () => {
  const answers = new Array(288).fill(0).map((_, i) => ((i % 24) < 12 ? -2 : 2));
  const c = makeCtx({ storage: { '8values3d.bank.v1': 'axes12', '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }) } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('0.0%'), 'axis pct 0% missing (opposite extreme answers)');
  // shared URL from a live finish would carry bank=axes12; verify via parseQuery path instead:
  const c2 = makeCtx({ search: '?bank=axes12&' + 'abcdefghijkl'.split('').map((k) => k + '=2.0').join('&') });
  boot(c2.sandbox);
  assert(c2.sandbox.document.getElementById('app').innerHTML.includes('2.0%'), 'shared URL pct 2 missing');
});

// --- test 6b: bucket weights are honoured (strong vs partial answers differ)
run('axes12 bucket weights change the score', () => {
  // 只对权重 4 的 3 道题强烈同意，其余中立：每轴应明显偏离 50
  const strong = new Array(288).fill(0).map((_, i) => ((i % 24) < 3 ? 2 : 0));
  // 只对权重 1 的 3 道题强烈同意，其余中立：偏离应小得多
  const weak = new Array(288).fill(0).map((_, i) => ((i % 24) >= 9 && (i % 24) < 12 ? 2 : 0));
  const read = (answers) => {
    const c = makeCtx({ storage: { '8values3d.bank.v1': 'axes12', '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }) } });
    boot(c.sandbox);
    return c.sandbox.document.getElementById('app').innerHTML;
  };
  const strongHtml = read(strong);
  const weakHtml = read(weak);
  // 权重 4 的 3 题满分 24，占该轴满分 120 的 20% -> 60.0%；权重 1 的 3 题 -> 52.5%
  assert(strongHtml.includes('60.0%'), 'weight-4 answers should reach 60.0%');
  assert(weakHtml.includes('52.5%'), 'weight-1 answers should reach 52.5%');
  assert(!weakHtml.includes('60.0%'), 'weight-1 answers must not reach the weight-4 score');
  // 全部同一选项（含全部非常同意）在正反向成对的题库里应当回到 50
  const uniform = read(new Array(288).fill(2));
  assert(uniform.includes('50.0%'), 'uniform answers should stay at 50.0%');
});

// --- test 6c: consistency check surfaces straight-lining and contradiction
run('axes12 consistency check catches straight-lining', () => {
  const answers = new Array(288).fill(2);
  const c = makeCtx({ storage: { '8values3d.bank.v1': 'axes12', '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }) } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('作答一致性'), 'consistency card missing');
  assert(html.includes('144 组'), 'expected 144 contradictory pairs for uniform answers');
  assert(html.includes('直线作答'), 'straight-lining hint missing');
  assert(html.includes('没有作答方向'), 'directionless claim missing');
});

run('axes12 consistency check re-scores decisive contradictions', () => {
  // 每轴：权重 4 的正向题强烈同意，配对的反向题只“同意” -> 应保留正向一侧
  const answers = new Array(288).fill(0);
  for (let axis = 0; axis < 12; axis++) {
    for (let j = 0; j < 3; j++) {
      answers[axis * 24 + j] = 2;
      answers[axis * 24 + 21 + j] = 1;
    }
  }
  const c = makeCtx({ storage: { '8values3d.bank.v1': 'axes12', '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }) } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('36 组'), 'expected 36 contradictions, got different count');
  assert(html.includes('剔除矛盾题后'), 'fallback label missing');
});

run('axes12 consistency check stays quiet on coherent answers', () => {
  const answers = new Array(288).fill(0).map((_, i) => ((i % 24) < 12 ? -2 : 2));
  const c = makeCtx({ storage: { '8values3d.bank.v1': 'axes12', '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }) } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('0 组'), 'expected zero contradictory pairs');
  assert(html.includes('可以按字面读'), 'coherent-answer note missing');
});

// --- test 6d: tension report from the supplemental 16 items
run('tension report flags principle-vs-practice splits', () => {
  const answers = new Array(288).fill(2);
  const check = new Array(16).fill(0);
  check[0] = 1; check[1] = -1;   // 公有原则强，具体代价拒绝
  check[2] = -1; check[3] = 1;   // 再分配原则反对，具体却接受
  const c = makeCtx({ storage: {
    '8values3d.bank.v1': 'axes12',
    '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }),
    '8values3d.check.v1': JSON.stringify({ answers: check, index: 0, done: true, skipped: false })
  } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('立场张力报告'), 'tension card missing');
  assert(html.includes('经济所有权') && html.includes('再分配'), 'tension rows missing dimensions');
  assert(html.includes('明显'), 'tension level missing');
  assert(html.includes('退让较多'), 'claim-direction sentence missing');
  assert(html.includes('接受度更高'), 'stake-direction sentence missing');
  assert(html.includes('<details class="tension-body">'), 'tension detail should be collapsed by default');
  assert(!html.includes('<details class="tension-body" open'), 'tension detail must not be open by default');
});

run('tension report stays quiet on coherent supplemental answers', () => {
  const answers = new Array(288).fill(2);
  const check = new Array(16).fill(0.5);
  const c = makeCtx({ storage: {
    '8values3d.bank.v1': 'axes12',
    '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }),
    '8values3d.check.v1': JSON.stringify({ answers: check, index: 0, done: true, skipped: false })
  } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('没有检测到明显张力'), 'coherent supplemental answers should not be flagged');
});

run('tension module never changes the coordinates', () => {
  const answers = new Array(288).fill(2);
  const read = (check) => {
    const c = makeCtx({ storage: {
      '8values3d.bank.v1': 'axes12',
      '8values3d.answers.axes12.v1': JSON.stringify({ answers, index: 0 }),
      '8values3d.check.v1': JSON.stringify({ answers: check, index: 0, done: true, skipped: false })
    } });
    boot(c.sandbox);
    return c.sandbox.document.getElementById('app').innerHTML;
  };
  const tense = new Array(16).fill(0); tense[0] = 1; tense[1] = -1;
  const coherent = new Array(16).fill(0.5);
  const a = read(tense);
  const b = read(coherent);
  const axesOf = (html) => (html.match(/\d+\.\d%/g) || []).join(' ');
  assert(axesOf(a) === axesOf(b), 'supplemental answers must not affect axis percentages');
  assert(a.includes('50.0%'), 'uniform main answers should still read 50.0%');
});

// --- test 7: all ideologies have analysis + figures
run('all ideologies have descriptions and figures', () => {
  const c = makeCtx({});
  boot(c.sandbox);
  const info = c.sandbox.IDEOLOGY_INFO;
  const eight = c.sandbox.EIGHTVALUES_3D_DATA.ideologies;
  const axes12 = c.sandbox.TWELVEAXES_DATA.ideologies;
  for (const item of eight) {
    const m = info.eight[item.name];
    assert(m && m.desc && m.desc.trim(), 'missing desc: ' + item.name);
    assert(Array.isArray(m.figures) && m.figures.length > 0, 'missing figures: ' + item.name);
  }
  for (const item of axes12) {
    const m = info.axes12[item.name];
    assert(m && Array.isArray(m.figures) && m.figures.length > 0, 'missing figures: ' + item.name);
    assert(item.desc && item.desc.trim(), 'missing 12axes desc: ' + item.name);
  }
});

// --- test 8: matched-info button opens profile modal
run('matched ideology info button opens modal', () => {
  const c = makeCtx({ search: '?e=80&d=30&g=30&s=70' });
  boot(c.sandbox);
  const btn = c.sandbox.document.getElementById('openMatchInfoBtn');
  btn.click();
  const modal = c.sandbox.document.getElementById('ideologyModal');
  const content = c.sandbox.document.getElementById('ideologyModalContent');
  assert(modal.hidden === false, 'modal did not open');
  assert(content.innerHTML.includes('意识形态解析'), 'analysis section missing');
  assert(content.innerHTML.includes('相似的人物 / 团体'), 'figures section missing');
  assert(content.innerHTML.includes('国有社会主义'), 'expected matched ideology missing');
  assert(content.innerHTML.includes('ideology-figure'), 'figure card missing');
  assert(!content.innerHTML.includes('你的十二轴结果'), '8values modal should not show 12 raw axes');
});

// --- test 9: clicking a 3D chart point opens profile modal
run('clicking chart point opens profile modal', () => {
  const c = makeCtx({ search: '?bank=axes12&' + 'abcdefghijkl'.split('').map((k) => k + '=62.5').join('&') });
  boot(c.sandbox, { captureChart: true });
  const chart = c.sandbox.__lastChart;
  assert(chart, 'chart instance not captured');
  const group = chart._screenGroups[0];
  assert(group, 'no screen groups');
  const canvas = c.sandbox.document.getElementById('resultChart');
  const rect = canvas.getBoundingClientRect();
  const ev = { pointerId: 1, button: 0, clientX: rect.left + group.px, clientY: rect.top + group.py, preventDefault() {} };
  (canvas._handlers.pointerdown || []).forEach((fn) => fn(ev));
  (canvas._handlers.pointerup || []).forEach((fn) => fn(ev));
  const modal = c.sandbox.document.getElementById('ideologyModal');
  const content = c.sandbox.document.getElementById('ideologyModalContent');
  assert(chart._selectedKey === group.key, 'point not marked selected');
  assert(modal.hidden === false, 'modal did not open from chart click');
  assert(content.innerHTML.includes('意识形态解析'), 'analysis section missing from chart modal');
  assert(content.innerHTML.includes('相似的人物 / 团体'), 'figures section missing from chart modal');
  assert(content.innerHTML.includes(group.items[0].zh), 'clicked group ideology missing');
});

// --- test 10: Stalinism and Maoism are separate entries with distinct positions
run('Stalinism and Maoism are separate entries', () => {
  const c = makeCtx({});
  boot(c.sandbox);
  const eight = c.sandbox.EIGHTVALUES_3D_DATA.ideologies;
  const stalin = eight.find((x) => x.name === 'Stalinism');
  const mao = eight.find((x) => x.name === 'Maoism');
  assert(eight.length === 53, '8values ideology count should be 53, got ' + eight.length);
  assert(stalin && mao, 'missing separate Stalinism/Maoism entries');
  assert(!eight.some((x) => x.name === 'Stalinism/Maoism'), 'combined entry still present');
  assert(stalin.stats.dipl !== mao.stats.dipl || stalin.stats.govt !== mao.stats.govt, 'coordinates should differ');
  const ax12 = c.sandbox.TWELVEAXES_DATA.ideologies;
  assert(ax12.length === 42, '12Axes ideology count should be 42, got ' + ax12.length);
  assert(ax12.some((x) => x.name === 'Maoism'), '12Axes Maoism missing');
});

// --- test 11: 12Axes freedom/globalism raw axes map straight onto app semantics
run('12Axes axis direction conversion', () => {
  const q = '?bank=axes12&a=50&b=50&c=50&d=50&e=90&f=50&g=50&h=50&i=50&j=50&k=90&l=50';
  const c = makeCtx({ search: q, storage: { '8values3d.zmode.v1': 'diplomacy' } });
  boot(c.sandbox);
  const html = c.sandbox.document.getElementById('app').innerHTML;
  assert(html.includes('id="coordY">−8.0'), 'freedom 90 should map to liberty (Y −8.0)');
  assert(html.includes('id="coordZ">+8.0'), 'globalism 90 should map to international (Z +8.0)');
  const read = c.sandbox.document.getElementById('coordRead').textContent;
  assert(read.includes('自由 / 分权'), 'coord read should say liberty');
  assert(read.includes('国际 / 全球'), 'coord read should say international');
});

// --- test 12: 12Axes modal includes the user's 12 raw axes
run('12Axes modal shows 12 raw axes', () => {
  const c = makeCtx({ search: '?bank=axes12&' + 'abcdefghijkl'.split('').map((k) => k + '=62.5').join('&') });
  boot(c.sandbox);
  const btn = c.sandbox.document.getElementById('openMatchInfoBtn');
  btn.click();
  const content = c.sandbox.document.getElementById('ideologyModalContent');
  const html = content.innerHTML;
  assert(html.includes('你的十二轴结果'), '12-axis section missing');
  assert((html.match(/class="axis-row"/g) || []).length === 12, 'expected 12 axis rows');
  assert(html.includes('结构轴') && html.includes('技术轴'), 'expected first/last 12Axes axis names');
  assert(html.includes('意识形态解析'), 'analysis section missing');
});

console.log('done');
