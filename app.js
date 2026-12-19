(() => {
  'use strict';

  const KEY = 'arekara.v1';
  const ICONS = ['🎧', '🧴', '🔋', '✂️', '🪥', '🛁', '🧹', '🧺', '🚗', '🐾', '🌱', '💊',
    '📚', '🎬', '🧼', '🔑', '⭐', '🍽️', '📱', '💻', '🛒', '🏠', '🎁', '❤️', '📅', '🔧'];

  const SVG = {
    check: '<svg class="svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-7"/></svg>',
    plus: '<svg class="svg" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg>',
    pencil: '<svg class="svg" viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5a2 2 0 012.8 0l.2.2a2 2 0 010 2.8L8 19l-4 1z"/></svg>',
    list: '<svg class="svg" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>',
    gear: '<svg class="svg" viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
    up: '<svg class="svg" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg class="svg" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    trash: '<svg class="svg" viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
  };

  // ---------- 日付（端末のローカル日付で "YYYY-MM-DD" 文字列として扱う） ----------
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const dayNum = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 864e5);
  };
  const addDays = (s, n) => fmt(new Date((dayNum(s) + n) * 864e5));
  const pretty = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    const w = '日月火水木金土'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return `${y}/${m}/${d}（${w}）`;
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const $ = (sel) => document.querySelector(sel);

  // ---------- データ ----------
  function samples() {
    const t = todayStr();
    return [
      { id: uid(), name: 'イヤホンを充電', icon: '🎧', last: addDays(t, -3), target: 7, history: [] },
      { id: uid(), name: 'ヘッドスクラブ', icon: '🧴', last: addDays(t, -5), target: 14, history: [] },
    ];
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.items)) return d;
      }
    } catch (e) { /* 壊れていたら初期化 */ }
    const s = { items: samples() };
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* noop */ }
    return s;
  }

  let state = load();
  let tab = 'list';
  let editMode = false;
  let draft = null; // 編集中の項目

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('保存に失敗しました'); }
  }

  const elapsed = (it) => Math.max(0, dayNum(todayStr()) - dayNum(it.last));

  function info(it) {
    const days = elapsed(it);
    const t = Number(it.target) > 0 ? Number(it.target) : 0;
    let level = 'normal';
    let frac = Math.min(1, days / 30);
    let status = '';
    if (t) {
      frac = Math.min(1, days / t);
      const left = t - days;
      if (left < 0) { level = 'over'; status = `目安を${-left}日過ぎています`; }
      else if (left === 0) { level = 'over'; status = '今日が目安の日です'; }
      else {
        level = days / t >= 0.8 ? 'soon' : 'normal';
        status = `目安まであと${left}日`;
      }
    }
    return { days, level, frac, status };
  }

  function average(it) {
    const nums = [it.last, ...(it.history || [])].map(dayNum).sort((a, b) => b - a);
    if (nums.length < 2) return null;
    return Math.round((nums[0] - nums[nums.length - 1]) / (nums.length - 1));
  }

  // ---------- 描画 ----------
  function render() {
    $('#hdr').textContent = tab === 'list' ? '最後にやってから' : '設定';
    $('#main').innerHTML = tab === 'list' ? listHTML() : settingsHTML();
    $('#tabbar').innerHTML = [['list', 'リスト', SVG.list], ['settings', '設定', SVG.gear]]
      .map(([id, label, ico]) =>
        `<button data-act="tab" data-tab="${id}" class="${tab === id ? 'on' : ''}">${ico}<span>${label}</span></button>`)
      .join('');
  }

  function cardHTML(it, i, n) {
    const { days, level, frac, status } = info(it);
    const right = editMode
      ? `<div class="editctl">
           <div class="row2">
             <button data-act="up" aria-label="上へ" ${i === 0 ? 'disabled' : ''}>${SVG.up}</button>
             <button data-act="down" aria-label="下へ" ${i === n - 1 ? 'disabled' : ''}>${SVG.down}</button>
           </div>
           <div class="row2"><button class="del" data-act="del" aria-label="削除">${SVG.trash}</button></div>
         </div>`
      : `<button class="done" data-act="done" aria-label="今日やった">${SVG.check}</button>`;
    return `<div class="card ${level}" data-id="${esc(it.id)}" data-act="edit">
      <div class="cicon">${esc(it.icon)}</div>
      <div class="cbody">
        <div class="ctitle">${esc(it.name)}<span class="cdays">(${days}日)</span></div>
        <div class="track"><div class="pill" style="--f:${frac.toFixed(3)}"></div></div>
        ${status ? `<div class="cstatus">${esc(status)}</div>` : ''}
      </div>
      ${right}
    </div>`;
  }

  function listHTML() {
    const n = state.items.length;
    const cards = n
      ? state.items.map((it, i) => cardHTML(it, i, n)).join('')
      : '<div class="empty">項目がありません。下の「項目を追加する」から作ってください。</div>';
    return `${cards}
      <h2 class="sec">項目を追加・編集する</h2>
      <button class="row" data-act="add"><span class="ico">${SVG.plus}</span>項目を追加する</button>
      <button class="row" data-act="toggle-edit"><span class="ico">${SVG.pencil}</span>${editMode ? '編集を終える' : '項目を並べ替え・削除する'}</button>`;
  }

  function settingsHTML() {
    return `
      <h2 class="sec" style="margin-top:6px">ホーム画面に追加する</h2>
      <div class="box">
        <ol>
          <li><b>Safari</b> でこのページを開く（他のブラウザは不可）</li>
          <li>下の共有ボタン <b>□↑</b> をタップ</li>
          <li>「<b>ホーム画面に追加</b>」→ 右上の「追加」</li>
        </ol>
        <div style="margin-top:8px;color:var(--sub)">追加したアイコンから開いてください。データは、Safariで開いた場合とホーム画面から開いた場合で別々に保存されます。</div>
      </div>

      <h2 class="sec">通知について</h2>
      <div class="box">このアプリは通知を送りません。各項目の「目安の日数」に近づくとカードが<b style="color:var(--soon)">オレンジ</b>、到達・超過すると<b style="color:var(--over)">赤</b>になります。</div>

      <h2 class="sec">データのバックアップ</h2>
      <div class="box">
        データはこの端末の中だけに保存されます。機種変更や、ホーム画面のアプリを削除する前にバックアップしてください。
        <button class="btn full" data-act="backup">バックアップをコピーする</button>
        <button class="btn full" data-act="restore">バックアップから復元する</button>
      </div>`;
  }

  // ---------- シート ----------
  function sheet(html) {
    $('#sheet-root').innerHTML = `<div class="backdrop" data-act="close"></div><div class="sheet" role="dialog">${html}</div>`;
  }
  function closeSheet() { $('#sheet-root').innerHTML = ''; draft = null; }

  function confirmSheet(title, okLabel, danger, onOk) {
    sheet(`<h3>${esc(title)}</h3>
      <div class="btns">
        <button class="btn" data-act="close">キャンセル</button>
        <button class="btn ${danger ? 'danger' : 'primary'}" data-act="confirm-ok">${esc(okLabel)}</button>
      </div>`);
    confirmSheet.cb = onOk;
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  function openEditor(id) {
    const found = id ? state.items.find((x) => x.id === id) : null;
    draft = found
      ? { ...found, history: [...(found.history || [])], isNew: false }
      : { id: uid(), name: '', icon: '⭐', last: todayStr(), target: 7, history: [], isNew: true };

    const avg = !draft.isNew ? average(draft) : null;
    const hist = draft.history.slice(0, 8).map((d) => `<div>${esc(pretty(d))}</div>`).join('');

    sheet(`<h3>${draft.isNew ? '項目を追加' : '項目を編集'}</h3>
      <label class="lbl">名前</label>
      <input type="text" id="f-name" placeholder="例：イヤホンを充電" value="${esc(draft.name)}" maxlength="40">

      <label class="lbl">アイコン</label>
      <div class="icons">${ICONS.map((i) =>
        `<button type="button" class="ic ${i === draft.icon ? 'sel' : ''}" data-act="pick" data-icon="${i}">${i}</button>`).join('')}</div>

      <label class="lbl">最後にやった日</label>
      <input type="date" id="f-last" value="${esc(draft.last)}" max="${todayStr()}">

      <label class="lbl">目安の日数</label>
      <div class="line">
        <span>目安を設定する</span>
        <label class="switch"><input type="checkbox" id="f-on" ${Number(draft.target) > 0 ? 'checked' : ''}><span></span></label>
      </div>
      <div class="line" style="margin-top:8px">
        <span>何日で赤くする？</span>
        <span><input type="number" id="f-target" inputmode="numeric" min="1" max="999" value="${Number(draft.target) > 0 ? Number(draft.target) : 7}"> 日</span>
      </div>
      <div class="hint">最後にやった日からこの日数が経つと、カードが赤くなります（8割経つとオレンジ）。</div>

      ${draft.isNew ? '' : `
        <label class="lbl">記録${avg !== null ? `（平均 ${avg}日おき）` : ''}</label>
        <div class="hist">${hist || '<div>まだ履歴はありません</div>'}</div>`}

      <div class="btns">
        <button class="btn" data-act="close">キャンセル</button>
        <button class="btn primary" data-act="save">保存</button>
      </div>
      ${draft.isNew ? '' : '<button class="btn danger full" data-act="del-from-sheet">この項目を削除</button>'}`);
    syncTargetField();
  }

  function syncTargetField() {
    const on = $('#f-on');
    const num = $('#f-target');
    if (on && num) num.disabled = !on.checked;
  }

  function saveDraft() {
    const name = $('#f-name').value.trim();
    if (!name) { toast('名前を入れてください'); return; }
    const last = $('#f-last').value || todayStr();
    const on = $('#f-on').checked;
    const t = parseInt($('#f-target').value, 10);
    const item = {
      id: draft.id,
      name,
      icon: draft.icon,
      last: last > todayStr() ? todayStr() : last,
      target: on && t > 0 ? Math.min(t, 999) : null,
      history: draft.history,
    };
    if (draft.isNew) state.items.push(item);
    else state.items = state.items.map((x) => (x.id === item.id ? item : x));
    save();
    closeSheet();
    render();
  }

  function markDone(id) {
    const it = state.items.find((x) => x.id === id);
    if (!it) return;
    if (it.last !== todayStr()) {
      it.history = [it.last, ...(it.history || [])].slice(0, 60);
      it.last = todayStr();
    }
    save();
    closeSheet();
    render();
    toast('今日にしました');
  }

  function removeItem(id) {
    state.items = state.items.filter((x) => x.id !== id);
    save();
    closeSheet();
    render();
  }

  function move(id, delta) {
    const i = state.items.findIndex((x) => x.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= state.items.length) return;
    [state.items[i], state.items[j]] = [state.items[j], state.items[i]];
    save();
    render();
  }

  // ---------- バックアップ ----------
  async function backup() {
    const text = JSON.stringify(state);
    try {
      await navigator.clipboard.writeText(text);
      toast('バックアップをコピーしました');
    } catch (e) {
      sheet(`<h3>バックアップ</h3>
        <div class="hint" style="margin-bottom:8px">下の文字をすべて選択してコピーし、メモなどに保存してください。</div>
        <textarea id="f-bk" readonly>${esc(text)}</textarea>
        <div class="btns"><button class="btn" data-act="close">閉じる</button></div>`);
      const ta = $('#f-bk');
      ta.focus();
      ta.select();
    }
  }

  function restoreSheet() {
    sheet(`<h3>バックアップから復元</h3>
      <div class="hint" style="margin-bottom:8px">コピーしておいたバックアップを貼り付けてください。今のデータは置き換わります。</div>
      <textarea id="f-bk" placeholder="ここに貼り付け"></textarea>
      <div class="btns">
        <button class="btn" data-act="close">キャンセル</button>
        <button class="btn primary" data-act="restore-ok">復元する</button>
      </div>`);
  }

  function restoreNow() {
    try {
      const d = JSON.parse($('#f-bk').value);
      if (!d || !Array.isArray(d.items)) throw new Error('bad');
      const items = d.items
        .filter((x) => x && typeof x.name === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.last || ''))
        .map((x) => ({
          id: x.id || uid(),
          name: x.name,
          icon: x.icon || '⭐',
          last: x.last,
          target: Number(x.target) > 0 ? Number(x.target) : null,
          history: Array.isArray(x.history) ? x.history.filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h)) : [],
        }));
      state = { items };
      save();
      closeSheet();
      render();
      toast('復元しました');
    } catch (e) {
      toast('読み込めませんでした');
    }
  }

  // ---------- イベント ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const card = el.closest('.card');
    const id = card ? card.dataset.id : null;

    switch (act) {
      case 'tab': tab = el.dataset.tab; editMode = false; render(); window.scrollTo(0, 0); break;
      case 'add': openEditor(null); break;
      case 'edit': openEditor(id); break;
      case 'toggle-edit': editMode = !editMode; render(); break;
      case 'done': {
        const it = state.items.find((x) => x.id === id);
        if (it) confirmSheet(`「${it.name}」を今日にしますか？`, '今日にする', false, () => markDone(id));
        break;
      }
      case 'up': move(id, -1); break;
      case 'down': move(id, 1); break;
      case 'del': {
        const it = state.items.find((x) => x.id === id);
        if (it) confirmSheet(`「${it.name}」を削除しますか？`, '削除', true, () => removeItem(id));
        break;
      }
      case 'del-from-sheet': {
        const target = draft;
        if (target) confirmSheet(`「${target.name}」を削除しますか？`, '削除', true, () => removeItem(target.id));
        break;
      }
      case 'pick':
        draft.icon = el.dataset.icon;
        document.querySelectorAll('.ic').forEach((b) => b.classList.toggle('sel', b === el));
        break;
      case 'save': saveDraft(); break;
      case 'close': closeSheet(); break;
      case 'confirm-ok': { const cb = confirmSheet.cb; confirmSheet.cb = null; if (cb) cb(); break; }
      case 'backup': backup(); break;
      case 'restore': restoreSheet(); break;
      case 'restore-ok': restoreNow(); break;
      default: break;
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'f-on') syncTargetField();
  });

  // 日付をまたいで開き直したときに日数を更新
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !$('#sheet-root').innerHTML) render();
  });

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  render();
})();
