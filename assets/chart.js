/* 8values³ — dependency-free interactive 3D canvas chart. */
(function (global) {
  'use strict';

  const DATA = global.EIGHTVALUES_3D_DATA;
  const TAU = Math.PI * 2;
  const DIST = 48;
  const AXIS_COLORS = { x: '#f06a5e', y: '#69afff', z: '#39c8a1' };
  const POINT_COLORS = {
    leftAuth: '#ef665a',
    leftLib: '#a088ff',
    rightAuth: '#e3a44c',
    rightLib: '#5da9f6',
    center: '#9aacc0'
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function deg(v) { return v * Math.PI / 180; }
  function rgba(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  class IdeologyChart {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.options = Object.assign({ interactive: true, preview: false, autoRotate: false, zMode: 'culture', zoom: 1 }, options || {});
      this.interactive = this.options.interactive !== false && !this.options.preview;
      this.preview = !!this.options.preview;
      this.zMode = this.options.zMode || 'culture';
      this.userScores = this.options.userScores || null;
      this.matched = this.options.matched || null;
      this.autoRotate = this.options.autoRotate !== undefined ? !!this.options.autoRotate : this.preview;
      this.onHover = typeof this.options.onHover === 'function' ? this.options.onHover : null;
      this.onSelect = typeof this.options.onSelect === 'function' ? this.options.onSelect : null;
      this.defaultYaw = this.options.yaw !== undefined ? this.options.yaw : 0.58;
      this.defaultPitch = this.options.pitch !== undefined ? this.options.pitch : 0.25;
      this.yaw = this.defaultYaw;
      this.pitch = this.defaultPitch;
      this.zoom = this.options.zoom || 1;
      this.w = 0; this.h = 0; this.dpr = 1;
      this._destroyed = false;
      this._raf = null;
      this._last = 0;
      this._hoverKey = null;
      this._selectedKey = null;
      this._screenGroups = [];
      this._drag = null;
      this._downAt = null;
      this._moved = false;
      this._pointers = new Map();
      this._pinch = null;
      this._abort = new AbortController();
      this._buildGroups();
      this._bindEvents();
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(canvas);
      this.resize();
      if (this.autoRotate) this._startLoop();
    }

    _bindEvents() {
      const c = this.canvas;
      const sig = { signal: this._abort.signal };

      c.addEventListener('pointerdown', (e) => {
        if (!this.interactive) return;
        if (e.button !== undefined && e.button !== 0) return;
        c.focus({ preventScroll: true });
        c.setPointerCapture?.(e.pointerId);
        this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this._downAt = { x: e.clientX, y: e.clientY };
        this._moved = false;
        if (this._pointers.size === 2) {
          const pts = Array.from(this._pointers.values());
          this._pinch = { dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: this.zoom };
          this._drag = null;
          this._moved = true;
        } else if (this._pointers.size === 1) {
          this._drag = { x: e.clientX, y: e.clientY };
          this._clearHover();
        }
        e.preventDefault();
      }, sig);

      c.addEventListener('pointermove', (e) => {
        if (!this.interactive) return;
        if (this._pointers.has(e.pointerId)) this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this._pointers.size === 2 && this._pinch) {
          const pts = Array.from(this._pointers.values());
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          this.zoom = clamp(this._pinch.zoom * (d / Math.max(1, this._pinch.dist)), 0.65, 1.9);
          this._moved = true;
          this.draw();
          e.preventDefault();
          return;
        }
        if (this._drag) {
          if (this._downAt && Math.hypot(e.clientX - this._downAt.x, e.clientY - this._downAt.y) > 6) {
            this._moved = true;
          }
          const dx = e.clientX - this._drag.x;
          const dy = e.clientY - this._drag.y;
          this.yaw += dx * 0.0072;
          this.pitch = clamp(this.pitch + dy * 0.0062, -1.15, 1.15);
          this._drag.x = e.clientX; this._drag.y = e.clientY;
          this.draw();
          return;
        }
        const rect = c.getBoundingClientRect();
        const px = e.clientX - rect.left, py = e.clientY - rect.top;
        let best = null, bestD = 16;
        for (const g of this._screenGroups) {
          const d = Math.hypot(g.px - px, g.py - py);
          if (d < bestD) { bestD = d; best = g; }
        }
        const key = best ? best.key : null;
        if (key !== this._hoverKey) {
          this._hoverKey = key;
          this.draw();
          if (this.onHover) this.onHover(best ? this._hoverInfo(best) : null);
        }
      }, sig);

      const endPointer = (e, isUp) => {
        const hadPointer = this._pointers.has(e.pointerId);
        const wasOnly = this._pointers.size === 1;
        this._pointers.delete(e.pointerId);
        if (this._pointers.size < 2) this._pinch = null;
        if (this._pointers.size === 0) {
          this._drag = null;
          this._downAt = null;
        }
        c.releasePointerCapture?.(e.pointerId);
        if (isUp && hadPointer && wasOnly && !this._moved && this.onSelect) {
          const rect = c.getBoundingClientRect();
          const px = e.clientX - rect.left, py = e.clientY - rect.top;
          let best = null, bestD = 20;
          for (const g of this._screenGroups) {
            const d = Math.hypot(g.px - px, g.py - py);
            if (d < bestD) { bestD = d; best = g; }
          }
          if (best) {
            this._selectedKey = best.key;
            this.draw();
            this.onSelect(this._hoverInfo(best));
          }
        }
      };
      c.addEventListener('pointerup', (e) => endPointer(e, true), sig);
      c.addEventListener('pointercancel', (e) => endPointer(e, false), sig);
      c.addEventListener('pointerleave', () => { if (this.interactive) this._clearHover(); }, sig);

      c.addEventListener('wheel', (e) => {
        if (!this.interactive) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.08 : 0.925;
        this.zoom = clamp(this.zoom * factor, 0.65, 1.9);
        this.draw();
      }, { passive: false, signal: this._abort.signal });

      c.addEventListener('keydown', (e) => {
        if (!this.interactive) return;
        let handled = true;
        if (e.key === 'ArrowLeft') this.yaw -= 0.08;
        else if (e.key === 'ArrowRight') this.yaw += 0.08;
        else if (e.key === 'ArrowUp') this.pitch = clamp(this.pitch - 0.06, -1.15, 1.15);
        else if (e.key === 'ArrowDown') this.pitch = clamp(this.pitch + 0.06, -1.15, 1.15);
        else if (e.key === '+' || e.key === '=') this.zoom = clamp(this.zoom * 1.08, 0.65, 1.9);
        else if (e.key === '-' || e.key === '_') this.zoom = clamp(this.zoom * 0.925, 0.65, 1.9);
        else if (e.key === '0' || e.key.toLowerCase() === 'r') this.resetView();
        else handled = false;
        if (handled) { e.preventDefault(); this.draw(); }
      }, sig);
    }

    _hoverInfo(g) {
      return { names: g.names.slice(), items: g.items.slice(), x: g.x, y: g.y, z: g.z, px: g.px, py: g.py };
    }

    clearSelection() {
      if (this._selectedKey !== null) {
        this._selectedKey = null;
        this.draw();
      }
    }

    _clearHover() {
      if (this._hoverKey !== null) {
        this._hoverKey = null;
        this.draw();
      }
      if (this.onHover) this.onHover(null);
    }

    _coordFromStats(stats) {
      return {
        x: (50 - stats.econ) / 5,
        y: (50 - stats.govt) / 5,
        z: this.zMode === 'culture' ? (stats.scty - 50) / 5 : (stats.dipl - 50) / 5
      };
    }

    _coordFromScores(scores) {
      return {
        x: (50 - scores.e) / 5,
        y: (50 - scores.g) / 5,
        z: this.zMode === 'culture' ? (scores.s - 50) / 5 : (scores.d - 50) / 5
      };
    }

    _buildGroups() {
      const map = new Map();
      const list = this.options.ideologies || DATA.ideologies;
      for (const item of list) {
        const c = this._coordFromStats(item.stats);
        const key = c.x.toFixed(2) + '|' + c.y.toFixed(2) + '|' + c.z.toFixed(2);
        if (!map.has(key)) map.set(key, { key, x: c.x, y: c.y, z: c.z, names: [], items: [] });
        const g = map.get(key);
        g.names.push(item.zh);
        g.items.push(item);
      }
      this.groups = Array.from(map.values());
      if (this.userScores) this.userCoord = this._coordFromScores(this.userScores);
      if (this.matched && this.matched.stats) this.matchedCoord = this._coordFromStats(this.matched.stats);
    }

    _colorFor(x, y) {
      if (Math.abs(x) < 1.3 && Math.abs(y) < 1.3) return POINT_COLORS.center;
      if (x < 0) return y > 0 ? POINT_COLORS.leftAuth : POINT_COLORS.leftLib;
      return y > 0 ? POINT_COLORS.rightAuth : POINT_COLORS.rightLib;
    }

    _rotate(p) {
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      const x1 = p.x * cy + p.z * sy;
      const z1 = -p.x * sy + p.z * cy;
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const y1 = p.y * cp - z1 * sp;
      const z2 = p.y * sp + z1 * cp;
      return { x: x1, y: y1, z: z2 };
    }

    _rawProject(p) {
      const r = this._rotate(p);
      const k = DIST / (DIST - r.z);
      return { x: r.x * k, y: r.y * k, z: r.z };
    }

    _baseFor(w, h) {
      const corners = [];
      for (const x of [-10, 10]) for (const y of [-10, 10]) for (const z of [-10, 10]) corners.push({ x, y, z });
      let maxX = 0, maxY = 0;
      for (const p of corners) {
        const r = this._rawProject(p);
        maxX = Math.max(maxX, Math.abs(r.x));
        maxY = Math.max(maxY, Math.abs(r.y));
      }
      return Math.min((w * 0.425) / Math.max(maxX, 0.001), (h * 0.405) / Math.max(maxY, 0.001)) * this.zoom;
    }

    _project(p, base) {
      const r = this._rawProject(p);
      return { x: this.w / 2 + r.x * base, y: this.h / 2 - r.y * base, depth: r.z };
    }

    resize() {
      if (this._destroyed) return;
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      if (w !== this.w || h !== this.h || dpr !== this.dpr) {
        this.w = w; this.h = h; this.dpr = dpr;
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
      }
      this.draw();
    }

    draw() {
      if (this._destroyed || !this.w || !this.h) return;
      const ctx = this.ctx;
      const w = this.w, h = this.h;
      const base = this._baseFor(w, h);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createRadialGradient(w * 0.52, h * 0.40, 0, w * 0.52, h * 0.45, Math.max(w, h) * 0.82);
      bg.addColorStop(0, '#182b47');
      bg.addColorStop(0.48, '#101d32');
      bg.addColorStop(1, '#080f1c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // subtle vignette
      const vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(255,255,255,.035)');
      vg.addColorStop(0.45, 'rgba(255,255,255,0)');
      vg.addColorStop(1, 'rgba(0,0,0,.24)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);

      this._drawGrid(ctx, base);
      this._drawAxes(ctx, base);
      this._drawPoints(ctx, base);
      this._drawMatched(ctx, base);
      this._drawUser(ctx, base);
      this._drawTags(ctx, base);
    }

    _path3(ctx, pts, base, close) {
      pts.forEach((p, i) => {
        const s = this._project(p, base);
        if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
      });
      if (close) ctx.closePath();
    }

    _line3(ctx, a, b, base) {
      const p = this._project(a, base), q = this._project(b, base);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }

    _drawGrid(ctx, base) {
      const faces = [
        { pts: [{x:-10,y:-10,z:-10},{x:10,y:-10,z:-10},{x:10,y:-10,z:10},{x:-10,y:-10,z:10}], fill: 'rgba(84,148,220,.045)' },
        { pts: [{x:-10,y:-10,z:-10},{x:10,y:-10,z:-10},{x:10,y:10,z:-10},{x:-10,y:10,z:-10}], fill: 'rgba(255,255,255,.018)' },
        { pts: [{x:-10,y:-10,z:-10},{x:-10,y:10,z:-10},{x:-10,y:10,z:10},{x:-10,y:-10,z:10}], fill: 'rgba(255,255,255,.025)' }
      ];
      for (const f of faces) {
        ctx.beginPath();
        this._path3(ctx, f.pts, base, true);
        ctx.fillStyle = f.fill;
        ctx.fill();
      }

      const ticks = [-10, -5, 0, 5, 10];
      ctx.lineWidth = 0.8;
      for (const t of ticks) {
        const major = t === 0;
        ctx.strokeStyle = major ? 'rgba(154,188,228,.15)' : 'rgba(154,188,228,.065)';
        // floor y = -10
        this._line3(ctx, {x:t,y:-10,z:-10}, {x:t,y:-10,z:10}, base);
        this._line3(ctx, {x:-10,y:-10,z:t}, {x:10,y:-10,z:t}, base);
        // back wall z = -10
        this._line3(ctx, {x:t,y:-10,z:-10}, {x:t,y:10,z:-10}, base);
        this._line3(ctx, {x:-10,y:t,z:-10}, {x:10,y:t,z:-10}, base);
        // left wall x = -10
        this._line3(ctx, {x:-10,y:t,z:-10}, {x:-10,y:t,z:10}, base);
        this._line3(ctx, {x:-10,y:-10,z:t}, {x:-10,y:10,z:t}, base);
      }

      const edges = [
        [[-10,-10,-10],[10,-10,-10]], [[10,-10,-10],[10,10,-10]], [[10,10,-10],[-10,10,-10]], [[-10,10,-10],[-10,-10,-10]],
        [[-10,-10,10],[10,-10,10]], [[10,-10,10],[10,10,10]], [[10,10,10],[-10,10,10]], [[-10,10,10],[-10,-10,10]],
        [[-10,-10,-10],[-10,-10,10]], [[10,-10,-10],[10,-10,10]], [[10,10,-10],[10,10,10]], [[-10,10,-10],[-10,10,10]]
      ];
      ctx.strokeStyle = 'rgba(175,198,230,.15)';
      ctx.lineWidth = 1;
      for (const e of edges) this._line3(ctx, {x:e[0][0],y:e[0][1],z:e[0][2]}, {x:e[1][0],y:e[1][1],z:e[1][2]}, base);
    }

    _drawPill(ctx, text, x, y, align, color, borderColor, bg) {
      const font = (this.preview ? 11 : (this.w < 520 ? 11 : 12.5));
      ctx.save();
      ctx.font = '600 ' + font + 'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
      const tw = ctx.measureText(text).width;
      const ph = font + 12, padX = 9;
      let left = align === 'right' ? x - tw - padX * 2 : x;
      left = clamp(left, 6, this.w - tw - padX * 2 - 6);
      const top = clamp(y - ph / 2, 6, this.h - ph - 6);
      ctx.fillStyle = bg || 'rgba(8,14,26,.78)';
      roundRect(ctx, left, top, tw + padX * 2, ph, ph / 2);
      ctx.fill();
      ctx.strokeStyle = borderColor || 'rgba(255,255,255,.16)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = color || '#dbe7f6';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(text, left + padX, top + ph / 2 + 0.5);
      ctx.restore();
      return { left, top, width: tw + padX * 2, height: ph };
    }

    _drawAxes(ctx, base) {
      const axes = [
        { key:'x', n:{x:-10,y:0,z:0}, p:{x:10,y:0,z:0}, neg:'X− 公有·计划', pos:'市场·私有 X+' },
        { key:'y', n:{x:0,y:-10,z:0}, p:{x:0,y:10,z:0}, neg:'自由·分权 Y−', pos:'权威·集权 Y+' },
        { key:'z', n:{x:0,y:0,z:-10}, p:{x:0,y:0,z:10}, neg: this.zMode === 'culture' ? 'Z− 传统' : 'Z− 民族·国家', pos: this.zMode === 'culture' ? '进步·世俗 Z+' : '国际·全球 Z+' }
      ];
      for (const ax of axes) {
        const color = AXIS_COLORS[ax.key];
        const a = this._project(ax.n, base), b = this._project(ax.p, base);
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = color;

        const tipX = b.x + ux * 7, tipY = b.y + uy * 7;
        const px = -uy, py = ux;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(b.x - ux * 5 + px * 4.2, b.y - uy * 5 + py * 4.2);
        ctx.lineTo(b.x - ux * 5 - px * 4.2, b.y - uy * 5 - py * 4.2);
        ctx.closePath();
        ctx.fill();

        // origin dot
        const o = this._project({x:0,y:0,z:0}, base);
        ctx.beginPath();
        ctx.arc(o.x, o.y, 2.2, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,.38)';
        ctx.fill();
        ctx.restore();

        const negX = a.x - ux * 12, negY = a.y - uy * 12;
        const posX = b.x + ux * 15, posY = b.y + uy * 15;
        this._drawPill(ctx, ax.neg, negX, negY, negX < this.w / 2 ? 'right' : 'left', color, rgba(color, .25));
        this._drawPill(ctx, ax.pos, posX, posY, posX < this.w / 2 ? 'right' : 'left', color, rgba(color, .25));
      }
    }

    _drawPoints(ctx, base) {
      const screen = [];
      for (const g of this.groups) {
        const p = this._project(g, base);
        screen.push(Object.assign({ px: p.x, py: p.y, depth: p.depth, color: this._colorFor(g.x, g.y) }, g));
      }
      screen.sort((a, b) => a.depth - b.depth);
      this._screenGroups = screen;

      for (const g of screen) {
        const hovered = g.key === this._hoverKey;
        const selected = g.key === this._selectedKey;
        const isMatched = this.matchedCoord && Math.hypot(g.x - this.matchedCoord.x, g.y - this.matchedCoord.y, g.z - this.matchedCoord.z) < 0.02;
        const r = hovered ? 6.8 : selected ? 6.2 : isMatched ? 5.7 : (this.preview ? 3.1 : 4.0);
        ctx.save();
        if (selected && !hovered) {
          ctx.beginPath();
          ctx.arc(g.px, g.py, r + 5.5, 0, TAU);
          ctx.strokeStyle = 'rgba(255,209,102,.92)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(g.px, g.py, r * 2.4, 0, TAU);
        ctx.fillStyle = rgba(g.color, hovered || selected ? 0.25 : 0.14);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(g.px, g.py, r, 0, TAU);
        ctx.fillStyle = g.color;
        ctx.fill();
        ctx.strokeStyle = hovered || selected ? 'rgba(255,255,255,.98)' : 'rgba(255,255,255,.68)';
        ctx.lineWidth = hovered || selected ? 1.6 : 0.9;
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawMatched(ctx, base) {
      if (!this.matchedCoord) return;
      const p = this._project(this.matchedCoord, base);
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.7;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    _star(ctx, x, y, outer, inner) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const r = i % 2 === 0 ? outer : inner;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    _drawUser(ctx, base) {
      if (!this.userCoord) return;
      const p = this._project(this.userCoord, base);
      ctx.save();
      const halo = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
      halo.addColorStop(0, 'rgba(255,96,82,.45)');
      halo.addColorStop(0.5, 'rgba(255,96,82,.14)');
      halo.addColorStop(1, 'rgba(255,96,82,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, TAU); ctx.fill();

      ctx.strokeStyle = 'rgba(255,116,101,.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p.x, p.y, this.preview ? 19 : 21, 0, TAU); ctx.stroke();

      ctx.shadowColor = '#ff5d4e';
      ctx.shadowBlur = 18;
      this._star(ctx, p.x, p.y, this.preview ? 10 : 11.5, this.preview ? 4.5 : 5);
      ctx.fillStyle = '#ff6456';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fff7ed';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    _drawTags(ctx, base) {
      if (!this.userCoord) return;
      const u = this._project(this.userCoord, base);
      const m = this.matchedCoord ? this._project(this.matchedCoord, base) : null;
      if (m && this.matched && Math.hypot(u.x - m.x, u.y - m.y) < 26) {
        this._drawPill(ctx, '★ 你 · ' + this.matched.zh, u.x + (u.x > this.w * 0.68 ? -17 : 17), clamp(u.y - 36, 26, this.h - 28), u.x > this.w * 0.68 ? 'right' : 'left', '#fff1e8', 'rgba(255,109,92,.7)', 'rgba(26,14,21,.93)');
        return;
      }
      this._drawPill(ctx, '★ 你', u.x + (u.x > this.w * 0.82 ? -16 : 15), clamp(u.y - 26, 24, this.h - 24), u.x > this.w * 0.82 ? 'right' : 'left', '#fff1e8', 'rgba(255,109,92,.72)', 'rgba(26,14,21,.93)');
      if (m && this.matched) {
        const align = m.x > this.w * 0.72 ? 'right' : 'left';
        const tx = m.x + (align === 'right' ? -15 : 15);
        const ty = m.y < 52 ? m.y + 32 : m.y + 28;
        this._drawPill(ctx, this.matched.zh, tx, ty, align, '#ffe3a6', 'rgba(255,209,102,.55)', 'rgba(8,14,26,.9)');
      }
    }

    setZMode(mode) {
      this.zMode = mode;
      this._hoverKey = null;
      this._selectedKey = null;
      if (this.onHover) this.onHover(null);
      this._buildGroups();
      this.draw();
    }

    setAutoRotate(on) {
      this.autoRotate = !!on;
      if (this.autoRotate) this._startLoop();
    }

    resetView() {
      this.yaw = this.defaultYaw;
      this.pitch = this.defaultPitch;
      this.zoom = this.options.zoom || 1;
      this.draw();
    }

    _startLoop() {
      if (this._raf !== null || this._destroyed) return;
      this._last = performance.now();
      const tick = (t) => {
        if (this._destroyed) return;
        const dt = Math.min(48, t - this._last);
        this._last = t;
        if (this.autoRotate) {
          this.yaw += dt * 0.00013;
          this.draw();
        }
        if (this.autoRotate || this.preview) this._raf = requestAnimationFrame(tick);
        else { this._raf = null; }
      };
      this._raf = requestAnimationFrame(tick);
    }

    destroy() {
      this._destroyed = true;
      this._abort.abort();
      this._resizeObserver.disconnect();
      if (this._raf !== null) cancelAnimationFrame(this._raf);
      this._raf = null;
      if (this.onHover) this.onHover(null);
    }
  }

  global.IdeologyChart = IdeologyChart;
})(window);
