/* 8values³ — multi-bank quiz (8values 70 + 12Axes 288), scoring, result view and 3D chart wiring. */
(function () {
  'use strict';

  const DATA = window.EIGHTVALUES_3D_DATA;
  const AX12 = window.TWELVEAXES_DATA;
  const INFO = window.IDEOLOGY_INFO || { eight: {}, axes12: {} };
  // 示例结果固定为中间派：四轴 50，12Axes 示例的 12 个原始轴也全部 50，
  // 避免示例图被读成“这套测试有主意识形态倾向”。
  const SAMPLE_EIGHT = { e: 50, d: 50, g: 50, s: 50 };
  const SAMPLE_AX12 = Object.assign({}, SAMPLE_EIGHT, { axes12: new Array(12).fill(50) });
  const BANK_KEY = '8values3d.bank.v1';
  const Z_KEY = '8values3d.zmode.v1';
  const CHECK_KEY = '8values3d.check.v1';
  const CHECK = window.CONSISTENCY_CHECK || { title: '补充题', intro: '', pairs: [] };
  const CHECK_TOTAL = CHECK.pairs.length * 2;

  const OPTIONS_FIVE = [
    { value: 1, zh: '非常同意', en: 'Strongly Agree', tone: 'sa', key: '1' },
    { value: 0.5, zh: '同意', en: 'Agree', tone: 'a', key: '2' },
    { value: 0, zh: '中立 / 不确定', en: 'Neutral / Unsure', tone: 'n', key: '3' },
    { value: -0.5, zh: '不同意', en: 'Disagree', tone: 'd', key: '4' },
    { value: -1, zh: '非常不同意', en: 'Strongly Disagree', tone: 'sd', key: '5' }
  ];
  const OPTIONS_SEVEN = [
    { value: 2, zh: '非常同意', en: 'Strongly Agree', tone: 'sa', key: '1' },
    { value: 1, zh: '同意', en: 'Agree', tone: 'a', key: '2' },
    { value: 0.5, zh: '部分同意', en: 'Partially Agree', tone: 'pa', key: '3' },
    { value: 0, zh: '中立 / 不确定', en: 'Neutral / Unsure', tone: 'n', key: '4' },
    { value: -0.5, zh: '部分反对', en: 'Partially Disagree', tone: 'pd', key: '5' },
    { value: -1, zh: '反对', en: 'Disagree', tone: 'd', key: '6' },
    { value: -2, zh: '非常反对', en: 'Strongly Disagree', tone: 'sd', key: '7' }
  ];

  const BANKS = {
    eight: {
      id: 'eight',
      zhName: '8values 经典版',
      sourceLabel: '8VALUES 原题',
      desc: '8values 原版 70 道题、四轴计分与加权距离。',
      count: DATA.questions.length,
      texts: DATA.questions.map((q) => q.question),
      options: OPTIONS_FIVE,
      ideologyCount: DATA.ideologies.length,
      minutes: 5
    },
    axes12: {
      id: 'axes12',
      zhName: '12Axes 扩展版',
      sourceLabel: '12AXES 原题',
      desc: '12 个价值轴、288 道题；三维图沿用四轴聚合坐标，12Axes 扩展版的测试结果额外提供 12 轴结果查看（在「十二个价值轴」卡片和点击意识形态后的解析弹窗中）。',
      count: AX12.questions.length,
      texts: AX12.questions,
      options: OPTIONS_SEVEN,
      ideologyCount: AX12.ideologies.length,
      minutes: 20
    }
  };
  const AX12_AGG = AX12.meta.aggregates; // econ->f(Equality), govt->e(Security), dipl->k(Protectionist), scty->h(Progressive)
  const AX12_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'];
  // 12Axes data: econ = equality (high), dipl = globalism (high),
  // govt = security/authority (high). Convert govt to the app's liberty (high) convention.
  const AX12_IDEOLOGIES = AX12.ideologies.map((item) => ({
    ...item,
    stats: {
      econ: item.stats.econ,
      dipl: item.stats.dipl,
      govt: 100 - item.stats.govt,
      scty: item.stats.scty
    }
  }));

  const ECON_LABELS = ['共产主义', '社会主义', '社会偏向', '中间', '市场偏向', '资本主义', '自由放任'];
  const DIPL_LABELS = ['世界主义', '国际主义', '和平倾向', '平衡', '爱国倾向', '民族主义', '沙文主义'];
  const GOVT_LABELS = ['无政府倾向', '自由意志倾向', '自由倾向', '温和', '国家主义', '威权倾向', '极权倾向'];
  const SCTY_LABELS = ['激进变革', '非常进步', '进步', '中立', '传统', '非常传统', '复古反动'];

  const state = {
    view: 'landing',
    bankId: 'eight',
    savedBankId: 'eight',
    answers: [],
    index: 0,
    checkAnswers: [],
    checkIndex: 0,
    checkDone: false,
    checkSkipped: false,
    sample: false,
    zMode: 'culture',
    currentScores: null,
    shared: false,
    autoRotate: false
  };

  let activeChart = null;
  let quizLocked = false;
  let toastTimer = null;
  let modalReturnFocus = null;

  const $ = (id) => document.getElementById(id);
  const app = $('app');

  function bank() { return BANKS[state.bankId]; }
  function ideologiesFor() { return state.bankId === 'axes12' ? AX12_IDEOLOGIES : DATA.ideologies; }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function fmtCoord(n) {
    const v = Math.abs(n) < 0.05 ? 0 : n;
    const body = Math.abs(v).toFixed(1);
    return (v < 0 ? '−' : '+') + body;
  }

  // ---------- storage ----------
  function loadBankId() {
    try {
      const v = localStorage.getItem(BANK_KEY);
      return (v === 'axes12' || v === 'eight') ? v : 'eight';
    } catch (err) { return 'eight'; }
  }
  function saveBankId() {
    try { localStorage.setItem(BANK_KEY, state.savedBankId); } catch (err) { /* file:// storage can be unavailable */ }
  }
  function loadSaved() {
    const id = loadBankId();
    state.savedBankId = id;
    const raw = readAnswersKey(id);
    if (!raw) return null;
    const expect = BANKS[id].count;
    if (!Array.isArray(raw.answers) || raw.answers.length !== expect) return null;
    const allowed = new Set([null, -2, -1, -0.5, 0, 0.5, 1, 2]);
    if (!raw.answers.every((v) => allowed.has(v))) return null;
    const idx = Number.isInteger(raw.index) ? Math.max(0, Math.min(expect - 1, raw.index)) : 0;
    return { bankId: id, answers: raw.answers, index: idx };
  }
  function readAnswersKey(id) {
    try {
      const key = id === 'axes12' ? '8values3d.answers.axes12.v1' : '8values3d.answers.v1';
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) { return null; }
  }
  function answersKeyFor(id) {
    return id === 'axes12' ? '8values3d.answers.axes12.v1' : '8values3d.answers.v1';
  }
  function saveProgress() {
    try {
      localStorage.setItem(answersKeyFor(state.bankId), JSON.stringify({ answers: state.answers, index: state.index }));
    } catch (err) { /* file:// storage can be unavailable */ }
  }
  function loadCheck() {
    try {
      const raw = localStorage.getItem(CHECK_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!Array.isArray(data.answers) || data.answers.length !== CHECK_TOTAL) return null;
      const allowed = new Set([null, -1, -0.5, 0, 0.5, 1]);
      if (!data.answers.every((v) => allowed.has(v))) return null;
      return {
        answers: data.answers,
        index: Number.isInteger(data.index) ? Math.max(0, Math.min(CHECK_TOTAL - 1, data.index)) : 0,
        done: data.done === true,
        skipped: data.skipped === true
      };
    } catch (err) { return null; }
  }
  function saveCheck() {
    try {
      localStorage.setItem(CHECK_KEY, JSON.stringify({
        answers: state.checkAnswers,
        index: state.checkIndex,
        done: state.checkDone,
        skipped: state.checkSkipped
      }));
    } catch (err) { /* file:// storage can be unavailable */ }
  }
  function clearCheck() {
    state.checkAnswers = new Array(CHECK_TOTAL).fill(null);
    state.checkIndex = 0;
    state.checkDone = false;
    state.checkSkipped = false;
    saveCheck();
  }
  function saveZMode() {
    try { localStorage.setItem(Z_KEY, state.zMode); } catch (err) {}
  }
  function answeredCount() {
    return state.answers.reduce((n, v) => n + (v === null || v === undefined ? 0 : 1), 0);
  }

  // ---------- scoring ----------
  function labelFor(value, arr) {
    if (value > 90) return arr[0];
    if (value > 75) return arr[1];
    if (value > 60) return arr[2];
    if (value >= 40) return arr[3];
    if (value >= 25) return arr[4];
    if (value >= 10) return arr[5];
    if (value >= 0) return arr[6];
    return '';
  }

  function scoreEight(answers) {
    const axes = ['econ', 'dipl', 'govt', 'scty'];
    const max = { econ: 0, dipl: 0, govt: 0, scty: 0 };
    const sum = { econ: 0, dipl: 0, govt: 0, scty: 0 };
    for (let i = 0; i < answers.length; i++) {
      const ef = DATA.questions[i].effect;
      for (const a of axes) max[a] += Math.abs(ef[a]);
      const ans = answers[i];
      if (ans === null || ans === undefined) continue;
      for (const a of axes) sum[a] += ans * ef[a];
    }
    function pct(a) {
      return Number((100 * (max[a] + sum[a]) / (2 * max[a])).toFixed(1));
    }
    return { e: pct('econ'), d: pct('dipl'), g: pct('govt'), s: pct('scty') };
  }

  // 12Axes 每题按「轴 × 桶」存放：每轴 24 题，桶顺序为 4/3/2/1（正向）与 -1/-2/-3/-4（反向），
  // 每桶 3 题。桶的绝对值就是该题权重，与 12axes 仓库 questions.js 的 [//4]…[//-4] 标注一致。
  const AX12_WEIGHTS = [4, 3, 2, 1, -1, -2, -3, -4];

  function scoreAxes12(answers, skip) {
    const sum = new Array(12).fill(0);
    const max = new Array(12).fill(0);
    for (let i = 0; i < AX12.questions.length; i++) {
      const axis = Math.floor(i / 24);
      if (skip && skip.has(i)) continue;
      const weight = AX12_WEIGHTS[Math.floor((i % 24) / 3)];
      max[axis] += Math.abs(weight) * 2;
      const v = answers[i];
      if (v === null || v === undefined) continue;
      sum[axis] += v * weight;
    }
    // 与 8values 一致：0–100，50 为中立；缺答题按中立计入分母。
    const pct = sum.map((s, i) => Number(
      Math.max(0, Math.min(100, (100 * (max[i] + s)) / (2 * max[i]))).toFixed(1)
    ));
    // 12Axes 原始轴的高分端：f 公有、e 自由、k 全球主义、h 进步方向，
    // 与应用的 8values 口径（econ 高=平等、govt 高=自由、dipl 高=国际、scty 高=进步）方向一致，直接对应。
    const pick = (letter) => pct[AX12_LETTERS.indexOf(letter)];
    return {
      e: pick(AX12_AGG.econ),
      d: pick(AX12_AGG.dipl),
      g: pick(AX12_AGG.govt),
      s: pick(AX12_AGG.scty),
      axes12: pct
    };
  }

  // 作答一致性：不判断立场，只看答题模式本身是否自洽。
  // 题库每轴 24 题，前 12 题正向（权重 +4/+3/+2/+1），后 12 题反向（−1/−2/−3/−4）；
  // 桶位 b 与 7−b 的第 j 题互为对立命题（同一件事的正反两种说法），
  // 两边答同一方向就会在计分里正负相抵，把轴拉回 50。
  function answerQuality(answers) {
    const total = AX12.questions.length;
    const tally = new Map();
    let answered = 0;
    for (let i = 0; i < total; i++) {
      const v = answers[i];
      if (v === null || v === undefined) continue;
      answered += 1;
      tally.set(v, (tally.get(v) || 0) + 1);
    }
    let modalCount = 0;
    let modalValue = null;
    tally.forEach((count, value) => {
      if (count > modalCount) { modalCount = count; modalValue = value; }
    });

    let pairs = 0;
    let conflicts = 0;
    let decisive = 0;
    const axes = new Set();
    const skip = new Set();
    for (let axis = 0; axis < 12; axis++) {
      for (let b = 0; b < 4; b++) {
        for (let j = 0; j < 3; j++) {
          const ip = axis * 24 + b * 3 + j;
          const ineg = axis * 24 + (7 - b) * 3 + j;
          const vp = answers[ip];
          const vn = answers[ineg];
          if (vp === null || vp === undefined || vn === null || vn === undefined) continue;
          pairs += 1;
          if (!vp || !vn || Math.sign(vp) !== Math.sign(vn)) continue;
          if (Math.abs(vp) < 1 || Math.abs(vn) < 1) continue;
          conflicts += 1;
          axes.add(axis);
          if (Math.abs(vp) > Math.abs(vn)) { skip.add(ineg); decisive += 1; }
          else if (Math.abs(vn) > Math.abs(vp)) { skip.add(ip); decisive += 1; }
          else { skip.add(ip); skip.add(ineg); }
        }
      }
    }
    return {
      answered,
      total,
      modalCount,
      modalValue,
      straight: answered ? modalCount / answered : 0,
      pairs,
      conflicts,
      axes: [...axes],
      skip,
      decisive
    };
  }

  function makeConsistencyCard(answers) {
    if (!answers || !answers.length) return '';
    const q = answerQuality(answers);
    if (!q.answered) return '';
    const rows = [
      ['有效作答', q.answered + ' / ' + q.total],
      ['单一选项占比', (100 * q.straight).toFixed(1) + '%'],
      ['对立命题矛盾', q.conflicts + ' 组' + (q.axes.length ? '，涉及 ' + q.axes.length + ' 个轴' : '')]
    ];
    const straightLine = q.straight >= 0.8 && q.answered >= 24;
    let note;
    let fallback = '';
    if (q.conflicts === 0) {
      note = '没有出现“同一件事正反两种说法都同意”的作答，12 个轴的方向可以按字面读。';
    } else if (q.decisive > 0) {
      const alt = computeResult(scoreAxes12(answers, q.skip));
      note = '你在 ' + q.conflicts + ' 组互为反面的题目上给了同向回答。这些题在计分里正负相抵，会把对应轴往 50 拉。只按你更坚持的那一侧重算，坐标更接近「' + escapeHtml(alt.best.zh) + '」，与上面的标签不同就说明原来的位置被矛盾作答稀释了。';
      fallback = alt.best.zh;
    } else {
      note = '你在 ' + q.conflicts + ' 组互为反面的题目上都给了同等强度的同向回答。两边互相抵消后没有剩下任何方向信息：此时的全 50 不是“中间立场”，而是没有作答方向。';
    }
    if (straightLine) {
      const modalOpt = OPTIONS_SEVEN.find((o) => o.value === q.modalValue);
      note += '另外，你有 ' + (100 * q.straight).toFixed(1) + '% 的题选了同一个选项（' +
        escapeHtml(modalOpt ? modalOpt.zh : String(q.modalValue)) + '），这类直线作答会让成对题库整体归零。';
    }
    return `
            <section class="axes-card consistency-card">
              <div class="card-head"><h2>作答一致性</h2><span>按题库自带的对立命题检查</span></div>
              <div class="consistency-list">${rows.map(([k, v]) => '<div class="consistency-row"><span>' + k + '</span><strong>' + v + '</strong></div>').join('')}</div>
              <p class="axes-note">${note}</p>
              ${fallback ? '<p class="consistency-alt">剔除矛盾题后：<strong>' + escapeHtml(fallback) + '</strong></p>' : ''}
            </section>`;
  }

  function scoreAnswers(answers) {
    return state.bankId === 'axes12' ? scoreAxes12(answers) : scoreEight(answers);
  }

  function weightedDistance(stats, sc) {
    return Math.pow(Math.abs(stats.econ - sc.e), 2)
      + Math.pow(Math.abs(stats.govt - sc.g), 2)
      + Math.pow(Math.abs(stats.dipl - sc.d), 1.73856063)
      + Math.pow(Math.abs(stats.scty - sc.s), 1.73856063);
  }
  function plainDistance(stats, sc) {
    return Math.pow(Math.abs(stats.econ - sc.e), 2)
      + Math.pow(Math.abs(stats.govt - sc.g), 2)
      + Math.pow(Math.abs(stats.dipl - sc.d), 2)
      + Math.pow(Math.abs(stats.scty - sc.s), 2);
  }

  function computeResult(sc) {
    const distFn = state.bankId === 'axes12' ? plainDistance : weightedDistance;
    const ranked = ideologiesFor().map((item) => ({ item, dist: distFn(item.stats, sc) }))
      .sort((a, b) => a.dist - b.dist);
    return { scores: sc, best: ranked[0].item, ranked };
  }

  function parseQuery() {
    const q = new URLSearchParams(location.search);
    const bankParam = q.get('bank');
    if (bankParam === 'axes12') {
      const letters = AX12_LETTERS;
      if (!letters.every((k) => q.has(k))) return null;
      const axes12 = letters.map((k) => {
        const v = Number(q.get(k));
        if (!Number.isFinite(v) || v < 0 || v > 100) return null;
        return Number(v.toFixed(1));
      });
      if (axes12.some((v) => v === null)) return null;
      const pick = (letter) => axes12[AX12_LETTERS.indexOf(letter)];
      return {
        bankId: 'axes12',
        scores: {
          e: pick(AX12_AGG.econ),
          d: pick(AX12_AGG.dipl),
          g: pick(AX12_AGG.govt),
          s: pick(AX12_AGG.scty),
          axes12
        }
      };
    }
    if (!['e', 'd', 'g', 's'].every((k) => q.has(k))) return null;
    const out = {};
    for (const k of ['e', 'd', 'g', 's']) {
      const v = Number(q.get(k));
      if (!Number.isFinite(v) || v < 0 || v > 100) return null;
      out[k] = Number(v.toFixed(1));
    }
    return { bankId: 'eight', scores: out };
  }
  function updateQuery(sc) {
    let qs;
    if (state.bankId === 'axes12' && sc.axes12) {
      qs = '?bank=axes12&' + AX12_LETTERS.map((k, i) => k + '=' + encodeURIComponent(sc.axes12[i].toFixed(1))).join('&');
    } else {
      qs = '?e=' + encodeURIComponent(sc.e.toFixed(1)) + '&d=' + encodeURIComponent(sc.d.toFixed(1))
        + '&g=' + encodeURIComponent(sc.g.toFixed(1)) + '&s=' + encodeURIComponent(sc.s.toFixed(1));
    }
    try { history.replaceState(null, '', location.pathname + qs); } catch (err) {}
  }
  function clearQuery() {
    try { if (location.search) history.replaceState(null, '', location.pathname); } catch (err) {}
  }

  // ---------- view transitions ----------
  function destroyChart() {
    if (activeChart) { activeChart.destroy(); activeChart = null; }
  }
  function render() {
    closeIdeologyModal();
    destroyChart();
    quizLocked = false;
    if (state.view === 'landing') renderLanding();
    else if (state.view === 'quiz') renderQuiz();
    else if (state.view === 'check') renderCheckQuiz();
    else renderResultView();
    window.scrollTo(0, 0);
  }

  function goLanding() {
    state.view = 'landing';
    state.shared = false;
    state.sample = false;
    state.currentScores = null;
    state.bankId = state.savedBankId;
    clearQuery();
    render();
  }
  function setBank(id) {
    if (!BANKS[id] || state.savedBankId === id) return;
    state.savedBankId = id;
    saveBankId();
    state.bankId = id;
    const saved = readAnswersKey(id);
    if (saved && Array.isArray(saved.answers) && saved.answers.length === BANKS[id].count) {
      state.answers = saved.answers;
      state.index = Number.isInteger(saved.index) ? Math.max(0, Math.min(BANKS[id].count - 1, saved.index)) : 0;
    } else {
      state.answers = new Array(BANKS[id].count).fill(null);
      state.index = 0;
    }
    render();
  }
  function startNew() {
    const b = bank();
    state.answers = new Array(b.count).fill(null);
    state.index = 0;
    state.currentScores = null;
    state.shared = false;
    state.sample = false;
    state.autoRotate = false;
    state.bankId = state.savedBankId;
    clearCheck();
    saveProgress();
    clearQuery();
    state.view = 'quiz';
    render();
  }
  function viewSavedResult() {
    if (answeredCount() !== bank().count) return;
    state.currentScores = scoreAnswers(state.answers);
    state.shared = false;
    state.sample = false;
    state.view = 'result';
    updateQuery(state.currentScores);
    render();
  }
  function applySample(bankId) {
    const id = bankId === 'axes12' ? 'axes12' : 'eight';
    state.sample = true;
    state.bankId = id;
    state.currentScores = id === 'axes12' ? Object.assign({}, SAMPLE_AX12) : Object.assign({}, SAMPLE_EIGHT);
    state.shared = true;
  }
  function showSample(bankId) {
    applySample(bankId);
    state.view = 'result';
    clearQuery();
    render();
  }
  function finishQuiz() {
    state.currentScores = scoreAnswers(state.answers);
    state.shared = false;
    state.sample = false;
    saveProgress();
    // 12Axes 完成后进入补充题（不计入坐标）；已做或已跳过则直接出结果。
    if (state.bankId === 'axes12' && CHECK_TOTAL && !state.checkDone && !state.checkSkipped) {
      state.view = 'check';
      state.checkIndex = state.checkAnswers.findIndex((v) => v === null || v === undefined);
      if (state.checkIndex < 0) state.checkIndex = 0;
      saveCheck();
      render();
      return;
    }
    state.view = 'result';
    updateQuery(state.currentScores);
    render();
  }

  // ---------- landing ----------
  function bankCard(id) {
    const b = BANKS[id];
    const saved = readAnswersKey(id);
    let badge = '';
    if (saved && Array.isArray(saved.answers) && saved.answers.length === b.count) {
      const done = saved.answers.filter((v) => v !== null && v !== undefined).length;
      badge = done === b.count
        ? '<span class="bank-badge is-done">已完成 ' + done + ' / ' + b.count + '</span>'
        : '<span class="bank-badge">已有进度 ' + done + ' / ' + b.count + '</span>';
    }
    const active = state.savedBankId === id;
    return '<button class="bank-card' + (active ? ' is-active' : '') + '" type="button" data-bank="' + id + '" role="radio" aria-checked="' + active + '">'
      + '<span class="bank-check" aria-hidden="true"></span>'
      + '<span class="bank-name">' + escapeHtml(b.zhName) + '</span>'
      + '<span class="bank-desc">' + escapeHtml(b.desc) + '</span>'
      + '<span class="bank-meta"><b>' + b.count + '</b> 道题 · <b>' + b.ideologyCount + '</b> 种意识形态 · ≈<b>' + b.minutes + '</b> 分钟' + badge + '</span>'
      + '</button>';
  }

  function renderLanding() {
    const b = bank();
    const answered = answeredCount();
    const complete = answered === b.count;
    let primary = '';
    if (answered > 0 && answered < b.count) {
      primary = '<button class="btn btn-primary" id="continueBtn" type="button"><span>继续上次作答</span><span class="btn-meta">' + answered + ' / ' + b.count + '</span></button>'
        + '<button class="btn btn-quiet" id="restartBtn" type="button">重新开始</button>';
    } else if (complete) {
      primary = '<button class="btn btn-primary" id="viewSavedBtn" type="button"><span>查看上次结果</span><span class="btn-arrow">→</span></button>'
        + '<button class="btn btn-quiet" id="restartBtn" type="button">重新测试</button>';
    } else {
      primary = '<button class="btn btn-primary" id="startBtn" type="button"><span>开始测试</span><span class="btn-arrow">→</span></button>';
    }

    app.innerHTML = `
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow"><span class="eyebrow-line"></span>POLITICAL QUIZ · 双题库</div>
          <h1 class="hero-title">你的政治坐标，<br><span class="accent">不止是</span>四个百分数。</h1>
          <p class="hero-lead">两套题库自由切换：8values 经典 70 题，或 12Axes 扩展 288 题。测完后，看看你最接近哪种意识形态，以及它在经济、权力与文化空间里的位置。</p>
          <div class="bank-picker" role="radiogroup" aria-label="选择题库">${bankCard('eight')}${bankCard('axes12')}</div>
          <div class="hero-actions">${primary}</div>
          <div class="hero-meta">
            <span><strong>${b.count}</strong> 道题</span><span><strong>${b.ideologyCount}</strong> 种意识形态</span><span><strong>0</strong> 数据上传</span><span><strong>≈${b.minutes}</strong> 分钟</span>
          </div>
        </div>
        <div class="hero-visual">
          <div class="preview-card">
            <div class="preview-top">
              <span class="live-label"><i></i> LIVE COORDINATES</span>
              <span class="preview-count">${b.ideologyCount} IDEOLOGIES · 3 AXES</span>
            </div>
            <div class="preview-stage"><canvas id="heroChart" aria-label="意识形态的三维坐标预览"></canvas></div>
            <div class="preview-legend">
              <span><i class="swatch lav" style="background:#ef665a"></i>左 · 威权</span>
              <span><i class="swatch lav" style="background:#a088ff"></i>左 · 自由</span>
              <span><i class="swatch lav" style="background:#e3a44c"></i>右 · 威权</span>
              <span><i class="swatch lav" style="background:#5da9f6"></i>右 · 自由</span>
            </div>
          </div>
          <div class="preview-note"><span>四轴聚合 → 三维坐标</span><span>结果页可拖动旋转 · Z 轴可切换</span></div>
        </div>
      </section>

      <section class="features" aria-label="产品特性">
        <article class="feature-card">
          <span class="feature-no">01</span>
          <h2>两套原版题库</h2>
          <p>8values 经典 70 题，或 12Axes 扩展 288 题；题目、方向与计分权重均来自各自开源项目，不另造题目。</p>
        </article>
        <article class="feature-card">
          <span class="feature-no">02</span>
          <h2>原版结论匹配</h2>
          <p>最接近的意识形态沿用各自题库的原始锚点与距离公式：8values 加权距离，12Axes 平方距离。</p>
        </article>
        <article class="feature-card">
          <span class="feature-no">03</span>
          <h2>三维可旋转</h2>
          <p>把经济、权力、文化放进同一个空间。拖动旋转、滚轮缩放、悬停查看名称，并可把 Z 轴切换为外交轴。</p>
        </article>
      </section>

      <section class="method" id="about">
        <div class="method-intro">
          <div class="eyebrow"><span class="eyebrow-line"></span>HOW IT MAPS</div>
          <h2>价值轴，折进一个三维空间。</h2>
          <p>两套题库最终都给出四个 0–100 的聚合轴：经济、外交、民事与社会。网页将其中三个线性映射到 −10 到 +10 的空间坐标，第四个轴以结果条显示，并可在结果页切换为 Z 轴查看。</p>
          <p class="method-small">这是一张探索性示意图，不是学术量表；意识形态之间本就会重叠、流变，也会随具体议题移动。</p>
        </div>
        <div class="axis-map">
          <div class="axis-map-row"><span class="axis-badge x">X</span><div><strong>经济轴</strong><small>公有 / 计划 / 平等 ←→ 私有 / 市场 / 资本</small></div><code>x = (50 − e) ÷ 5</code></div>
          <div class="axis-map-row"><span class="axis-badge y">Y</span><div><strong>权力轴</strong><small>自由 / 分权 / 民主 ←→ 权威 / 集权 / 国家</small></div><code>y = (50 − g) ÷ 5</code></div>
          <div class="axis-map-row"><span class="axis-badge z">Z</span><div><strong>文化轴 · 可切换外交</strong><small>文化：传统 ←→ 进步；外交：民族 ←→ 全球</small></div><code>z = (s − 50) ÷ 5</code></div>
        </div>
      </section>`;

    app.querySelectorAll('.bank-card').forEach((card) => {
      card.addEventListener('click', () => setBank(card.dataset.bank));
    });
    if ($('startBtn')) $('startBtn').addEventListener('click', startNew);
    if ($('continueBtn')) $('continueBtn').addEventListener('click', () => {
      const n = bank().count;
      state.index = Math.max(0, Math.min(n - 1, state.answers.findIndex((v) => v === null || v === undefined)));
      state.view = 'quiz';
      render();
    });
    if ($('restartBtn')) $('restartBtn').addEventListener('click', startNew);
    if ($('viewSavedBtn')) $('viewSavedBtn').addEventListener('click', viewSavedResult);

    const canvas = $('heroChart');
    if (canvas) {
      activeChart = new IdeologyChart(canvas, {
        preview: true,
        autoRotate: true,
        ideologies: ideologiesFor(),
        zMode: 'culture',
        yaw: 0.58,
        pitch: 0.25
      });
    }
  }

  // ---------- quiz ----------
  function renderQuiz() {
    const b = bank();
    const N = b.count;
    if (state.index < 0) state.index = 0;
    if (state.index >= N) { finishQuiz(); return; }
    const answered = answeredCount();
    const progress = Math.round((answered / N) * 100);
    const current = state.answers[state.index];
    const buttons = b.options.map((o) => {
      const selected = current !== null && current !== undefined && current === o.value;
      return `<button class="answer-btn tone-${o.tone}${selected ? ' is-selected' : ''}" type="button" data-value="${o.value}" aria-pressed="${selected ? 'true' : 'false'}">
        <span class="answer-key">${o.key}</span>
        <span class="answer-copy"><strong>${o.zh}</strong><small>${o.en}</small></span>
        <span class="answer-indicator" aria-hidden="true"></span>
      </button>`;
    }).join('');

    app.innerHTML = `
      <section class="quiz-shell" aria-label="政治测试">
        <div class="quiz-top">
          <div>
            <div class="eyebrow"><span class="eyebrow-line"></span>${escapeHtml(b.zhName)} · QUESTIONNAIRE</div>
            <div class="question-counter">问题 <strong>${String(state.index + 1).padStart(2, '0')}</strong><span> / ${N}</span></div>
          </div>
          <div class="quiz-progress-wrap">
            <div class="quiz-progress-label"><span>已完成 ${answered} / ${N}</span><span>${progress}%</span></div>
            <div class="quiz-progress-track"><i style="width:${progress}%"></i></div>
          </div>
        </div>
        <div class="quiz-card">
          <div class="question-meta"><span>${escapeHtml(b.sourceLabel)}</span><span>${state.index + 1} / ${N}</span></div>
          <h1 class="question-text">${escapeHtml(b.texts[state.index])}</h1>
          <div class="answer-list" role="group" aria-label="选择你的态度">${buttons}</div>
          <div class="quiz-hint"><span class="hint-key">1–${b.options.length}</span> 也可用键盘快速选择 · 凭第一反应作答，没有对错</div>
        </div>
        <div class="quiz-bottom">
          <button class="btn btn-quiet" id="prevBtn" type="button" ${state.index === 0 ? 'disabled' : ''}>← 上一题</button>
          <span class="quiz-bottom-note">进度会保存在本机浏览器中</span>
          <button class="btn btn-quiet" id="resetQuizBtn" type="button">重新开始</button>
        </div>
      </section>`;

    quizLocked = false;
    app.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectAnswer(Number(btn.dataset.value), btn));
    });
    $('prevBtn').addEventListener('click', () => {
      if (quizLocked || state.index === 0) return;
      state.index--;
      saveProgress();
      renderQuiz();
    });
    $('resetQuizBtn').addEventListener('click', () => {
      if (confirm('重新开始会清空已有作答，确定吗？')) startNew();
    });
  }

  function selectAnswer(value, btn) {
    if (quizLocked || quizLocked === 'done') return;
    quizLocked = true;
    const idx = state.index;
    state.answers[idx] = value;
    saveProgress();
    if (btn) {
      btn.classList.add('is-selected');
      btn.setAttribute('aria-pressed', 'true');
    }
    const currentNumber = idx;
    setTimeout(() => {
      if (state.view !== 'quiz' || state.index !== currentNumber) return;
      if (state.index < bank().count - 1) {
        state.index++;
        saveProgress();
        renderQuiz();
      } else {
        quizLocked = 'done';
        finishQuiz();
      }
    }, 180);
  }

  // ---------- consistency module (supplemental, not scored in coordinates) ----------
  function checkQuestionAt(i) {
    const pair = CHECK.pairs[Math.floor(i / 2)];
    const concrete = i % 2 === 1;
    return { pair, concrete, text: concrete ? pair.concrete : pair.abstract };
  }
  function checkAnsweredCount() {
    return state.checkAnswers.reduce((n, v) => n + (v === null || v === undefined ? 0 : 1), 0);
  }
  function renderCheckQuiz() {
    if (!CHECK_TOTAL) { state.view = 'result'; render(); return; }
    if (state.checkIndex < 0) state.checkIndex = 0;
    if (state.checkIndex >= CHECK_TOTAL) { finishCheck(); return; }
    const answered = checkAnsweredCount();
    const progress = Math.round((answered / CHECK_TOTAL) * 100);
    const current = state.checkAnswers[state.checkIndex];
    const q = checkQuestionAt(state.checkIndex);
    const buttons = OPTIONS_FIVE.map((o) => {
      const selected = current !== null && current !== undefined && current === o.value;
      return `<button class="answer-btn tone-${o.tone}${selected ? ' is-selected' : ''}" type="button" data-value="${o.value}" aria-pressed="${selected ? 'true' : 'false'}">
        <span class="answer-key">${o.key}</span>
        <span class="answer-copy"><strong>${o.zh}</strong><small>${o.en}</small></span>
        <span class="answer-indicator" aria-hidden="true"></span>
      </button>`;
    }).join('');

    app.innerHTML = `
      <section class="quiz-shell" aria-label="补充题">
        <div class="quiz-top">
          <div>
            <div class="eyebrow"><span class="eyebrow-line"></span>${escapeHtml(CHECK.title)} · SUPPLEMENT</div>
            <div class="question-counter">问题 <strong>${String(state.checkIndex + 1).padStart(2, '0')}</strong><span> / ${CHECK_TOTAL}</span></div>
          </div>
          <div class="quiz-progress-wrap">
            <div class="quiz-progress-label"><span>已完成 ${answered} / ${CHECK_TOTAL}</span><span>${progress}%</span></div>
            <div class="quiz-progress-track"><i style="width:${progress}%"></i></div>
          </div>
        </div>
        <div class="quiz-card">
          <div class="question-meta"><span>不参与坐标计分</span><span>${state.checkIndex + 1} / ${CHECK_TOTAL}</span></div>
          <h1 class="question-text">${escapeHtml(q.text)}</h1>
          <div class="answer-list" role="group" aria-label="选择你的态度">${buttons}</div>
          <div class="quiz-hint"><span class="hint-key">1–5</span> ${escapeHtml(CHECK.intro)}</div>
        </div>
        <div class="quiz-bottom">
          <button class="btn btn-quiet" id="checkPrevBtn" type="button" ${state.checkIndex === 0 ? 'disabled' : ''}>← 上一题</button>
          <button class="btn btn-quiet" id="skipCheckBtn" type="button">跳过补充题</button>
        </div>
      </section>`;

    quizLocked = false;
    app.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectCheckAnswer(Number(btn.dataset.value), btn));
    });
    const prev = $('checkPrevBtn');
    if (prev) prev.addEventListener('click', () => {
      if (quizLocked || state.checkIndex === 0) return;
      state.checkIndex--;
      saveCheck();
      renderCheckQuiz();
    });
    const skip = $('skipCheckBtn');
    if (skip) skip.addEventListener('click', () => {
      state.checkSkipped = true;
      saveCheck();
      state.view = 'result';
      if (state.currentScores) updateQuery(state.currentScores);
      render();
      toast('已跳过补充题，不会生成张力报告');
    });
  }

  function selectCheckAnswer(value, btn) {
    if (quizLocked || quizLocked === 'done') return;
    quizLocked = true;
    const idx = state.checkIndex;
    state.checkAnswers[idx] = value;
    saveCheck();
    if (btn) {
      btn.classList.add('is-selected');
      btn.setAttribute('aria-pressed', 'true');
    }
    setTimeout(() => {
      if (state.view !== 'check' || state.checkIndex !== idx) return;
      if (state.checkIndex < CHECK_TOTAL - 1) {
        state.checkIndex++;
        saveCheck();
        renderCheckQuiz();
      } else {
        quizLocked = 'done';
        finishCheck();
      }
    }, 180);
  }

  function finishCheck() {
    state.checkDone = true;
    state.checkSkipped = false;
    saveCheck();
    state.view = 'result';
    if (state.currentScores) updateQuery(state.currentScores);
    render();
  }

  // 张力：同一件事的“原则”与“具体代价”两侧差距过大即为张力。
  // 只描述答题内部的不一致，不推断动机、不给出政治定性。
  function tensionItems() {
    if (!state.checkDone || state.checkAnswers.length !== CHECK_TOTAL) return [];
    const rows = [];
    CHECK.pairs.forEach((pair, i) => {
      const claim = state.checkAnswers[i * 2];
      const stake = state.checkAnswers[i * 2 + 1];
      if (claim === null || claim === undefined || stake === null || stake === undefined) return;
      const opposite = claim * stake < 0;
      let level = 'none';
      if (opposite) level = Math.min(Math.abs(claim), Math.abs(stake)) >= 1 ? 'strong' : 'medium';
      else if (Math.abs(claim - stake) >= 1) level = 'mild';
      rows.push({
        pair,
        claim,
        stake,
        level,
        direction: claim > stake ? 'claim' : stake > claim ? 'stake' : 'even'
      });
    });
    const order = { strong: 0, medium: 1, mild: 2, none: 3 };
    return rows.sort((a, b) => order[a.level] - order[b.level]);
  }

  function tensionSentence(row) {
    if (row.direction === 'claim') {
      return '在「' + row.pair.claim + '」上态度明确，但对「' + row.pair.stake + '」这类具体代价退让较多。';
    }
    if (row.direction === 'stake') {
      return '原则表述上有所保留，但在「' + row.pair.stake + '」这类具体做法上接受度更高。';
    }
    return '两侧强度相同而结论相反：同一件事的两面你给出了对等但不兼容的回答。';
  }

  function makeTensionCard() {
    if (!CHECK_TOTAL) return '';
    if (!state.checkDone) {
      return `
            <section class="axes-card tension-card">
              <div class="card-head"><h2>立场张力报告</h2><span>未生成</span></div>
              <p class="axes-note">补充题还没做，所以这一段没有读数。它不影响上面的坐标和标签，只影响这里的说明。</p>
              <div class="summary-actions"><button class="btn btn-quiet compact" id="takeCheckBtn" type="button">补做 ${CHECK_TOTAL} 道补充题</button></div>
            </section>`;
    }
    const rows = tensionItems();
    const flagged = rows.filter((r) => r.level !== 'none');
    const strong = flagged.filter((r) => r.level === 'strong').length;
    const medium = flagged.filter((r) => r.level === 'medium').length;
    const mild = flagged.filter((r) => r.level === 'mild').length;
    const levelZh = { strong: '明显', medium: '中等', mild: '轻度' };

    const summary = flagged.length
      ? '共 ' + flagged.length + ' 组出现张力（明显 ' + strong + ' 组 / 中等 ' + medium + ' 组 / 轻度 ' + mild + ' 组）。'
      : '8 组配对题里没有检测到明显张力：原则表述与具体代价基本对得上。';

    const top = flagged[0];
    let shellLine = '';
    if (top && state.currentScores) {
      const label = state.currentResult && state.currentResult.best ? state.currentResult.best.zh : '';
      if (top.direction === 'claim') {
        shellLine = '按主坐标你落在「' + escapeHtml(label) + '」。张力集中在原则层，说明你更接近这个标签的表述层，而不是它在具体政策上的那一层。';
      } else if (top.direction === 'stake') {
        shellLine = '按主坐标你落在「' + escapeHtml(label) + '」。张力反着来——具体做法上比原则更靠前，说明你更接近这类政策的实践者，而不是它的口号。';
      }
    }

    const rowsHtml = flagged.length
      ? flagged.map((r) => `
        <div class="tension-row">
          <div class="tension-row-head"><strong>${escapeHtml(r.pair.label)}</strong><span class="tension-level is-${r.level}">${levelZh[r.level]}</span></div>
          <p>${escapeHtml(tensionSentence(r))}</p>
        </div>`).join('')
      : '<p class="axes-note">没有需要展开的条目。</p>';

    return `
            <section class="axes-card tension-card">
              <div class="card-head"><h2>立场张力报告</h2><span>8 组配对题 · 不计入坐标</span></div>
              <p class="axes-note">${summary}</p>
              <details class="tension-body">
                <summary>展开逐条读数</summary>
                <div class="tension-rows">${rowsHtml}</div>
              </details>
              ${flagged.length ? '<p class="axes-note">上面说的“张力”只是答题内部的不一致，通常有三种解释：立场本身是混合的（不同议题按不同逻辑走）；对题目理解有偏差（把原则和这一具体做法读成了两件事）；或者口号层面的认同与具体政策层面的接受度并不一致。' + shellLine + '</p>' : ''}
              <p class="axes-note">这份报告只在本机生成：分享链接只包含坐标分数，不含补充题的作答。</p>
              <div class="summary-actions"><button class="btn btn-quiet compact" id="retakeCheckBtn" type="button">重做补充题</button></div>
            </section>`;
  }

  // ---------- result ----------
  function fraction(n) { return n.toFixed(1); }

  function makeAxisRows(sc) {
    const rows = [
      { name: '经济轴', desc: '平等 / 计划 ←→ 市场 / 私有', label: labelFor(sc.e, ECON_LABELS), leftName: '平等 · 公有', rightName: '市场 · 私有', leftVal: sc.e, rightVal: 100 - sc.e, cl: '#d6584d', cr: '#248e77' },
      { name: '外交轴', desc: '民族 / 国家 ←→ 国际 / 全球', label: labelFor(sc.d, DIPL_LABELS), leftName: '民族 · 实力', rightName: '国际 · 和平', leftVal: 100 - sc.d, rightVal: sc.d, cl: '#c78b38', cr: '#2c86c9' },
      { name: '民事轴', desc: '自由 / 分权 ←→ 权威 / 秩序', label: labelFor(sc.g, GOVT_LABELS), leftName: '自由 · 分权', rightName: '权威 · 秩序', leftVal: sc.g, rightVal: 100 - sc.g, cl: '#7b60d4', cr: '#2d6fb7' },
      { name: '社会轴', desc: '传统 / 宗教 ←→ 进步 / 世俗', label: labelFor(sc.s, SCTY_LABELS), leftName: '传统 · 宗教', rightName: '进步 · 世俗', leftVal: 100 - sc.s, rightVal: sc.s, cl: '#c58d3b', cr: '#2f8f69' }
    ];
    return rows.map((r) => `
      <div class="axis-row">
        <div class="axis-row-top">
          <div class="axis-row-name"><strong>${r.name}</strong><span>${r.desc}</span></div>
          <span class="axis-row-label">${r.label}</span>
        </div>
        <div class="axis-bar" role="img" aria-label="${r.leftName} ${fraction(r.leftVal)}%，${r.rightName} ${fraction(r.rightVal)}%">
          <i style="width:${r.leftVal}%;background:${r.cl}"></i><i style="width:${r.rightVal}%;background:${r.cr}"></i>
        </div>
        <div class="axis-values"><span><b>${fraction(r.leftVal)}%</b> ${r.leftName}</span><span>${r.rightName} <b>${fraction(r.rightVal)}%</b></span></div>
      </div>`).join('');
  }

  function makeAxes12Rows() {
    const pct = state.currentScores && state.currentScores.axes12 ? state.currentScores.axes12 : null;
    if (!pct) return '<p class="axes-note">这个结果链接只包含四轴聚合分数，12 轴明细请在本机完成测试后查看。</p>';
    const rowColors = ['#5a9fd4', '#7b60d4', '#c78b38', '#c96a5a', '#2d6fb7', '#d6584d', '#8a9a5b', '#2f8f69', '#b0773f', '#4f8fb8', '#946aa8', '#3aa08f'];
    return AX12.axes.map((ax, i) => {
      const val = pct[i];
      const label = labelFor(val, ax.labels);
      const color = rowColors[i % rowColors.length];
      return `
      <div class="axis-row">
        <div class="axis-row-top">
          <div class="axis-row-name"><strong>${escapeHtml(ax.zh)}轴</strong><span>${escapeHtml(ax.posZh)} ←→ ${escapeHtml(ax.negZh)}</span></div>
          <span class="axis-row-label">${escapeHtml(label)}</span>
        </div>
        <div class="axis-bar" role="img" aria-label="${escapeHtml(ax.posZh)} ${fraction(val)}%，${escapeHtml(ax.negZh)} ${fraction(100 - val)}%">
          <i style="width:${val}%;background:${color}"></i><i style="width:${100 - val}%;background:#c9c2b4"></i>
        </div>
        <div class="axis-values"><span><b>${fraction(val)}%</b> ${escapeHtml(ax.posZh)}</span><span>${escapeHtml(ax.negZh)} <b>${fraction(100 - val)}%</b></span></div>
      </div>`;
    }).join('');
  }

  function updateCoordsUI() {
    if (!state.currentScores) return;
    const sc = state.currentScores;
    const x = (50 - sc.e) / 5;
    const y = (50 - sc.g) / 5;
    const z = state.zMode === 'culture' ? (sc.s - 50) / 5 : (sc.d - 50) / 5;
    const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
    set('coordX', fmtCoord(x));
    set('coordY', fmtCoord(y));
    set('coordZ', fmtCoord(z));
    set('coordZLabel', state.zMode === 'culture' ? 'Z · 文化' : 'Z · 外交');
    const dir = (v, pos, neg, mid) => Math.abs(v) < 0.6 ? mid : (v > 0 ? pos : neg);
    const xd = dir(x, '私有 / 市场', '公有 / 计划', '经济中间');
    const yd = dir(y, '权威 / 集权', '自由 / 分权', '权力中间');
    const zd = state.zMode === 'culture' ? dir(z, '世俗 / 进步', '传统 / 保守', '文化中间') : dir(z, '国际 / 全球', '民族 / 主权', '外交中间');
    set('coordRead', '经济上靠近「' + xd + '」，权力上靠近「' + yd + '」，' + (state.zMode === 'culture' ? '文化' : '外交') + '上靠近「' + zd + '」。');
    document.querySelectorAll('.z-option').forEach((b) => {
      const on = b.dataset.z === state.zMode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // ---------- ideology profile modal ----------
  function statValue(stats, key) {
    const v = Number(stats && stats[key]);
    return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 50;
  }

  function statSide(v, high, low, mid) {
    if (v >= 60) return high;
    if (v <= 40) return low;
    return mid;
  }

  function profileStatRow(label, value, low, high, color) {
    return `<div class="profile-stat">
      <div class="profile-stat-top"><span>${escapeHtml(label)}</span><b>${escapeHtml(String(value))}</b></div>
      <div class="profile-stat-bar"><i style="width:${value}%;background:${color}"></i></div>
      <div class="profile-stat-ends"><span>${escapeHtml(low)}</span><span>${escapeHtml(high)}</span></div>
    </div>`;
  }

  function showIdeologyModalItem(item, items) {
    const content = $('ideologyModalContent');
    if (!content) return;
    const is12 = state.bankId === 'axes12';
    const bankInfo = INFO[state.bankId] || {};
    const meta = bankInfo[item.name] || {};
    const desc = meta.desc || item.desc || '暂无文字解析。';
    const figures = Array.isArray(meta.figures) ? meta.figures : [];
    const stats = item.stats || {};
    const e = statValue(stats, 'econ');
    const d = statValue(stats, 'dipl');
    const g = statValue(stats, 'govt');
    const s = statValue(stats, 'scty');
    const read = '经济 ' + e + '（' + statSide(e, '偏平等 · 公有', '偏市场 · 私有', '居中') + '）'
      + ' · 外交 ' + d + '（' + statSide(d, '偏国际 · 全球', '偏民族 · 国家', '居中') + '）'
      + ' · 民事 ' + g + '（' + statSide(g, '偏自由 · 分权', '偏权威 · 秩序', '居中') + '）'
      + ' · 社会 ' + s + '（' + statSide(s, '偏进步 · 世俗', '偏传统 · 保守', '居中') + '）。';
    const chips = items.length > 1
      ? '<div class="ideology-modal-chips" role="group" aria-label="同一点位上的意识形态">'
        + items.map((it, idx) => '<button class="ideology-chip' + (it.name === item.name ? ' is-active' : '') + '" type="button" data-ideology-pick="' + idx + '" aria-pressed="' + (it.name === item.name) + '">' + escapeHtml(it.zh) + '</button>').join('')
        + '</div>'
      : '';
    const figureHtml = figures.length
      ? figures.map((f) => `<div class="ideology-figure">
          <div class="ideology-figure-top"><strong>${escapeHtml(f.name || '')}</strong>${f.role ? '<span>' + escapeHtml(f.role) + '</span>' : ''}</div>
          <p>${escapeHtml(f.desc || '')}</p>
        </div>`).join('')
      : '<p class="ideology-empty">暂无代表资料。</p>';
    const coordsSection = is12
      ? `<section class="ideology-modal-section">
          <h3>你的十二轴结果</h3>
          <div class="ideology-modal-axes axes-list">${makeAxes12Rows()}</div>
          <p class="ideology-modal-read">这 12 个轴来自原始 12Axes 的问题与计分，展示你的作答在各轴上的位置；上方的意识形态解析与下方人物资料对应你点击的意识形态条目。</p>
        </section>`
      : `<section class="ideology-modal-section">
          <h3>四轴坐标</h3>
          <div class="profile-stats">
            ${profileStatRow('经济轴', e, '平等 · 公有', '市场 · 私有', '#d6584d')}
            ${profileStatRow('外交轴', d, '民族 · 国家', '国际 · 全球', '#2c86c9')}
            ${profileStatRow('民事轴', g, '自由 · 分权', '权威 · 秩序', '#7b60d4')}
            ${profileStatRow('社会轴', s, '传统 · 宗教', '进步 · 世俗', '#2f8f69')}
          </div>
          <p class="ideology-modal-read">${escapeHtml(read)}</p>
        </section>`;

    content.innerHTML = `
      <div class="ideology-modal-head">
        <div class="eyebrow"><span class="eyebrow-line"></span>IDEOLOGY PROFILE · ${escapeHtml(bank().zhName)}</div>
        <h2 id="ideologyModalTitle">${escapeHtml(item.zh)}</h2>
        <div class="ideology-modal-en">${escapeHtml(item.name || '')}</div>
      </div>
      ${chips}
      <section class="ideology-modal-section">
        <h3>意识形态解析</h3>
        <p class="ideology-modal-desc">${escapeHtml(desc)}</p>
      </section>
      ${coordsSection}
      <section class="ideology-modal-section">
        <h3>相似的人物 / 团体</h3>
        <div class="ideology-figures">${figureHtml}</div>
      </section>
      <p class="ideology-modal-note">人物与团体为与该意识形态常被关联的代表性例子，不代表其全部立场，也不构成对任何个人或组织的评价；仅供理解参考。</p>`;

    if (items.length > 1) {
      content.querySelectorAll('[data-ideology-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.ideologyPick);
          if (items[idx]) showIdeologyModalItem(items[idx], items);
        });
      });
    }
  }

  function openIdeologyModal(info) {
    const modal = $('ideologyModal');
    if (!modal || !info) return;
    const items = Array.isArray(info.items) && info.items.length ? info.items : [];
    if (!items.length) return;
    modalReturnFocus = document.activeElement || null;
    showIdeologyModalItem(items[0], items);
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const closeBtn = $('ideologyModalClose');
    if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
  }

  function closeIdeologyModal() {
    const modal = $('ideologyModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (activeChart && typeof activeChart.clearSelection === 'function') activeChart.clearSelection();
    if (modalReturnFocus && typeof modalReturnFocus.focus === 'function') {
      try { modalReturnFocus.focus(); } catch (err) { /* focus restore is best-effort */ }
    }
    modalReturnFocus = null;
  }

  function renderResultView() {
    if (!state.currentScores) { goLanding(); return; }
    const is12 = state.bankId === 'axes12';
    const result = computeResult(state.currentScores);
    state.currentResult = result;
    const sc = result.scores;
    const near = result.ranked.slice(1, 4).map((r) => r.item.zh);
    const x = (50 - sc.e) / 5, y = (50 - sc.g) / 5;
    const z = state.zMode === 'culture' ? (sc.s - 50) / 5 : (sc.d - 50) / 5;
    const matchNote = is12
      ? '沿用 12Axes 的平方距离计算，共 ' + AX12_IDEOLOGIES.length + ' 个意识形态锚点。'
      : '沿用 8values 的加权距离计算，共 53 个意识形态锚点。';
    const descBlock = is12 && result.best.desc
      ? '<p class="match-desc">' + escapeHtml(result.best.desc) + '</p>'
      : '';
    const axesCardTitle = is12 ? '十二个价值轴' : '四个价值轴';
    const axesCardNote = is12
      ? '每轴两端合计 100%；正方向（彩色一侧）为「' + escapeHtml(AX12.axes[0].posZh) + '」式的前半极。计分采用题库自带的桶位权重（4/3/2/1，正反向各半）：轴百分比 = 该轴加权累计 ÷ 该轴满分；全部选中立或全部选同一选项时自然回到 50。'
      : '每个轴两端合计 100%。这是 8values 原有计分输出；三维图是它的可视化投影。8values 原版仅有四轴；12Axes 扩展版的测试结果额外提供 12 轴结果查看（在「十二个价值轴」卡片和点击意识形态后的解析弹窗中）。';

    app.innerHTML = `
      <section class="result-shell">
        <div class="result-heading">
          <div>
            <div class="eyebrow"><span class="eyebrow-line"></span>YOUR RESULT · ${escapeHtml(bank().zhName)}</div>
            <h1>你的意识形态坐标</h1>
          </div>
          <button class="btn btn-quiet" id="topRetakeBtn" type="button">重新测试</button>
        </div>

        ${state.sample ? `
        <div class="sample-bar">
          <span class="sample-badge">示例结果</span>
          <div class="sample-switch" role="group" aria-label="选择示例题库">
            <button class="sample-tab${is12 ? '' : ' is-active'}" data-sample="eight" type="button">8values 经典版 · 示例</button>
            <button class="sample-tab${is12 ? ' is-active' : ''}" data-sample="axes12" type="button">12Axes 扩展版 · 示例</button>
          </div>
          <span class="sample-note">两套示例的四轴都取 50，落在「中间主义」；这不是任何人的作答。</span>
        </div>` : ''}

        <div class="result-grid">
          <section class="chart-card" aria-label="三维意识形态坐标图">
            <div class="chart-head">
              <div>
                <div class="dark-eyebrow">3D POLITICAL SPACE</div>
                <h2>三维意识形态坐标</h2>
              </div>
              <div class="chart-tools">
                <button class="chart-tool" id="resetViewBtn" type="button" title="重置视角">重置视角</button>
                <button class="chart-tool" id="autoRotateBtn" type="button" title="自动旋转">自动旋转</button>
                <button class="chart-tool" id="downloadChartBtn" type="button" title="保存 PNG">保存 PNG</button>
              </div>
            </div>
            <div class="z-row">
              <span class="z-row-label">Z 轴显示</span>
              <div class="z-switch" role="group" aria-label="选择 Z 轴">
                <button class="z-option${state.zMode === 'culture' ? ' is-active' : ''}" data-z="culture" type="button">文化：传统 ←→ 进步</button>
                <button class="z-option${state.zMode === 'diplomacy' ? ' is-active' : ''}" data-z="diplomacy" type="button">外交：民族 ←→ 全球</button>
              </div>
            </div>
            <div class="chart-stage" id="chartStage">
              <canvas id="resultChart" tabindex="0" aria-label="可交互的三维意识形态坐标图。点击点位查看意识形态解析；方向键旋转，加减号缩放，数字 0 或 R 重置视角。"></canvas>
              <div class="chart-tooltip" id="chartTooltip"></div>
              <div class="chart-stage-badge">拖动旋转 · 滚轮缩放 · 点击点位查看解析</div>
            </div>
            <div class="chart-foot">
              <div class="chart-legend">
                <span><i style="background:#ef665a"></i>左翼 · 威权</span>
                <span><i style="background:#a088ff"></i>左翼 · 自由</span>
                <span><i style="background:#e3a44c"></i>右翼 · 威权</span>
                <span><i style="background:#5da9f6"></i>右翼 · 自由</span>
                <span><i style="background:#9aacc0"></i>中间</span>
              </div>
              <div class="chart-keyboard">键盘：←↑↓→ 旋转 · +/− 缩放 · R 复位</div>
            </div>
          </section>

          <aside class="result-side">
            <section class="summary-card">
              <div class="eyebrow"><span class="eyebrow-line"></span>CLOSEST MATCH</div>
              <div class="match-kicker">你的意识形态最接近</div>
              <div class="match-name">${escapeHtml(result.best.zh)}</div>
              <div class="match-en">${escapeHtml(result.best.name)}</div>
              ${descBlock}
              <button class="match-info-btn" id="openMatchInfoBtn" type="button">查看「${escapeHtml(result.best.zh)}」的解析与相似人物 →</button>
              <p class="summary-note">${matchNote}匹配是一个近似标签；各轴的得分通常比标签本身更值得参考。</p>
              <div class="near-row"><span>距离最近的另外几个</span><strong>${near.map(escapeHtml).join(' · ')}</strong></div>
              <div class="coord-chips">
                <div class="coord-chip x"><span>X · 经济</span><strong id="coordX">${fmtCoord(x)}</strong></div>
                <div class="coord-chip y"><span>Y · 权力</span><strong id="coordY">${fmtCoord(y)}</strong></div>
                <div class="coord-chip z"><span id="coordZLabel">${state.zMode === 'culture' ? 'Z · 文化' : 'Z · 外交'}</span><strong id="coordZ">${fmtCoord(z)}</strong></div>
              </div>
              <p class="coord-read" id="coordRead"></p>
              <div class="summary-actions">
                ${state.sample
                  ? '<button class="btn btn-primary compact" id="sampleStartBtn" type="button"><span>去测自己的结果</span><span class="btn-arrow">→</span></button>'
                  : '<button class="btn btn-primary compact" id="copyResultBtn" type="button"><span>复制结果链接</span><span class="btn-arrow">↗</span></button>'}
                <button class="btn btn-quiet compact" id="retakeBtn" type="button">再测一次</button>
              </div>
            </section>

            ${is12 ? makeConsistencyCard(state.answers) : ''}

            ${is12 && !state.shared ? makeTensionCard() : ''}

            <section class="axes-card">
              <div class="card-head"><h2>${axesCardTitle}</h2><span>${is12 ? '12Axes 原始百分比' : '8values 原始百分比'}</span></div>
              <div class="axes-list">${is12 ? makeAxes12Rows() : makeAxisRows(sc)}</div>
              <p class="axes-note">${axesCardNote}</p>
            </section>
          </aside>
        </div>
      </section>`;

    updateCoordsUI();

    const tooltip = $('chartTooltip');
    const chartStage = $('chartStage');
    activeChart = new IdeologyChart($('resultChart'), {
      zMode: state.zMode,
      ideologies: ideologiesFor(),
      userScores: result.scores,
      matched: result.best,
      autoRotate: state.autoRotate,
      interactive: true,
      onSelect: (info) => openIdeologyModal(info),
      onHover: (info) => {
        if (!tooltip) return;
        if (!info) { tooltip.classList.remove('is-visible'); return; }
        const zName = state.zMode === 'culture' ? 'Z 文化' : 'Z 外交';
        tooltip.innerHTML = '<strong>' + escapeHtml(info.names.join(' / ')) + '</strong><span>X ' + fmtCoord(info.x) + ' · Y ' + fmtCoord(info.y) + ' · ' + zName + ' ' + fmtCoord(info.z) + '</span>';
        tooltip.classList.add('is-visible');
        const sw = chartStage.clientWidth, sh = chartStage.clientHeight;
        const tw = tooltip.offsetWidth, th = tooltip.offsetHeight;
        let left = info.px + 16;
        let top = info.py - th - 12;
        if (left + tw > sw - 8) left = info.px - tw - 16;
        if (top < 8) top = info.py + 18;
        tooltip.style.left = Math.max(8, Math.min(left, sw - tw - 8)) + 'px';
        tooltip.style.top = Math.max(8, Math.min(top, sh - th - 8)) + 'px';
      }
    });

    const autoBtn = $('autoRotateBtn');
    const syncAutoBtn = () => {
      if (!autoBtn) return;
      autoBtn.textContent = state.autoRotate ? '暂停旋转' : '自动旋转';
      autoBtn.classList.toggle('is-active', state.autoRotate);
    };
    syncAutoBtn();
    if (autoBtn) autoBtn.addEventListener('click', () => {
      state.autoRotate = !state.autoRotate;
      if (activeChart) activeChart.setAutoRotate(state.autoRotate);
      syncAutoBtn();
    });
    if ($('resetViewBtn')) $('resetViewBtn').addEventListener('click', () => activeChart && activeChart.resetView());
    if ($('downloadChartBtn')) $('downloadChartBtn').addEventListener('click', () => {
      if (!activeChart) return;
      const a = document.createElement('a');
      a.download = 'political-coordinate.png';
      a.href = activeChart.canvas.toDataURL('image/png');
      a.click();
      toast('坐标图已保存为 PNG');
    });
    document.querySelectorAll('.z-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.z;
        if (mode === state.zMode) return;
        state.zMode = mode;
        saveZMode();
        if (activeChart) activeChart.setZMode(mode);
        updateCoordsUI();
      });
    });
    const copyBtn = $('copyResultBtn');
    if (copyBtn) copyBtn.addEventListener('click', copyResultLink);
    if ($('retakeBtn')) $('retakeBtn').addEventListener('click', startNew);
    if ($('topRetakeBtn')) $('topRetakeBtn').addEventListener('click', startNew);
    app.querySelectorAll('.sample-tab').forEach((tab) => {
      tab.addEventListener('click', () => showSample(tab.dataset.sample));
    });
    const sampleStartBtn = $('sampleStartBtn');
    if (sampleStartBtn) sampleStartBtn.addEventListener('click', () => {
      state.savedBankId = state.bankId;
      saveBankId();
      startNew();
    });
    const takeCheckBtn = $('takeCheckBtn');    if (takeCheckBtn) takeCheckBtn.addEventListener('click', () => {
      if (!state.checkAnswers.length) clearCheck();
      state.checkIndex = state.checkAnswers.findIndex((v) => v === null || v === undefined);
      if (state.checkIndex < 0) state.checkIndex = 0;
      state.view = 'check';
      render();
    });
    const retakeCheckBtn = $('retakeCheckBtn');
    if (retakeCheckBtn) retakeCheckBtn.addEventListener('click', () => {
      clearCheck();
      state.view = 'check';
      render();
    });
    const openMatchInfoBtn = $('openMatchInfoBtn');
    if (openMatchInfoBtn) openMatchInfoBtn.addEventListener('click', () => openIdeologyModal({ items: [result.best] }));
  }

  async function copyResultLink() {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast('结果链接已复制');
    } catch (err) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove();
        toast('结果链接已复制');
      } catch (err2) {
        toast('复制失败，请手动复制地址栏链接');
      }
    }
  }

  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2400);
  }

  // ---------- boot ----------
  const saved = loadSaved();
  if (saved) {
    state.bankId = saved.bankId;
    state.loadedBankId = saved.bankId;
    state.answers = saved.answers;
    state.index = saved.index;
  } else {
    state.bankId = state.savedBankId;
    state.loadedBankId = state.savedBankId;
    state.answers = new Array(bank().count).fill(null);
  }
  const savedCheck = loadCheck();
  if (savedCheck) {
    state.checkAnswers = savedCheck.answers;
    state.checkIndex = savedCheck.index;
    state.checkDone = savedCheck.done;
    state.checkSkipped = savedCheck.skipped;
  } else {
    state.checkAnswers = new Array(CHECK_TOTAL).fill(null);
  }
  try {
    const zm = localStorage.getItem(Z_KEY);
    if (zm === 'culture' || zm === 'diplomacy') state.zMode = zm;
  } catch (err) {}

  // 入口一律是首页：只有分享链接（?bank=/?e=…）才直接进结果。
  // 本机存了完整作答时不再自动跳“上次结果”，否则打开就像进了一个凭空出现的结果页。
  const queryScores = parseQuery();
  if (queryScores) {
    state.bankId = queryScores.bankId;
    state.currentScores = queryScores.scores;
    state.shared = true;
    state.view = 'result';
  } else {
    state.view = 'landing';
  }

  $('brandHome').addEventListener('click', goLanding);
  $('navSample').addEventListener('click', () => showSample());
  $('navAbout').addEventListener('click', (e) => {
    if (state.view !== 'landing') {
      e.preventDefault();
      state.view = 'landing'; state.shared = false; state.sample = false; state.currentScores = null;
      state.bankId = state.savedBankId;
      clearQuery(); render();
      requestAnimationFrame(() => {
        const el = $('about');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((state.view !== 'quiz' && state.view !== 'check') || quizLocked) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const options = state.view === 'check' ? OPTIONS_FIVE : bank().options;
    const map = {};
    options.forEach((o) => { map[o.key] = String(o.value); });
    if (Object.prototype.hasOwnProperty.call(map, e.key)) {
      const btn = document.querySelector('.answer-btn[data-value="' + map[e.key] + '"]');
      if (btn) { e.preventDefault(); btn.click(); }
    } else if (e.key === 'ArrowLeft') {
      const prev = $(state.view === 'check' ? 'checkPrevBtn' : 'prevBtn');
      if (prev && !prev.disabled) { e.preventDefault(); prev.click(); }
    }
  });

  const ideologyModal = $('ideologyModal');
  if (ideologyModal) {
    ideologyModal.addEventListener('click', (e) => {
      const target = e.target;
      if (target === ideologyModal || (target && target.classList && target.classList.contains('ideology-modal-stat'))) {
        closeIdeologyModal();
      }
    });
  }
  const ideologyModalClose = $('ideologyModalClose');
  if (ideologyModalClose) ideologyModalClose.addEventListener('click', closeIdeologyModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ideologyModal && !ideologyModal.hidden) {
      e.preventDefault();
      closeIdeologyModal();
    }
  });

  render();
})();

