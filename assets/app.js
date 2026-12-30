/* 8values³ — multi-bank quiz (8values 70 + 12Axes 288), scoring, result view and 3D chart wiring. */
(function () {
  'use strict';

  const DATA = window.EIGHTVALUES_3D_DATA;
  const AX12 = window.TWELVEAXES_DATA;
  const SAMPLE = { e: 80, d: 30, g: 30, s: 70 };
  const BANK_KEY = '8values3d.bank.v1';
  const Z_KEY = '8values3d.zmode.v1';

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
      desc: '8values 原版 70 道题，四轴计分、52 种意识形态锚点与加权距离公式。',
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
      desc: '12 个价值轴、288 道题、38 种意识形态锚点；三维图沿用四轴聚合坐标。',
      count: AX12.questions.length,
      texts: AX12.questions,
      options: OPTIONS_SEVEN,
      ideologyCount: AX12.ideologies.length,
      minutes: 20
    }
  };
  const AX12_AGG = AX12.meta.aggregates; // econ->f(Equality), govt->e(Security), dipl->k(Protectionist), scty->h(Progressive)
  const AX12_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'];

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
    zMode: 'culture',
    currentScores: null,
    shared: false,
    autoRotate: false
  };

  let activeChart = null;
  let quizLocked = false;
  let toastTimer = null;

  const $ = (id) => document.getElementById(id);
  const app = $('app');

  function bank() { return BANKS[state.bankId]; }
  function ideologiesFor() { return state.bankId === 'axes12' ? AX12.ideologies : DATA.ideologies; }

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

  function scoreAxes12(answers) {
    const sums = new Array(12).fill(0);
    for (let i = 0; i < answers.length; i++) {
      const v = answers[i];
      if (v === null || v === undefined) continue;
      const axis = Math.floor(i / 24);
      const bucket = Math.floor((i % 24) / 3);
      sums[axis] += v * (bucket < 4 ? 1 : -1);
    }
    const pct = sums.map((s) => Number(Math.max(0, Math.min(100, 50 + s)).toFixed(1)));
    // Aggregates per the original 12Axes results page: econ=f, govt=e, dipl=k, scty=h
    const pick = (letter) => pct[AX12_LETTERS.indexOf(letter)];
    return { e: pick(AX12_AGG.econ), d: pick(AX12_AGG.dipl), g: pick(AX12_AGG.govt), s: pick(AX12_AGG.scty), axes12: pct };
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
      return { bankId: 'axes12', scores: { e: pick(AX12_AGG.econ), d: pick(AX12_AGG.dipl), g: pick(AX12_AGG.govt), s: pick(AX12_AGG.scty), axes12 } };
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
    destroyChart();
    quizLocked = false;
    if (state.view === 'landing') renderLanding();
    else if (state.view === 'quiz') renderQuiz();
    else renderResultView();
    window.scrollTo(0, 0);
  }

  function goLanding() {
    state.view = 'landing';
    state.shared = false;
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
    state.autoRotate = false;
    state.bankId = state.savedBankId;
    saveProgress();
    clearQuery();
    state.view = 'quiz';
    render();
  }
  function viewSavedResult() {
    if (answeredCount() !== bank().count) return;
    state.currentScores = scoreAnswers(state.answers);
    state.shared = false;
    state.view = 'result';
    updateQuery(state.currentScores);
    render();
  }
  function showSample() {
    state.bankId = 'eight'; // sample is an 8values-style demo result
    state.currentScores = Object.assign({}, SAMPLE);
    state.shared = true;
    state.view = 'result';
    updateQuery(state.currentScores);
    render();
  }
  function finishQuiz() {
    state.currentScores = scoreAnswers(state.answers);
    state.shared = false;
    state.view = 'result';
    saveProgress();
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
      ? '沿用 12Axes 原版的 38 个意识形态锚点与平方距离计算（经济 = 平等轴、权力 = 安全轴、外交 = 贸易保护轴、文化 = 进步轴）。'
      : '沿用原版 8values 的 52 个意识形态锚点与加权距离计算。';
    const descBlock = is12 && result.best.desc
      ? '<p class="match-desc">' + escapeHtml(result.best.desc) + '</p>'
      : '';
    const axesCardTitle = is12 ? '十二个价值轴' : '四个价值轴';
    const axesCardNote = is12
      ? '每轴两端合计 100%；正方向（彩色一侧）为「' + escapeHtml(AX12.axes[0].posZh) + '」式的前半极。计算方式与原版 longquiz 一致：轴百分比 = 50 + 累计加权分。'
      : '每个轴两端合计 100%。这是 8values 原有计分输出；三维图是它的可视化投影。';

    app.innerHTML = `
      <section class="result-shell">
        <div class="result-heading">
          <div>
            <div class="eyebrow"><span class="eyebrow-line"></span>YOUR RESULT · ${escapeHtml(bank().zhName)}</div>
            <h1>你的意识形态坐标</h1>
          </div>
          <button class="btn btn-quiet" id="topRetakeBtn" type="button">重新测试</button>
        </div>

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
              <canvas id="resultChart" tabindex="0" aria-label="可交互的三维意识形态坐标图。方向键旋转，加减号缩放，数字 0 或 R 重置视角。"></canvas>
              <div class="chart-tooltip" id="chartTooltip"></div>
              <div class="chart-stage-badge">拖动旋转 · 滚轮缩放 · 悬停查看</div>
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
              <p class="summary-note">${matchNote}匹配是一个近似标签；各轴的得分通常比标签本身更值得参考。</p>
              <div class="near-row"><span>距离最近的另外几个</span><strong>${near.map(escapeHtml).join(' · ')}</strong></div>
              <div class="coord-chips">
                <div class="coord-chip x"><span>X · 经济</span><strong id="coordX">${fmtCoord(x)}</strong></div>
                <div class="coord-chip y"><span>Y · 权力</span><strong id="coordY">${fmtCoord(y)}</strong></div>
                <div class="coord-chip z"><span id="coordZLabel">${state.zMode === 'culture' ? 'Z · 文化' : 'Z · 外交'}</span><strong id="coordZ">${fmtCoord(z)}</strong></div>
              </div>
              <p class="coord-read" id="coordRead"></p>
              <div class="summary-actions">
                <button class="btn btn-primary compact" id="copyResultBtn" type="button"><span>复制结果链接</span><span class="btn-arrow">↗</span></button>
                <button class="btn btn-quiet compact" id="retakeBtn" type="button">再测一次</button>
              </div>
            </section>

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
  try {
    const zm = localStorage.getItem(Z_KEY);
    if (zm === 'culture' || zm === 'diplomacy') state.zMode = zm;
  } catch (err) {}

  const queryScores = parseQuery();
  if (queryScores) {
    state.bankId = queryScores.bankId;
    state.currentScores = queryScores.scores;
    state.shared = true;
    state.view = 'result';
  } else if (saved && state.bankId === state.savedBankId && answeredCount() === bank().count) {
    state.currentScores = scoreAnswers(state.answers);
    state.view = 'result';
  } else {
    state.view = 'landing';
  }

  $('brandHome').addEventListener('click', goLanding);
  $('navSample').addEventListener('click', showSample);
  $('navAbout').addEventListener('click', (e) => {
    if (state.view !== 'landing') {
      e.preventDefault();
      state.view = 'landing'; state.shared = false; state.currentScores = null;
      state.bankId = state.savedBankId;
      clearQuery(); render();
      requestAnimationFrame(() => {
        const el = $('about');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (state.view !== 'quiz' || quizLocked) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const map = {};
    bank().options.forEach((o) => { map[o.key] = String(o.value); });
    if (Object.prototype.hasOwnProperty.call(map, e.key)) {
      const btn = document.querySelector('.answer-btn[data-value="' + map[e.key] + '"]');
      if (btn) { e.preventDefault(); btn.click(); }
    } else if (e.key === 'ArrowLeft') {
      const prev = $('prevBtn');
      if (prev && !prev.disabled) { e.preventDefault(); prev.click(); }
    }
  });

  render();
})();
