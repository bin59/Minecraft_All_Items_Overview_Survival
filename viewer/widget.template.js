/*!
 * Minecraft 全物品查询组件 <mc-item-search>
 * Java Edition __VERSION__ · __COUNT__ items · 零依赖 / Shadow DOM / 自包含图标
 * 用法：<script src="./mc-item-search.js"></script> <mc-item-search></mc-item-search>
 */
(function () {
  'use strict';

  const DATA = __MC_ITEM_DATA__;

  const CATEGORIES = ['全部', '方块', '燃料', '材料/其他', '刷怪蛋', '盔甲/装备', '食物', '武器', '工具'];

  const STYLE = `
    :host {
      --mc-bg: #f7f4ec;
      --mc-surface: #fffdf8;
      --mc-surface-2: #f0ebdf;
      --mc-border: #e2dac8;
      --mc-text: #2f2d27;
      --mc-muted: #7a7568;
      --mc-accent: #5c9e52;
      --mc-accent-dark: #437a3b;
      --mc-accent-soft: #e6f1e2;
      --mc-wood: #c88a3b;
      --mc-shadow: 0 2px 10px rgba(63, 54, 38, .06);
      --mc-radius: 10px;
      display: block;
      color: var(--mc-text);
      font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif;
      box-sizing: border-box;
    }
    :host([theme="dark"]) {
      --mc-bg: #1e211c;
      --mc-surface: #272b25;
      --mc-surface-2: #30352d;
      --mc-border: #3c4339;
      --mc-text: #e8e6dc;
      --mc-muted: #9a9e92;
      --mc-accent: #7dc06e;
      --mc-accent-dark: #5fa152;
      --mc-accent-soft: #2e3d2b;
      --mc-wood: #d8a35c;
      --mc-shadow: 0 2px 10px rgba(0, 0, 0, .25);
    }
    *, *::before, *::after { box-sizing: border-box; }
    .root {
      height: 100%; min-height: 420px; display: flex; flex-direction: column;
      background: var(--mc-bg); border: 1px solid var(--mc-border);
      border-radius: var(--mc-radius); overflow: hidden;
    }
    :host([embed]) .root { border: 0; border-radius: 0; }
    button, input, select { font: inherit; color: inherit; }
    button { cursor: pointer; }

    /* Toolbar */
    .toolbar {
      display: flex; gap: 12px; align-items: center; flex-wrap: wrap;
      padding: 14px 16px 10px; background: var(--mc-surface);
      border-bottom: 1px solid var(--mc-border);
    }
    .search-wrap { position: relative; flex: 1 1 260px; display: flex; align-items: center; }
    .search-wrap svg { position: absolute; left: 11px; width: 16px; height: 16px; fill: var(--mc-muted); pointer-events: none; }
    input.search {
      width: 100%; padding: 9px 34px 9px 34px; border: 1px solid var(--mc-border);
      border-radius: 8px; background: var(--mc-bg); outline: none; transition: border-color .15s, box-shadow .15s;
    }
    input.search:focus { border-color: var(--mc-accent); box-shadow: 0 0 0 3px var(--mc-accent-soft); }
    .kbd {
      position: absolute; right: 10px; font-size: 11px; color: var(--mc-muted);
      border: 1px solid var(--mc-border); border-radius: 4px; padding: 0 5px; background: var(--mc-surface);
      pointer-events: none;
    }
    .tool-right { display: flex; gap: 8px; align-items: center; }
    select.sort, .btn {
      padding: 8px 10px; border: 1px solid var(--mc-border); border-radius: 8px;
      background: var(--mc-surface); font-size: 13px; white-space: nowrap;
    }
    select.sort:hover, .btn:hover { border-color: var(--mc-accent); }
    .btn.lang { font-weight: 600; min-width: 56px; }
    .btn.active { background: var(--mc-accent); color: #fff; border-color: var(--mc-accent); }

    /* Filters */
    .filters {
      padding: 10px 16px; display: flex; flex-direction: column; gap: 8px;
      background: var(--mc-surface); border-bottom: 1px solid var(--mc-border);
    }
    .chips, .toggles { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .chip {
      padding: 4px 11px; border-radius: 999px; border: 1px solid var(--mc-border);
      background: var(--mc-bg); font-size: 12px; color: var(--mc-muted); transition: all .12s;
    }
    .chip:hover { border-color: var(--mc-accent); color: var(--mc-text); }
    .chip.on { background: var(--mc-accent); border-color: var(--mc-accent); color: #fff; font-weight: 600; }
    .chip .n { opacity: .7; margin-left: 4px; font-size: 11px; }
    .toggle {
      display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--mc-muted);
      padding: 3px 9px; border: 1px dashed var(--mc-border); border-radius: 6px; user-select: none; cursor: pointer;
    }
    .toggle input { accent-color: var(--mc-accent); margin: 0; }
    .toggle:has(input:checked) { color: var(--mc-text); border-style: solid; border-color: var(--mc-accent); background: var(--mc-accent-soft); }

    /* Body */
    .body { flex: 1; min-height: 0; display: flex; }
    .grid-pane { flex: 1; min-width: 0; overflow-y: auto; padding: 10px 16px 24px; }
    .count-bar {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 12px; color: var(--mc-muted); padding: 2px 0 10px;
    }
    .grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 8px;
    }
    :host([compact]) .grid { grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); gap: 6px; }
    .card {
      display: flex; align-items: center; gap: 9px; padding: 8px; text-align: left;
      background: var(--mc-surface); border: 1px solid var(--mc-border); border-radius: 8px;
      box-shadow: var(--mc-shadow); transition: transform .12s, border-color .12s, background .12s;
      min-width: 0;
    }
    .card:hover { transform: translateY(-2px); border-color: var(--mc-accent); }
    .card.sel { border-color: var(--mc-accent); background: var(--mc-accent-soft); }
    :host([compact]) .card { padding: 6px; gap: 7px; }
    .icon-box {
      width: 40px; height: 40px; flex: none; display: grid; place-items: center;
      background: var(--mc-surface-2); border-radius: 6px; border: 1px solid var(--mc-border);
      background-image: linear-gradient(45deg, rgba(128,128,128,.06) 25%, transparent 25%),
        linear-gradient(-45deg, rgba(128,128,128,.06) 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, rgba(128,128,128,.06) 75%),
        linear-gradient(-45deg, transparent 75%, rgba(128,128,128,.06) 75%);
      background-size: 12px 12px; background-position: 0 0, 0 6px, 6px -6px, -6px 0;
    }
    :host([compact]) .icon-box { width: 32px; height: 32px; }
    .icon-box img { width: 32px; height: 32px; image-rendering: pixelated; object-fit: contain; }
    :host([compact]) .icon-box img { width: 26px; height: 26px; }
    .icon-box .no-icon { font-size: 18px; color: var(--mc-muted); }
    .card-info { min-width: 0; flex: 1; }
    .card-name {
      font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden;
      text-overflow: ellipsis; display: block;
    }
    .card-id {
      font-size: 10px; color: var(--mc-muted); white-space: nowrap; overflow: hidden;
      text-overflow: ellipsis; display: block; font-family: ui-monospace, Consolas, monospace;
    }
    .card-meta { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 3px; }
    .tag {
      font-size: 10px; padding: 0 5px; line-height: 16px; border-radius: 4px;
      background: var(--mc-surface-2); color: var(--mc-muted); white-space: nowrap;
    }
    .tag.hi { background: var(--mc-accent-soft); color: var(--mc-accent-dark); }
    :host([theme="dark"]) .tag.hi { color: var(--mc-accent); }
    :host([compact]) .card-meta { display: none; }
    .empty {
      text-align: center; padding: 60px 20px; color: var(--mc-muted); font-size: 13px;
    }
    .empty .big { font-size: 28px; margin-bottom: 8px; }
    .load-more { text-align: center; padding: 14px 0 4px; font-size: 12px; color: var(--mc-muted); }
    .load-more button {
      padding: 7px 18px; border: 1px solid var(--mc-border); border-radius: 8px;
      background: var(--mc-surface); font-size: 12px;
    }
    .load-more button:hover { border-color: var(--mc-accent); }

    /* Detail */
    .detail {
      width: 310px; flex: none; border-left: 1px solid var(--mc-border);
      background: var(--mc-surface); overflow-y: auto; padding: 16px;
    }
    .detail[hidden] { display: none; }
    .detail-head { display: flex; gap: 12px; align-items: center; margin-bottom: 14px; }
    .detail-head .icon-box { width: 56px; height: 56px; }
    .detail-head .icon-box img { width: 44px; height: 44px; }
    .detail-title { font-size: 16px; font-weight: 700; line-height: 1.3; word-break: break-word; }
    .detail-sub { font-size: 12px; color: var(--mc-muted); margin-top: 2px; word-break: break-word; }
    .close-btn {
      margin-left: auto; align-self: flex-start; border: 0; background: none;
      font-size: 18px; color: var(--mc-muted); padding: 0 4px;
    }
    .copy-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .copy-row .btn { font-size: 11px; padding: 5px 9px; font-family: ui-monospace, Consolas, monospace; }
    .sec-title {
      font-size: 11px; font-weight: 700; letter-spacing: .06em; color: var(--mc-muted);
      text-transform: uppercase; margin: 16px 0 7px; padding-bottom: 4px;
      border-bottom: 1px solid var(--mc-border);
    }
    .props { display: grid; grid-template-columns: auto 1fr; gap: 5px 12px; font-size: 12px; }
    .props dt { color: var(--mc-muted); }
    .props dd { margin: 0; text-align: right; word-break: break-word; font-weight: 500; }
    .tags-wrap { display: flex; flex-wrap: wrap; gap: 4px; }
    .tags-wrap .tag { font-family: ui-monospace, Consolas, monospace; font-size: 10px; }
    .note { font-size: 11px; color: var(--mc-muted); margin-top: 14px; line-height: 1.6; }

    /* Compact / mobile detail as overlay */
    :host([compact]) .body { position: relative; }
    :host([compact]) .detail {
      position: absolute; inset: 0; width: auto; z-index: 5; box-shadow: var(--mc-shadow);
    }
    @media (max-width: 760px) {
      .detail { position: absolute; inset: 0; width: auto; z-index: 5; }
      .grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
      .toolbar { padding: 10px 12px 8px; }
      .filters { padding: 8px 12px; }
      .grid-pane { padding: 8px 12px 20px; }
    }
  `;

  const ICON_PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" fill="#e8e4d8"/><path d="M4 8h8M8 4v8" stroke="#b0aa99" stroke-width="1.5"/></svg>'
  );

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function num(v, digits) {
    if (v == null || !isFinite(v)) return '';
    return Number(v.toFixed ? v.toFixed(digits || 0) : v).toString();
  }

  class McItemSearch extends HTMLElement {
    static get observedAttributes() { return ['lang', 'category', 'query', 'theme', 'compact', 'embed']; }

    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._state = {
        query: '', category: '全部', sort: 'id', lang: 'zh',
        flags: { enchantable: false, durable: false, stack1: false, approximate: false },
        selected: null, shown: 0, pageSize: 120
      };
      this._filtered = [];
      this._catCount = {};
      for (const it of DATA.items) {
        for (const c of (it.categories || [])) this._catCount[c] = (this._catCount[c] || 0) + 1;
      }
    }

    connectedCallback() {
      this._state.lang = this.getAttribute('lang') === 'en' ? 'en' : 'zh';
      this._state.category = this.getAttribute('category') || '全部';
      if (!CATEGORIES.includes(this._state.category)) this._state.category = '全部';
      this._state.query = this.getAttribute('query') || '';
      this.shadowRoot.innerHTML = `<style>${STYLE}</style>` + this._template();
      this._bind();
      this._renderChips();
      this._apply();
    }

    attributeChangedCallback(name, oldVal, newVal) {
      if (!this.shadowRoot || !this.shadowRoot.firstElementChild || oldVal === newVal) return;
      if (name === 'lang') this._state.lang = newVal === 'en' ? 'en' : 'zh';
      if (name === 'category') this._state.category = CATEGORIES.includes(newVal) ? newVal : '全部';
      if (name === 'query') this._state.query = newVal || '';
      this._apply();
    }

    _template() {
      const s = this._state;
      return `
      <div class="root">
        <div class="toolbar">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            <input class="search" type="search" placeholder="搜索中文名 / English / ID / 标签…" value="${esc(s.query)}" aria-label="搜索物品">
            <span class="kbd">/</span>
          </div>
          <div class="tool-right">
            <select class="sort" aria-label="排序">
              <option value="id">按 ID 排序</option>
              <option value="name_zh">按中文名</option>
              <option value="damage">攻击伤害 ↓</option>
              <option value="durability">耐久 ↓</option>
              <option value="fuel">燃料秒数 ↓</option>
              <option value="nutrition">食物营养 ↓</option>
              <option value="rarity">稀有度 ↓</option>
            </select>
            <button class="btn lang" type="button" title="切换语言">${s.lang === 'zh' ? '中 / EN' : 'EN / 中'}</button>
          </div>
        </div>
        <div class="filters">
          <div class="chips"></div>
          <div class="toggles">
            <label class="toggle"><input type="checkbox" data-flag="enchantable"> 可附魔</label>
            <label class="toggle"><input type="checkbox" data-flag="durable"> 有耐久</label>
            <label class="toggle"><input type="checkbox" data-flag="stack1"> 不可堆叠</label>
            <label class="toggle"><input type="checkbox" data-flag="approximate"> 近似图标</label>
          </div>
        </div>
        <div class="body">
          <div class="grid-pane">
            <div class="count-bar"><span class="count"></span><span class="ver">Java ${esc(DATA.meta.version)} · ${DATA.items.length} 物品</span></div>
            <div class="grid"></div>
            <div class="load-more"></div>
          </div>
          <aside class="detail" hidden></aside>
        </div>
      </div>`;
    }

    _q(sel) { return this.shadowRoot.querySelector(sel); }

    _bind() {
      const root = this.shadowRoot;
      let timer;
      this._q('.search').addEventListener('input', e => {
        clearTimeout(timer);
        const v = e.target.value;
        timer = setTimeout(() => { this._state.query = v; this._apply(); }, 70);
      });
      this._q('.search').addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.target.value = ''; this._state.query = ''; this._apply(); }
      });
      this._q('.sort').addEventListener('change', e => { this._state.sort = e.target.value; this._apply(); });
      this._q('.btn.lang').addEventListener('click', () => {
        this._state.lang = this._state.lang === 'zh' ? 'en' : 'zh';
        this.setAttribute('lang', this._state.lang);
        this._q('.btn.lang').textContent = this._state.lang === 'zh' ? '中 / EN' : 'EN / 中';
        this._renderGrid();
        if (this._state.selected) this._renderDetail(this._state.selected);
      });
      root.querySelectorAll('[data-flag]').forEach(el => {
        el.addEventListener('change', () => {
          this._state.flags[el.dataset.flag] = el.checked;
          this._apply();
        });
      });
      root.querySelectorAll('.chips').forEach(el => {
        el.addEventListener('click', e => {
          const btn = e.target.closest('.chip');
          if (!btn) return;
          this._state.category = btn.dataset.cat;
          this._renderChips();
          this._apply();
        });
      });
      this._q('.grid').addEventListener('click', e => {
        const card = e.target.closest('.card');
        if (!card) return;
        const item = this._filtered[Number(card.dataset.idx)];
        this.select(item);
      });
      this._q('.detail').addEventListener('click', e => {
        if (e.target.closest('.close-btn')) { this._closeDetail(); return; }
        const cp = e.target.closest('[data-copy]');
        if (cp) this._copy(cp.dataset.copy);
      });
      this._q('.load-more').addEventListener('click', () => this._renderGrid(true));
      this._q('.grid-pane').addEventListener('scroll', e => {
        const el = e.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 260) this._renderGrid(true);
      });
      document.addEventListener('keydown', e => {
        if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
          const rect = this.getBoundingClientRect();
          if (rect.top < innerHeight && rect.bottom > 0) { e.preventDefault(); this._q('.search').focus(); }
        }
      });
    }

    _renderChips() {
      const s = this._state;
      this._q('.chips').innerHTML = CATEGORIES.map(c => {
        const n = c === '全部' ? DATA.items.length : (this._catCount[c] || 0);
        return `<button class="chip ${s.category === c ? 'on' : ''}" data-cat="${esc(c)}" type="button">${esc(c)}<span class="n">${n}</span></button>`;
      }).join('');
    }

    _apply() {
      const s = this._state;
      const terms = s.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const f = s.flags;
      let list = DATA.items.filter(it => {
        if (s.category !== '全部' && !(it.categories || []).includes(s.category)) return false;
        if (f.enchantable && !(it.enchantability > 0)) return false;
        if (f.durable && !(it.max_damage > 0)) return false;
        if (f.stack1 && it.max_stack_size !== 1) return false;
        if (f.approximate && !(it.icon && it.icon.approximate)) return false;
        if (terms.length) {
          const hay = [it.name_zh, it.name_en, it.name, it.id, it.lang_key,
            (it.categories || []).join(' '), (it.tags || []).join(' ')].join(' ').toLowerCase();
          for (const t of terms) if (!hay.includes(t)) return false;
        }
        return true;
      });
      const rank = { common: 0, uncommon: 1, rare: 2, epic: 3 };
      const key = {
        id: it => it.name,
        name_zh: it => it.name_zh || '',
        damage: it => -(it.attack_damage || 0),
        durability: it => -(it.max_damage || 0),
        fuel: it => -((it.fuel && it.fuel.burn_time_seconds) || 0),
        nutrition: it => -((it.food && it.food.nutrition) || 0),
        rarity: it => -(rank[it.rarity] || 0)
      }[s.sort];
      if (s.sort !== 'id' && s.sort !== 'name_zh') {
        list = list.slice().sort((a, b) => key(a) - key(b) || a.name.localeCompare(b.name));
      } else if (s.sort === 'name_zh' && s.lang === 'zh') {
        list = list.slice().sort((a, b) => (a.name_zh || '').localeCompare(b.name_zh || '', 'zh'));
      }
      this._filtered = list;
      s.shown = 0;
      this._q('.count').textContent = `找到 ${list.length} 个物品` + (s.query ? `（关键词：${s.query}）` : '');
      this._q('.grid').innerHTML = '';
      this._renderGrid();
      if (s.selected && !list.some(it => it.id === s.selected.id)) this._closeDetail();
    }

    _badges(it) {
      const b = [];
      if (it.max_damage > 0) b.push(['耐久 ' + it.max_damage, false]);
      if (it.attack_damage != null) b.push(['攻击 ' + num(it.attack_damage, 1), true]);
      if (it.armor != null) b.push(['护甲 ' + num(it.armor, 1), true]);
      if (it.food) b.push(['营养 ' + it.food.nutrition, true]);
      if (it.fuel) b.push(['燃料 ' + num(it.fuel.burn_time_seconds, 1) + 's', false]);
      if (it.max_stack_size === 1) b.push(['单格', false]);
      if (it.icon && it.icon.approximate) b.push(['近似图', false]);
      return b.slice(0, 3).map(([t, hi]) => `<span class="tag${hi ? ' hi' : ''}">${esc(t)}</span>`).join('');
    }

    _renderGrid(append) {
      const s = this._state;
      const list = this._filtered;
      if (!append) s.shown = 0;
      const end = Math.min(list.length, s.shown + s.pageSize);
      if (end <= s.shown) {
        this._q('.load-more').innerHTML = list.length === 0
          ? '<div class="empty"><div class="big">🪨</div>没有匹配的物品，换个关键词试试</div>'
          : '';
        return;
      }
      const zh = s.lang === 'zh';
      let html = '';
      for (let i = s.shown; i < end; i++) {
        const it = list[i];
        const title = zh ? (it.name_zh || it.name_en) : (it.name_en || it.name_zh);
        const sub = zh ? it.name_en : it.name_zh;
        const src = (it.icon && DATA.icons[it.icon.file]) || ICON_PLACEHOLDER;
        const selected = s.selected && s.selected.id === it.id;
        html += `<button class="card${selected ? ' sel' : ''}" data-idx="${i}" type="button" title="${esc(sub || it.id)}">
          <span class="icon-box">${it.icon ? `<img src="${src}" alt="" loading="lazy">` : '<span class="no-icon">∅</span>'}</span>
          <span class="card-info">
            <span class="card-name">${esc(title)}</span>
            <span class="card-id">${esc(it.id)}</span>
            <span class="card-meta">${this._badges(it)}</span>
          </span>
        </button>`;
      }
      this._q('.grid').insertAdjacentHTML('beforeend', html);
      s.shown = end;
      this._q('.load-more').innerHTML = end < list.length
        ? `<button type="button">加载更多（还剩 ${list.length - end} 个）</button>`
        : (list.length ? `<div style="padding:8px">已显示全部 ${list.length} 个物品</div>` : '');
    }

    select(item) {
      if (!item) return;
      this._state.selected = item;
      this.shadowRoot.querySelectorAll('.card.sel').forEach(el => el.classList.remove('sel'));
      const idx = this._filtered.findIndex(it => it.id === item.id);
      const card = this.shadowRoot.querySelector(`.card[data-idx="${idx}"]`);
      if (card) card.classList.add('sel');
      this._renderDetail(item);
      this.dispatchEvent(new CustomEvent('mc-item-select', {
        bubbles: true, composed: true, detail: { item }
      }));
    }

    getSelected() { return this._state.selected; }
    search(q) {
      this._state.query = q || '';
      this._q('.search').value = this._state.query;
      this._apply();
    }

    _closeDetail() {
      this._state.selected = null;
      const d = this._q('.detail');
      d.hidden = true;
      this.shadowRoot.querySelectorAll('.card.sel').forEach(el => el.classList.remove('sel'));
    }

    _rows(pairs) {
      return pairs.filter(p => p[1] !== null && p[1] !== undefined && p[1] !== '')
        .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('');
    }

    _renderDetail(it) {
      const zh = this._state.lang === 'zh';
      const d = this._q('.detail');
      d.hidden = false;
      const src = (it.icon && DATA.icons[it.icon.file]) || ICON_PLACEHOLDER;
      const props = [];
      props.push(['分类', (it.categories || []).map(esc).join(' · ')]);
      props.push(['最大堆叠', it.max_stack_size]);
      props.push(['最大耐久', it.max_damage > 0 ? it.max_damage : '不可损耗']);
      props.push(['稀有度', it.rarity_zh || it.rarity]);
      if (it.enchantability != null) props.push(['附魔能力', it.enchantability]);
      if (it.attack_damage != null) props.push(['攻击伤害', num(it.attack_damage, 1)]);
      if (it.attack_speed != null) props.push(['攻击速度', num(it.attack_speed, 1)]);
      if (it.armor != null) props.push(['护甲值', num(it.armor, 1)]);
      if (it.armor_toughness != null) props.push(['护甲韧性', num(it.armor_toughness, 1)]);
      if (it.equipment_slot_zh) props.push(['装备槽', it.equipment_slot_zh]);
      if (it.food) props.push(['食物营养 / 饱和度', `${it.food.nutrition} / ${num(it.food.saturation, 1)}`]);
      if (it.fuel) props.push(['燃料燃烧', `${num(it.fuel.burn_time_seconds, 1)} 秒（${it.fuel.burn_time_ticks} tick）`]);
      if (it.compostable) props.push(['堆肥概率', `${num(it.compostable.chance * 100, 0)}%（${it.compostable.layers} 层）`]);
      if (it.repairable) props.push(['修复材料', `<span style="font-family:ui-monospace,Consolas,monospace;font-size:11px">${esc(it.repairable)}</span>`]);
      if (it.use_remainder) props.push(['使用后返还', `<span style="font-family:ui-monospace,Consolas,monospace;font-size:11px">${esc(it.use_remainder)}</span>`]);
      if (it.entity_data) props.push(['关联实体', `<span style="font-family:ui-monospace,Consolas,monospace;font-size:11px">${esc(it.entity_data)}</span>`]);
      if (it.tool && it.tool.rules) props.push(['工具挖掘规则', it.tool.rules.length + ' 条']);
      const title = zh ? (it.name_zh || it.name_en) : (it.name_en || it.name_zh);
      const sub = zh ? it.name_en : it.name_zh;
      d.innerHTML = `
        <div class="detail-head">
          <span class="icon-box">${it.icon ? `<img src="${src}" alt="">` : '<span class="no-icon">∅</span>'}</span>
          <div>
            <div class="detail-title">${esc(title)}</div>
            <div class="detail-sub">${esc(sub || '')}</div>
          </div>
          <button class="close-btn" type="button" title="关闭">×</button>
        </div>
        <div class="copy-row">
          <button class="btn" type="button" data-copy="${esc(it.id)}" title="复制物品 ID">⧉ ${esc(it.id)}</button>
          <button class="btn" type="button" data-copy="${esc(it.lang_key)}" title="复制语言键">⧉ lang_key</button>
        </div>
        <div class="sec-title">属性</div>
        <dl class="props">${this._rows(props)}</dl>
        ${(it.tags && it.tags.length) ? `<div class="sec-title">原版标签 (${it.tags.length})</div><div class="tags-wrap">${it.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="note">数据：Minecraft Java ${esc(DATA.meta.version)} 原版默认物品组件${it.icon && it.icon.approximate ? '<br>· 该物品使用动态模型，此处为近似代表贴图' : ''}</div>
      `;
    }

    _copy(text) {
      const done = () => {
        const btn = this.shadowRoot.querySelector(`[data-copy="${CSS.escape(text)}"]`);
        if (btn) { const old = btn.textContent; btn.textContent = '✓ 已复制'; setTimeout(() => { btn.textContent = old; }, 1200); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => this._fallbackCopy(text, done));
      } else this._fallbackCopy(text, done);
    }

    _fallbackCopy(text, done) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      ta.remove();
    }
  }

  if (!customElements.get('mc-item-search')) customElements.define('mc-item-search', McItemSearch);
  window.MC_ITEM_DATA = DATA;
})();
