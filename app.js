/* LayerGryph Christmas Gift Tracker: the app (screens, sheets, actions). Maths in engine.js (tested), storage in store.js,
 * shell in lib/. Structure A (approved v1): Home · People · ＋ · Shop · Money.
 * Draft B (owner idea 2026-12-01, app-b.js) reuses every sheet and action here and swaps in its own screens + side rail:
 * when window.GTB exists, render() hands the page to GTB.render(view). Same data, same database. */
(function () {
  'use strict';
  const APP_BUILD = '9';
  const E = window.GTEngine, S = window.GTStore, LG = window.LG;
  const $ = s => document.querySelector(s), app = $('#app');
  const esc = LG.esc, uid = LG.uid, toast = LG.toast, openSheet = LG.openSheet, closeSheet = LG.closeSheet;
  const qp = LG.params;
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const t = qp.get('today'); if (t && E.isDate(t)) return t; const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const M = c => E.money(c), M0 = c => E.money0(c);
  const D = s => E.dayName(s);
  const relDay = s => { const n = E.days(today(), s); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? `${-n} days ago` : n < 7 ? `in ${n} days` : D(s); };
  const parseMoney = v => { const s = String(v == null ? '' : v).replace(/[$,\s]/g, ''); return s === '' || isNaN(+s) ? null : Math.round(+s * 100) / 100; };
  const ICON = {
    home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
    shop: '<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    money: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    gift: '<rect x="3.5" y="9" width="17" height="11" rx="2"/><path d="M2.5 9h19M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z"/>',
    truck: '<path d="M2 6h11v10H2zM13 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    ribbon: '<path d="M12 8c-2.5-4-7-4-7-1s4.5 1 7 1zm0 0c2.5-4 7-4 7-1s-4.5 1-7 1z"/><path d="M12 8l-3 12M12 8l3 12"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  };
  const ic = (n, w) => `<svg viewBox="0 0 24 24" width="${w || 22}" height="${w || 22}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
  const LOOKS = {
    merlot: { name: 'Mulled Merlot', sub: 'Merlot, evergreen and gold by the fire', dots: ['#7B1E2E', '#173F2D', '#B08A30'] },
    peppermint: { name: 'Peppermint Fir', sub: 'Candy-cane red and deep fir on mint snow', dots: ['#B80D2A', '#0B4A2A', '#E3F1E8'] },
    snowfall: { name: 'Snowy Evening', sub: 'Sleigh red, slate sky and gingerbread', dots: ['#B0281A', '#1C2235', '#F2D0A4'] },
    midnight: { name: 'Christmas Eve', sub: 'Midnight blue and gold fairy lights', dots: ['#001D3D', '#FFC300', '#EEF5FB'] },
  };

  let state = null, view = { tab: 'home', pid: null }, shopSeg = 'all';

  // ---------- data ----------
  const P = id => state.people.find(p => p.id === id);
  const G = id => state.gifts.find(g => g.id === id);
  const who = g => E.liveFor(state, g).map(id => esc(P(id).name)).join(' &amp; ');
  function upgrade(s) {
    s.settings = { theme: 'auto', ...(s.settings || {}) };
    for (const k of ['people', 'gifts', 'costs', 'spots', 'received', 'history']) s[k] = s[k] || [];
    return s;
  }
  async function commit(next, msg) {
    const before = state; state = next; await S.save(state); render();
    if (msg) toast(msg, async () => { state = before; await S.save(state); render(); toast('Undone'); });
  }
  const setGift = (g, msg) => commit({ ...state, gifts: state.gifts.map(x => x.id === g.id ? g : x) }, msg);
  const rememberSpot = (s, spot) => { const k = E.key(spot); return k && !s.spots.some(x => E.key(x) === k) ? [...s.spots, E.clean(spot)] : s.spots; };

  // ---------- small pieces ----------
  const stage = g => `<span class="st st-${g.stage}${!E.needsWrap(g) ? ' nowrap' : ''}"><i></i>${g.stage === 'ordered' && g.via === 'pickup' ? 'To pick up' : E.STAGE_NAME[g.stage]}</span>`;
  const nextLabel = g => ({ idea: 'Bought', ordered: g.via === 'pickup' ? 'Picked up' : "It's here", here: E.needsWrap(g) ? 'Wrapped' : 'Given', wrapped: 'Given' })[g.stage];
  function giftMeta(g) {
    const bits = [];
    if (E.qtyOf(g) > 1) bits.push(`×${E.qtyOf(g)}`);
    if (g.type === 'card') bits.push('Gift card'); else if (g.type === 'experience') bits.push('Experience');
    const c = E.costC(g); if (E.hasPrice(g)) bits.push(E.isGot(g) ? M(c) : '~' + M(c));
    if (g.stage === 'idea' && g.store) bits.push(esc(g.store));
    if (g.stage === 'ordered') { const n = g.due ? E.days(today(), g.due) : null;
      bits.push(n == null ? 'no date yet' : g.via === 'pickup' ? (n <= 0 ? '<b class="bad">ready to pick up</b>' : 'ready ' + relDay(g.due))
        : n < 0 ? `<b class="bad">${-n} day${n === -1 ? '' : 's'} late</b>` : 'arrives ' + relDay(g.due)); }
    if ((g.stage === 'here' || g.stage === 'wrapped') && g.spot) bits.push('📍 ' + esc(g.spot));
    if (g.asked) bits.push('<b class="asked">asked for</b>');
    return bits.join(' · ');
  }
  function giftRow(g, o) {
    o = o || {};
    const late = g.stage === 'ordered' && g.due && g.due < today() && g.via !== 'pickup';
    return `<div class="gift${late ? ' late' : ''}" data-gift="${g.id}">
      <button class="gmain" data-act="gift" data-id="${g.id}"><span class="gt">${esc(g.name)}</span>
        <span class="gs">${o.who ? `<b>${who(g)}</b> · ` : ''}${giftMeta(g)}</span></button>
      <div class="gside">${stage(g)}${g.stage !== 'given' ? `<button class="go" data-act="next" data-id="${g.id}">${nextLabel(g)}</button>` : ''}</div></div>`;
  }
  function moneyBar(x) {
    if (x.budgetC == null) return `<div class="mline"><span>${M(x.spentC)} spent</span><span class="muted">no budget</span></div>`;
    const pct = x.budgetC > 0 ? Math.min(100, Math.round(x.spentC / x.budgetC * 100)) : (x.spentC > 0 ? 100 : 0);
    const plan = x.budgetC > 0 ? Math.min(100, Math.round(x.plannedC / x.budgetC * 100)) : 0;
    return `<div class="mbar" role="img" aria-label="${M(x.spentC)} spent of ${M(x.budgetC)}"><i class="plan" style="width:${plan}%"></i><i class="${x.leftC < 0 ? 'over' : ''}" style="width:${pct}%"></i></div>
      <div class="mline"><span>${M(x.spentC)} of ${M(x.budgetC)}</span><span class="${x.leftC < 0 ? 'bad' : 'good'}">${x.leftC < 0 ? M(-x.leftC) + ' over' : M(x.leftC) + ' left'}</span></div>
      ${x.overC > 0 ? `<div class="warnline">Ideas add up to ${M(x.plannedC)}: ${M(x.overC)} over budget</div>` : ''}`;
  }
  const initials = n => esc(E.clean(n).split(' ').filter(w => !/^(mr|mrs|ms|dr|aunt|uncle|grandma|grandpa|coach)\.?$/i.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?');

  // ---------- render ----------
  function applyTheme() { LG.applyTheme((state && state.settings.theme) || 'auto', state && state.settings.skin); }
  function render() {
    applyTheme();
    document.querySelectorAll('nav .tab').forEach(b => b.classList.toggle('on', b.dataset.tab === (view.tab === 'person' ? 'people' : view.tab)));
    if (window.GTB) { app.innerHTML = window.GTB.render(view); app.querySelectorAll('button').forEach(LG.pressable); return; }
    const html = view.tab === 'person' && P(view.pid) ? personPage(P(view.pid))
      : view.tab === 'people' ? peoplePage() : view.tab === 'shop' ? shopPage() : view.tab === 'money' ? moneyPage() : homePage();
    app.innerHTML = html;
    app.querySelectorAll('button').forEach(LG.pressable);
  }
  const top = (title, back) => `<div class="bar">${back ? `<button class="iconbtn" data-act="back" aria-label="Back">${ic('back')}</button>` : `<div class="brand"><img class="logo" src="logo-160.png" alt="" width="28" height="28"><div class="bt"><span>GIFT <b>TRACKER</b></span><small>by LayerGryph</small></div></div>`}
    ${title ? "" : `<h1 class="sr">Christmas Gift Tracker</h1>`}<div class="bar-r"><button class="iconbtn" data-act="search" aria-label="Find a gift">${ic('search', 20)}</button><button class="iconbtn" data-act="settings" aria-label="Settings and backup">${ic('gear', 20)}</button></div></div>${title ? `<h1>${title}</h1>` : ''}`;

  // ---- Home ----
  function nextItem(x) {
    const act = { late: 'arrive', pickup: 'arrive', tooLate: 'gift', orderBy: 'online', noIdea: 'addfor', over: 'person', buy: 'shop', wrap: 'wrap', returns: 'none', thanks: 'none' }[x.k];
    const label = { late: "It's here", pickup: 'Picked up', tooLate: 'Open', orderBy: 'See list', noIdea: 'Add idea', over: 'Open', buy: 'Shop', wrap: 'Wrap list' }[x.k];
    const icon = { late: 'truck', pickup: 'pin', tooLate: 'truck', orderBy: 'truck', noIdea: 'gift', over: 'money', buy: 'shop', wrap: 'ribbon' }[x.k] || 'gift';
    return `<div class="nx nx-${x.k}"><span class="nxi">${ic(icon, 20)}</span><span class="nxt">${esc(x.text)}</span>
      ${label ? `<button class="go" data-act="nx" data-k="${x.k}" data-ids="${x.ids.join(',')}">${label}</button>` : ''}</div>`;
  }
  function homePage() {
    const t = E.totals(state, today()), nu = E.nextUp(state, today());
    if (nu.setup) return top() + setupCard(nu.setup);
    const used = t.totalC ? Math.min(100, Math.round(t.spentC / t.totalC * 100)) : 0;
    const hero = `<section class="hero count">
      <div class="k">${t.daysLeft > 0 ? 'Christmas' : 'Merry Christmas'}</div>
      <div class="big num">${t.daysLeft > 0 ? `${t.daysLeft}<small> ${t.daysLeft === 1 ? 'day' : 'days'} to go</small>` : '🎄'}</div>
      <div class="journey" role="img" aria-label="${t.got} of ${t.gifts} gifts bought, ${t.wrapped} wrapped">
        ${['toBuy', 'onWay', 'here', 'wrapped', 'given'].map(k => `<span class="j j-${k}"><b class="num">${k === 'here' ? t.here : t[k]}</b>${{ toBuy: 'to buy', onWay: 'on the way', here: 'here', wrapped: 'wrapped', given: 'given' }[k]}</span>`).join('')}
      </div>
      <div class="line">${t.totalC != null ? `<b>${M(t.spentC)}</b> of ${M(t.totalC)} spent · <b class="${t.leftC < 0 ? 'bad' : ''}">${t.leftC < 0 ? M(-t.leftC) + ' over' : M(t.leftC) + ' left'}</b>` : `<b>${M(t.spentC)}</b> spent`}</div>
      ${t.totalC ? `<div class="prog"><i style="width:${used}%"></i></div>` : ''}
    </section>`;
    const next = `<h2>Next up${nu.more ? `<button data-act="allnext">See all ${nu.all.length}</button>` : ''}</h2>
      <div class="card nxlist">${nu.show.length ? nu.show.map(nextItem).join('') : `<div class="empty done">🎁 ${esc(nu.done)}</div>`}</div>`;
    const people = `<h2>People<button data-act="tab" data-tab="people">All ${state.people.length}</button></h2>
      <div class="pstrip scroller">${t.people.map(x => `<button class="pc" data-act="person" data-id="${x.p.id}">
        <span class="av">${initials(x.p.name)}</span><span class="pn">${esc(x.p.name)}</span>
        <span class="ps ${x.step.k}">${esc(x.step.text)}</span>
        <span class="pl ${x.leftC != null && x.leftC < 0 ? 'bad' : ''}">${x.leftC == null ? M(x.spentC) + ' spent' : x.leftC < 0 ? M(-x.leftC) + ' over' : M(x.leftC) + ' left'}</span></button>`).join('')}
        <button class="pc add" data-act="addpeople"><span class="av">${ic('plus', 18)}</span><span class="pn">Add people</span></button></div>`;
    return top() + hero + next + people + signoff();
  }
  function setupCard(steps) {
    return `<section class="hero welcome"><div class="k">Let's get Christmas sorted</div>
      <p class="line">Three quick steps. Everything stays on this phone.</p>
      <ol class="steps">${steps.map((s, i) => `<li class="${s.done ? 'done' : ''}"><button data-act="setup" data-k="${s.k}"><span class="n">${s.done ? '✓' : i + 1}</span>${esc(s.text)}</button></li>`).join('')}</ol>
      <button class="btn" data-act="demo">Try it with an example family</button></section>` + signoff();
  }
  const signoff = () => `<div class="signoff"><img src="logo-160.png" alt="" width="36" height="36"><div><b>LayerGryph</b><br><span>Gift Tracker · on this phone only</span></div></div>`;

  // ---- People ----
  function peoplePage() {
    const t = E.totals(state, today());
    if (!state.people.length) return top('People') + `<div class="card"><div class="empty">Add the people you buy for. Type several names at once.</div></div><button class="btn primary" data-act="addpeople">Add people</button>`;
    const gr = E.groups(state).filter(g => g.members.length > 1);
    return top('People') + `<p class="sub">${state.people.length} people · ${t.gifts} gifts · ${t.toBuy} still to buy</p>
      <div class="plist">${t.people.map(x => `<button class="pcard" data-act="person" data-id="${x.p.id}">
        <div class="ph"><span class="av">${initials(x.p.name)}</span><span class="pn">${esc(x.p.name)}${x.p.group ? `<small>${esc(x.p.group)}</small>` : ''}</span><span class="ps ${x.step.k}">${esc(x.step.text)}</span></div>
        <div class="dots" aria-label="${x.n} gifts">${x.gifts.map(g => `<i class="d-${g.stage}" title="${esc(g.name)}"></i>`).join('') || '<em>No gift ideas yet</em>'}</div>
        ${moneyBar(x)}</button>`).join('')}</div>
      ${gr.length ? `<h2>Keep it even</h2>${gr.map(evenCard).join('')}` : ''}
      <button class="btn" data-act="addpeople">${ic('plus', 18)} Add people</button>`;
  }
  function evenCard(gr) {
    const max = Math.max(1, ...gr.members.map(m => m.plannedC));
    return `<div class="card even"><div class="eh"><b>${esc(gr.name)}</b><span>${gr.spreadC === 0 && gr.giftSpread === 0 ? 'Even ✓' : `${M(gr.spreadC)} apart · ${gr.giftSpread} gift${gr.giftSpread === 1 ? '' : 's'} apart`}</span></div>
      ${gr.members.map(m => `<div class="er"><span class="en">${esc(m.p.name)}</span><span class="eb"><i class="plan" style="width:${Math.round(m.plannedC / max * 100)}%"></i><i style="width:${Math.round(m.spentC / max * 100)}%"></i></span><span class="ev num">${M(m.spentC)}<small> · ${m.n} gifts</small></span></div>`).join('')}
      <div class="elegend"><span><i class="sw"></i>spent</span><span><i class="sw plan"></i>with ideas</span></div></div>`;
  }
  function personPage(p) {
    const x = E.person(state, p), past = E.pastGifts(state, p.id);
    const sizes = Object.entries(p.sizes || {}).filter(([, v]) => E.clean(v));
    const order = ['ordered', 'idea', 'here', 'wrapped', 'given'];
    const gs = x.gifts.slice().sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage));
    return top(esc(p.name), true) + `<div class="pmeta">${p.group ? `<span class="chip">${esc(p.group)}</span>` : ''}<span class="ps ${x.step.k}">${esc(x.step.text)}</span>
        <button class="link" data-act="editperson" data-id="${p.id}">${ic('edit', 16)} Edit</button></div>
      ${sizes.length || p.likes ? `<section class="card sizes">${sizes.map(([k, v]) => `<div><small>${E.SIZE_NAME[k] || esc(k)}</small><b>${esc(v)}</b></div>`).join('')}${p.likes ? `<p class="likes">♥ ${esc(p.likes)}</p>` : ''}</section>` : `<button class="card sizes add" data-act="editperson" data-id="${p.id}">+ Add sizes and likes, for when you're in the store</button>`}
      <section class="card money">${moneyBar(x)}</section>
      <div class="twobtn"><button class="btn primary" data-act="add" data-pid="${p.id}">${ic('plus', 18)} Gift idea</button><button class="btn" data-act="wish" data-pid="${p.id}">${ic('list', 18)} Type a wish list</button></div>
      <h2>Gifts <span class="cnt">${x.n}</span></h2>
      <div class="card">${gs.length ? gs.map(g => giftRow(g)).join('') : `<div class="empty">No gift ideas for ${esc(p.name)} yet.</div>`}</div>
      ${past.length ? `<h2>Gave before</h2><div class="card"><div class="empty left">${past.map(h => `${esc(h.name)} (${h.year})`).join(' · ')}</div></div>` : ''}`;
  }

  // ---- Shop ----
  function shopPage() {
    const all = E.shops(state), ob = E.orderByOf(state, today()), dOb = E.days(today(), ob);
    const list = all.filter(s => shopSeg === 'all' || (shopSeg === 'online' ? s.online : !s.online));
    const n = all.reduce((a, s) => a + s.lines.length, 0), on = all.filter(s => s.online).reduce((a, s) => a + s.lines.length, 0);
    return top('Shop') + `<p class="sub">${n} ideas to buy${on ? ` · ${on} online, order by <b>${D(ob)}</b>${dOb >= 0 ? ` (${dOb === 0 ? 'today' : dOb + ' days'})` : ''}` : ''}</p>
      <div class="seg" role="tablist">${[['all', 'All shops'], ['store', 'In store'], ['online', 'Online']].map(([k, l]) => `<button role="tab" aria-selected="${shopSeg === k}" class="${shopSeg === k ? 'on' : ''}" data-act="seg" data-k="${k}">${l}</button>`).join('')}</div>
      ${list.length ? list.map(s => `<section class="shopc card"><div class="sh"><b>${s.name ? esc(s.name) : 'No shop yet'}</b>${s.online ? '<span class="tag">online</span>' : ''}<span class="muted num">${s.lines.length} · ~${M(s.estC)}</span></div>
        ${s.lines.map(l => { const w = l.who[0]; const sz = Object.entries(w.p.sizes || {}).filter(([, v]) => v).map(([k, v]) => `${E.SIZE_NAME[k] || k} ${esc(v)}`).join(', ');
          return `<div class="sline"><button class="gmain" data-act="gift" data-id="${l.g.id}"><span class="gt">${esc(l.g.name)}${E.qtyOf(l.g) > 1 ? ` ×${E.qtyOf(l.g)}` : ''}</span>
            <span class="gs"><b>${l.who.map(x => esc(x.p.name)).join(' &amp; ')}</b>${sz ? ' · ' + sz : ''} · ${w.leftC == null ? 'no budget' : w.leftC < 0 ? `<span class="bad">${M(-w.leftC)} over</span>` : M(w.leftC) + ' left'}</span></button>
            <span class="price num">${E.hasPrice(l.g) ? '~' + M(E.costC(l.g)) : ''}</span><button class="go" data-act="next" data-id="${l.g.id}">Bought</button></div>`; }).join('')}</section>`).join('')
      : `<div class="card"><div class="empty">${n ? 'Nothing here.' : 'Every idea is bought. 🎉'}</div></div>`}`;
  }

  // ---- Money ----
  function moneyPage() {
    const t = E.totals(state, today());
    return top('Money') + `<section class="hero money"><div class="k">This Christmas</div>
      <div class="big num ${t.leftC < 0 ? 'neg' : ''}">${t.totalC == null ? M(t.spentC) : t.leftC < 0 ? '−' + M(-t.leftC) : M(t.leftC)}<small>${t.totalC == null ? ' spent' : t.leftC < 0 ? ' over' : ' left'}</small></div>
      <div class="line">${t.totalC == null ? '<button class="link" data-act="settings">Set a total budget</button>' : `${M(t.spentC)} spent of <b>${M(t.totalC)}</b> · ${Math.round(t.used * 100)}% used`}</div>
      ${t.totalC ? `<div class="prog"><i style="width:${Math.min(100, Math.round(t.used * 100))}%"></i></div><div class="note ${t.assignedC > t.totalC ? 'bad' : ''}">${esc(t.assignedText)}</div>` : ''}</section>
      <h2>Gifts by person <span class="cnt">${M(t.giftSpentC)}</span></h2>
      <div class="card">${t.people.map(x => `<button class="row tap" data-act="person" data-id="${x.p.id}"><span class="main"><span class="t">${esc(x.p.name)}</span><span class="s">${M(x.spentC)} spent${x.overC ? ` · <span class="bad">ideas ${M(x.overC)} over</span>` : ''}</span></span>
        <span class="amt num ${x.leftC != null && x.leftC < 0 ? 'bad' : ''}">${x.leftC == null ? '—' : x.leftC < 0 ? '−' + M(-x.leftC) : M(x.leftC)}</span></button>`).join('') || '<div class="empty">No people yet.</div>'}</div>
      <h2>Other Christmas costs <span class="cnt">${M(t.otherSpentC)}</span></h2>
      <div class="card">${t.costs.map(c => `<button class="row tap" data-act="cost" data-id="${c.c.id}"><span class="main"><span class="t">${esc(c.c.name)}</span><span class="s">${M(c.budgetC)} budget</span></span>
        <span class="amt num ${c.overUnderC != null && c.overUnderC < 0 ? 'bad' : ''}">${c.hasSpent ? M(c.spentC) : '—'}</span></button>`).join('')}
        <button class="row tap addrow" data-act="cost" data-id="">${ic('plus', 18)} Add a cost (dinner, travel, wrapping)</button></div>`;
  }

  // ---------- sheets ----------
  function peopleChips(sel) {
    return `<div class="chips" id="forwho">${state.people.map(p => `<button class="chip ${sel.includes(p.id) ? 'on' : ''}" data-p="${p.id}" aria-pressed="${sel.includes(p.id)}">${esc(p.name)}</button>`).join('')}</div>`;
  }
  function alreadyBox(pids, name, except) {
    const rows = pids.flatMap(pid => E.alreadyGot(state, pid, name, except).map(x => ({ ...x, pid })));
    if (!rows.length) return pids.length ? `<div class="already empty">No gifts for ${pids.map(id => esc(P(id).name)).join(' or ')} yet.</div>` : '';
    const hit = rows.filter(r => r.alike);
    return `<div class="already ${hit.length ? 'warn' : ''}">${hit.length ? `<b>⚠ Already got something like this?</b>` : '<b>Already on the list</b>'}
      ${rows.slice(0, 6).map(r => `<div class="${r.alike ? 'hit' : ''}">${esc(P(r.pid).name)}: ${esc(r.g.name)} <span class="muted">(${E.STAGE_NAME[r.g.stage]})</span></div>`).join('')}</div>`;
  }
  function giftSheet(g, pid) {
    const isNew = !g;
    g = g || { id: uid(), people: pid ? [pid] : [], name: '', qty: 1, type: 'thing', est: null, store: '', stage: 'idea', asked: false, occasion: 'christmas' };
    let sel = E.peopleOf(g).slice(), qty = E.qtyOf(g), type = E.typeOf(g), asked = !!g.asked;
    const shopsKnown = [...new Set(state.gifts.map(x => E.clean(x.store)).filter(Boolean))].slice(0, 8);
    const sh = openSheet(`<h3>${isNew ? 'New gift idea' : 'Gift'}</h3>
      <div class="field"><label for="gname">Gift</label><input id="gname" autocomplete="off" value="${esc(g.name)}" placeholder="e.g. Lego Friends set"></div>
      <div class="field"><label>For</label>${peopleChips(sel)}<p class="note">Pick two or more for a joint gift: its cost is split evenly.</p></div>
      <div id="already"></div>
      <div class="twocol"><div class="field"><label for="gest">Price each</label><input id="gest" inputmode="decimal" value="${g.est == null ? '' : g.est}" placeholder="$"></div>
        <div class="field"><label>How many</label><div class="stepper"><button data-q="-1" aria-label="One less">−</button><b id="qty" class="num">${qty}</b><button data-q="1" aria-label="One more">+</button></div></div></div>
      <div class="field"><label for="gstore">Where to buy</label><input id="gstore" list="shops" autocomplete="off" value="${esc(g.store || '')}" placeholder="Target, Amazon…"><datalist id="shops">${shopsKnown.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div>
      <div class="field"><label>Type</label><div class="seg" id="gtype">${E.TYPES.map(k => `<button class="${type === k ? 'on' : ''}" data-t="${k}">${E.TYPE_NAME[k]}</button>`).join('')}</div>
        <p class="note" id="typenote"></p></div>
      <label class="check"><input type="checkbox" id="gasked" ${asked ? 'checked' : ''}> They asked for this</label>
      <p class="total" id="gtotal"></p>
      ${!isNew ? `<div class="field"><label>Stage</label><div class="chips">${E.STAGES.filter(s => s !== 'wrapped' || E.needsWrap(g)).map(s => `<button class="chip ${g.stage === s ? 'on' : ''}" data-stage="${s}">${E.STAGE_NAME[s]}</button>`).join('')}</div></div>
        <button class="btn danger" data-del="1">Delete gift</button>` : ''}
      <div class="sticky"><button class="btn primary" id="gsave">${isNew ? 'Add idea' : 'Save'}</button></div>`, sheet => {
      const name = sheet.querySelector('#gname'), est = sheet.querySelector('#gest');
      const upd = () => {
        sheet.querySelector('#already').innerHTML = alreadyBox(sel, name.value, g.id);
        const e = parseMoney(est.value);
        sheet.querySelector('#gtotal').innerHTML = e == null ? '' : `${qty > 1 ? `${qty} × ${M(Math.round(e * 100))} = ` : ''}<b>${M(Math.round(e * 100) * qty)}</b>${sel.length > 1 ? ` · ${M(Math.floor(Math.round(e * 100) * qty / sel.length))} each from ${sel.length} budgets` : ''}`;
        sheet.querySelector('#typenote').textContent = type === 'thing' ? '' : 'No delivery or wrapping steps for this one.';
      };
      name.addEventListener('input', upd); est.addEventListener('input', upd);
      sheet.querySelector('#forwho').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const id = b.dataset.p; sel = sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]; b.classList.toggle('on'); b.setAttribute('aria-pressed', sel.includes(id)); upd(); });
      sheet.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { qty = Math.max(1, Math.min(E.MAX_QTY, qty + +b.dataset.q)); sheet.querySelector('#qty').textContent = qty; upd(); });
      sheet.querySelector('#gtype').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; type = b.dataset.t; sheet.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b)); upd(); });
      sheet.querySelectorAll('[data-stage]').forEach(b => b.onclick = async () => { const s = b.dataset.stage; if (s === g.stage) return; closeSheet(); if (s !== 'idea' && g.stage === 'idea') return buySheet(G(g.id)); await setGift(E.moveTo(G(g.id), s), `${g.name}: ${E.STAGE_NAME[s]}`); });
      const del = sheet.querySelector('[data-del]'); if (del) del.onclick = async () => { closeSheet(); await commit({ ...state, gifts: state.gifts.filter(x => x.id !== g.id) }, `Deleted ${g.name}`); };
      sheet.querySelector('#gsave').onclick = async () => {
        const out = { ...g, name: E.clean(name.value), people: sel, qty, type, est: parseMoney(est.value), store: E.clean(sheet.querySelector('#gstore').value), asked: sheet.querySelector('#gasked').checked };
        delete out.person; if (type !== 'thing') delete out.wrap;
        const errs = E.validGift(out);
        if (errs.includes('name')) { name.focus(); return toast('Give the gift a name'); }
        if (errs.includes('people')) return toast('Pick who it\'s for');
        if (errs.length) return toast('Check the price');
        closeSheet();
        await commit({ ...state, gifts: isNew ? [...state.gifts, out] : state.gifts.map(x => x.id === g.id ? out : x) }, isNew ? `Added ${out.name}` : 'Saved');
      };
      upd(); if (isNew) setTimeout(() => name.focus(), 60);
    });
  }
  function buySheet(g) {
    const q = E.qtyOf(g);
    let via = 'store', n = q, due = null, spot = '';
    const estTotal = g.est == null ? null : Math.round(g.est * 100) * q;
    openSheet(`<div class="sheethead"><h3>Bought: ${esc(g.name)}</h3><p class="sub">For ${who(g)}</p></div>
      <div id="preview" class="preview"></div>
      ${q > 1 ? `<div class="field"><label>How many did you get?</label><div class="stepper"><button data-n="-1" aria-label="One less">−</button><b id="n" class="num">${q}</b><button data-n="1" aria-label="One more">+</button></div><p class="note" id="nnote"></p></div>` : ''}
      <div class="twocol"><div class="field"><label for="paid">Paid</label><input id="paid" inputmode="decimal" value="${estTotal == null ? '' : (estTotal / 100).toFixed(2)}"></div>
        <div class="field"><label for="extra">Shipping / tax</label><input id="extra" inputmode="decimal" placeholder="optional"></div></div>
      ${E.typeOf(g) === 'thing' || E.needsWrap(g) ? `<div class="field"><label>How</label><div class="seg" id="via">${[['store', 'In store'], ['ship', 'Delivery'], ['pickup', 'Pickup']].map(([k, l]) => `<button class="${k === via ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div></div>` : ''}
      <div id="when" class="field hide"><label>Expected</label><div class="chips">${[2, 5, 7].map(d => `<button class="chip" data-d="${d}">${D(E.addDays(today(), d))}</button>`).join('')}<input type="date" id="due" class="chip date" aria-label="Pick a date"></div></div>
      <div id="where" class="field"><label>Hide it where?</label><div class="chips">${E.spots(state).slice(0, 6).map(s => `<button class="chip" data-s="${esc(s.name)}">${esc(s.name)}</button>`).join('')}</div>
        <input id="spot" placeholder="Or type a spot (optional)" autocomplete="off"></div>
      <div class="sticky"><button class="btn primary" id="buy">Bought</button></div>`, sheet => {
      const paid = sheet.querySelector('#paid'), extra = sheet.querySelector('#extra');
      const upd = () => {
        const p = parseMoney(paid.value), x = parseMoney(extra.value);
        const tmp = n < q ? { ...g, qty: n, est: g.est } : g;
        const pv = E.buyPreview(state, tmp, p, x);
        sheet.querySelector('#preview').innerHTML = pv.people.map(r => `<div class="pv ${r.leftAfterC != null && r.leftAfterC < 0 ? 'over' : ''}">${esc(r.text)}${r.goesOver ? ' ⚠' : ''}</div>`).join('');
        sheet.querySelector('#buy').textContent = `Bought${n < q ? ` ${n} of ${q}` : ''} · ${M(pv.costC)}`;
        const nn = sheet.querySelector('#nnote'); if (nn) nn.textContent = n < q ? `${q - n} stay on the list to buy` : '';
        sheet.querySelector('#when').classList.toggle('hide', via === 'store');
        sheet.querySelector('#where').classList.toggle('hide', via !== 'store');
      };
      paid.addEventListener('input', upd); extra.addEventListener('input', upd);
      sheet.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
        n = Math.max(1, Math.min(q, n + +b.dataset.n)); sheet.querySelector('#n').textContent = n;
        if (g.est != null) paid.value = (Math.round(g.est * 100) * n / 100).toFixed(2); upd(); });
      const vs = sheet.querySelector('#via'); if (vs) vs.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; via = b.dataset.v; vs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); upd(); });
      sheet.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { due = E.addDays(today(), +b.dataset.d); sheet.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('on', x === b)); sheet.querySelector('#due').value = due; });
      sheet.querySelector('#due').onchange = e => { due = e.target.value || null; sheet.querySelectorAll('[data-d]').forEach(x => x.classList.remove('on')); };
      sheet.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { spot = b.dataset.s; sheet.querySelector('#spot').value = spot; sheet.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); });
      sheet.querySelector('#buy').onclick = async () => {
        const p = parseMoney(paid.value), x = parseMoney(extra.value), sp = E.clean(sheet.querySelector('#spot').value) || spot;
        let gifts = state.gifts, cur = g;
        if (n < q) { const [a, rest] = E.splitBuy(g, n, uid()); cur = a; gifts = gifts.flatMap(y => y.id === g.id ? [a, rest] : [y]); }
        const moved = via === 'store' ? E.moveTo(cur, 'here', { paid: p, extra: x, spot: sp, via: null }) : E.moveTo(cur, 'ordered', { paid: p, extra: x, via, due });
        closeSheet();
        await commit({ ...state, gifts: gifts.map(y => y.id === cur.id ? moved : y), spots: via === 'store' ? rememberSpot(state, sp) : state.spots },
          via === 'store' ? `✓ Bought ${g.name}` : `✓ Ordered ${g.name}`);
      };
      upd();
    });
  }
  function arriveSheet(g) {
    openSheet(`<h3>${g.via === 'pickup' ? 'Picked up' : "It's here"}: ${esc(g.name)}</h3><p class="sub">For ${who(g)}. Where will you hide it?</p>
      <div class="chips">${E.spots(state).slice(0, 8).map(s => `<button class="chip" data-s="${esc(s.name)}">${esc(s.name)}</button>`).join('')}</div>
      <div class="field"><input id="spot" placeholder="Or type a new spot" autocomplete="off"></div>
      <div class="sticky"><button class="btn primary" id="ok">Done</button></div>`, sheet => {
      sheet.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { sheet.querySelector('#spot').value = b.dataset.s; sheet.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); });
      sheet.querySelector('#ok').onclick = async () => { const sp = E.clean(sheet.querySelector('#spot').value); closeSheet();
        await commit({ ...state, gifts: state.gifts.map(y => y.id === g.id ? E.moveTo(g, 'here', { spot: sp }) : y), spots: rememberSpot(state, sp) }, `✓ ${g.name} is here`); };
    });
  }
  function wrapSheet() {
    const groups = E.wrapNight(state);
    openSheet(`<h3>Wrapping night</h3><p class="sub">Grouped by hiding spot, so you get everything out of one place at a time.</p>
      ${groups.length ? groups.map(gr => `<h2>📍 ${gr.name ? esc(gr.name) : 'Not hidden yet'} <span class="cnt">${gr.gifts.length}</span></h2><div class="card">${gr.gifts.map(g => `<div class="gift"><div class="gmain"><span class="gt">${esc(g.name)}${E.qtyOf(g) > 1 ? ` ×${E.qtyOf(g)}` : ''}</span><span class="gs"><b>${who(g)}</b></span></div><button class="go" data-w="${g.id}">Wrapped</button></div>`).join('')}</div>`).join('')
      : '<div class="card"><div class="empty">Nothing waiting to be wrapped.</div></div>'}`, sheet => {
      sheet.querySelectorAll('[data-w]').forEach(b => b.onclick = async () => { const g = G(b.dataset.w); state = { ...state, gifts: state.gifts.map(y => y.id === g.id ? E.moveTo(g, 'wrapped') : y) }; await S.save(state); render();
        b.textContent = '✓ Wrapped'; b.disabled = true; b.closest('.gift').classList.add('doneit'); });
    });
  }
  function wishSheet(pid) {
    const p = P(pid);
    openSheet(`<h3>${esc(p.name)}'s wish list</h3><p class="sub">Type or paste it, one wish per line. Each becomes a gift idea marked "asked for".</p>
      <textarea id="wl" rows="6" placeholder="Roller skates&#10;Art kit&#10;Horse book"></textarea><div id="wp"></div>
      <div class="sticky"><button class="btn primary" id="ok">Add ideas</button></div>`, sheet => {
      const ta = sheet.querySelector('#wl'), btn = sheet.querySelector('#ok');
      const upd = () => { const r = E.parseWishList(ta.value, state, pid);
        sheet.querySelector('#wp').innerHTML = r.items.length ? `<div class="already ${r.items.some(i => i.already) ? 'warn' : ''}">${r.items.map(i => `<div class="${i.already ? 'hit' : ''}">${esc(i.name)}${i.already ? ' <span class="muted">(looks like one already on the list)</span>' : ''}</div>`).join('')}${r.skipped ? `<div class="muted">${r.skipped} repeated line${r.skipped > 1 ? 's' : ''} left out</div>` : ''}</div>` : '';
        btn.textContent = r.items.length ? `Add ${r.items.length} idea${r.items.length > 1 ? 's' : ''}` : 'Add ideas'; btn.disabled = !r.items.length; return r; };
      ta.addEventListener('input', upd); upd(); setTimeout(() => ta.focus(), 60);
      btn.onclick = async () => { const r = upd(); closeSheet();
        await commit({ ...state, gifts: [...state.gifts, ...r.items.map(i => ({ id: uid(), people: [pid], name: i.name, qty: 1, type: 'thing', est: null, store: '', stage: 'idea', asked: true, occasion: 'christmas' }))] }, `Added ${r.items.length} from ${p.name}'s list`); };
    });
  }
  function searchSheet() {
    openSheet(`<div class="sheethead"><h3>Where is it?</h3><input id="q" class="search" type="search" placeholder="Gift, person, shop or hiding spot" autocomplete="off"></div><div id="res"></div>`, sheet => {
      const q = sheet.querySelector('#q'), res = sheet.querySelector('#res');
      const upd = () => { const r = E.search(state, q.value);
        res.innerHTML = !E.clean(q.value) ? `<p class="note">Try "lego", "Emma" or "closet".</p>`
          : (r.people.length ? `<div class="chips">${r.people.map(p => `<button class="chip" data-p="${p.id}">${esc(p.name)} ›</button>`).join('')}</div>` : '')
          + (r.gifts.length ? `<div class="card">${r.gifts.map(x => `<div class="gift"><div class="gmain"><span class="gt">${esc(x.g.name)}</span><span class="gs"><b>${x.who.map(esc).join(' &amp; ')}</b> · ${E.STAGE_NAME[x.g.stage]}</span></div>${x.where ? `<span class="where">📍 ${esc(x.where)}</span>` : ''}</div>`).join('')}</div>` : (r.people.length ? '' : '<div class="empty">Nothing found.</div>')); };
      q.addEventListener('input', upd); upd(); setTimeout(() => q.focus(), 60);
      res.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { closeSheet(); go({ tab: 'person', pid: b.dataset.p }); } });
    });
  }
  function personSheet(p) {
    const isNew = !p; p = p || { id: uid(), name: '', budget: null, group: '', sizes: {}, likes: '' };
    const groups = [...new Set(state.people.map(x => E.clean(x.group)).filter(Boolean))];
    openSheet(`<h3>${isNew ? 'Add a person' : esc(p.name)}</h3>
      <div class="twocol"><div class="field"><label for="pn">Name</label><input id="pn" value="${esc(p.name)}"></div><div class="field"><label for="pb">Budget</label><input id="pb" inputmode="decimal" value="${p.budget == null ? '' : p.budget}" placeholder="$ (optional)"></div></div>
      <div class="field"><label for="pg">Keep even with others? (optional)</label><input id="pg" value="${esc(p.group || '')}" placeholder="e.g. Kids" autocomplete="off">
        ${groups.length ? `<div class="chips">${groups.map(g => `<button class="chip ${E.key(g) === E.key(p.group) ? 'on' : ''}" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>` : ''}
        <p class="note">Give two or more people the same group, like "Kids", and the People page shows their spending and gift count side by side, so nobody gets less.</p></div>
      <div class="field"><label>Sizes</label><div class="twocol">${E.SIZES.map(k => `<input data-size="${k}" placeholder="${E.SIZE_NAME[k]}" aria-label="${E.SIZE_NAME[k]} size" value="${esc((p.sizes || {})[k] || '')}">`).join('')}</div></div>
      <div class="field"><label for="pl">Likes / notes</label><input id="pl" value="${esc(p.likes || '')}" placeholder="Horses, art, no candy"></div>
      ${!isNew ? '<button class="btn danger" data-del="1">Remove this person</button>' : ''}
      <div class="sticky"><button class="btn primary" id="ok">Save</button></div>`, sheet => {
      sheet.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); sheet.querySelector('#pg').value = on ? b.dataset.g : ''; sheet.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', on && x === b)); });
      sheet.querySelector('#ok').onclick = async () => {
        const name = E.clean(sheet.querySelector('#pn').value); if (!name) return toast('Add a name');
        const sizes = {}; sheet.querySelectorAll('[data-size]').forEach(i => { if (E.clean(i.value)) sizes[i.dataset.size] = E.clean(i.value); });
        const out = { ...p, name, budget: parseMoney(sheet.querySelector('#pb').value), group: E.clean(sheet.querySelector('#pg').value), sizes, likes: E.clean(sheet.querySelector('#pl').value) };
        closeSheet(); await commit({ ...state, people: isNew ? [...state.people, out] : state.people.map(x => x.id === p.id ? out : x) }, 'Saved');
      };
      const del = sheet.querySelector('[data-del]'); if (del) del.onclick = async () => {
        const x = E.person(state, p);
        if (x.got && !confirm(`${p.name} has ${x.got} bought gift${x.got > 1 ? 's' : ''} (${M(x.spentC)}). Remove them? Their spending leaves the totals. Joint gifts stay with the others.`)) return;
        closeSheet(); view = { tab: 'people' }; await commit({ ...state, people: state.people.filter(y => y.id !== p.id) }, `Removed ${p.name}`);
      };
    });
  }
  function addPeopleSheet() {
    let mode = 'each'; const each = {};   // typed amounts survive edits to the names
    openSheet(`<h3>Add people</h3><p class="sub">Type several names at once, one per line.</p>
      <textarea id="names" rows="5" placeholder="Emma&#10;Jack&#10;Grandma Rose"></textarea>
      <div class="field"><label>Budgets</label><div class="seg" id="bm"><button class="on" data-m="each">Each their own</button><button data-m="same">Same each</button><button data-m="split">Split a total</button><button data-m="later">Later</button></div></div>
      <div id="perlist" class="perlist field"></div>
      <div class="field hide" id="amtf"><input id="amt" inputmode="decimal" placeholder="$ each" aria-label="Budget"></div><p class="note" id="bnote"></p>
      <div class="sticky"><button class="btn primary" id="ok">Add</button></div>`, sheet => {
      const names = () => [...new Set(sheet.querySelector('#names').value.split(/\r?\n/).map(E.clean).filter(Boolean))];
      const drawPer = () => {
        const ns = names();
        sheet.querySelector('#perlist').innerHTML = mode !== 'each' ? '' : ns.length
          ? ns.map((n, i) => `<div class="perrow"><label for="pb${i}">${esc(n)}</label><input id="pb${i}" data-name="${esc(n)}" inputmode="decimal" placeholder="$ (optional)" value="${each[n] == null ? '' : esc(each[n])}"></div>`).join('')
          : '<p class="note">Type the names above, then give each person their own budget (e.g. less for the kids, more for the big ones).</p>';
      };
      const upd = () => { const ns = names(), n = ns.length, a = parseMoney(sheet.querySelector('#amt').value);
        sheet.querySelector('#amtf').classList.toggle('hide', mode === 'later' || mode === 'each'); sheet.querySelector('#amt').placeholder = mode === 'split' ? '$ total to split' : '$ each';
        let note = '';
        if (n && a != null && mode === 'split') note = E.splitEvenly(a, n).map(v => '$' + v).join(', ');
        if (mode === 'each' && n) { const tot = ns.reduce((t, x) => t + (parseMoney(each[x] || '') || 0), 0); note = tot ? `Together: ${M(Math.round(tot * 100))}` : ''; }
        sheet.querySelector('#bnote').textContent = note;
        sheet.querySelector('#ok').textContent = n ? `Add ${n} ${n === 1 ? 'person' : 'people'}` : 'Add'; };
      sheet.querySelector('#bm').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; sheet.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); drawPer(); upd(); });
      sheet.querySelector('#names').addEventListener('input', () => { drawPer(); upd(); });
      sheet.querySelector('#perlist').addEventListener('input', e => { const i = e.target.closest('[data-name]'); if (i) { each[i.dataset.name] = i.value; upd(); } });
      sheet.querySelector('#amt').addEventListener('input', upd);
      setTimeout(() => sheet.querySelector('#names').focus(), 60);
      sheet.querySelector('#ok').onclick = async () => { const ns = names(); if (!ns.length) return toast('Type at least one name');
        const a = parseMoney(sheet.querySelector('#amt').value), split = mode === 'split' && a != null ? E.splitEvenly(a, ns.length) : null;
        const budgetOf = (name, i) => mode === 'each' ? parseMoney(each[name] || '') : mode === 'later' || a == null ? null : split ? split[i] : a;
        const add = ns.map((name, i) => ({ id: uid(), name, budget: budgetOf(name, i), group: '', sizes: {}, likes: '' }));
        closeSheet(); await commit({ ...state, people: [...state.people, ...add] }, `Added ${ns.length} ${ns.length === 1 ? 'person' : 'people'}`); };
      drawPer(); upd();
    });
  }
  function costSheet(c) {
    const isNew = !c; c = c || { id: uid(), name: '', budget: null, spent: null };
    openSheet(`<h3>${isNew ? 'Other cost' : esc(c.name)}</h3><div class="field"><label for="cn">What</label><input id="cn" value="${esc(c.name)}" placeholder="Christmas dinner"></div>
      <div class="twocol"><div class="field"><label for="cb">Budget</label><input id="cb" inputmode="decimal" value="${c.budget == null ? '' : c.budget}"></div><div class="field"><label for="cs">Spent</label><input id="cs" inputmode="decimal" value="${c.spent == null ? '' : c.spent}"></div></div>
      ${!isNew ? '<button class="btn danger" data-del="1">Delete</button>' : ''}<div class="sticky"><button class="btn primary" id="ok">Save</button></div>`, sheet => {
      sheet.querySelector('#ok').onclick = async () => { const name = E.clean(sheet.querySelector('#cn').value); if (!name) return toast('Name the cost');
        const out = { ...c, name, budget: parseMoney(sheet.querySelector('#cb').value), spent: parseMoney(sheet.querySelector('#cs').value) };
        closeSheet(); await commit({ ...state, costs: isNew ? [...state.costs, out] : state.costs.map(x => x.id === c.id ? out : x) }, 'Saved'); };
      const del = sheet.querySelector('[data-del]'); if (del) del.onclick = async () => { closeSheet(); await commit({ ...state, costs: state.costs.filter(x => x.id !== c.id) }, 'Deleted'); };
    });
  }
  function allNextSheet() {
    const nu = E.nextUp(state, today());
    openSheet(`<h3>Everything to do</h3><div class="card nxlist">${nu.all.map(nextItem).join('')}</div>`, sheet => sheet.addEventListener('click', e => { const b = e.target.closest('[data-act="nx"]'); if (b) { closeSheet(); nxAction(b); } }));
  }
  function settingsSheet() {
    const st = state.settings, skins = LG.themes(), cur = document.documentElement.dataset.skin;
    openSheet(`<h3>Settings</h3>
      <div class="twocol"><div class="field"><label for="tot">Total budget</label><input id="tot" inputmode="decimal" value="${st.total == null ? '' : st.total}" placeholder="$"></div>
        <div class="field"><label for="xd">Christmas</label><input id="xd" type="date" value="${E.xmasOf(state, today())}"></div></div>
      <div class="field"><label for="ob">Order online gifts by</label><input id="ob" type="date" value="${E.orderByOf(state, today())}"><p class="note">Home reminds you a week before. Check your shops' own last-order dates.</p></div>
      <div class="field"><label>Look</label><div class="looks">${skins.map(k => `<button class="look ${k === cur ? 'on' : ''}" data-look="${k}"><span class="sw3">${(LOOKS[k] || { dots: [] }).dots.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${(LOOKS[k] || { name: k }).name}</b><small>${(LOOKS[k] || { sub: '' }).sub}</small></button>`).join('')}</div></div>
      <div class="field"><label>Light or dark</label><div class="seg">${[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button class="${(st.theme || 'auto') === k ? 'on' : ''}" data-th="${k}">${l}</button>`).join('')}</div>
        <p class="note" id="thnote">${themeNote()}</p></div>
      <div class="field"><label>Layout</label><div class="seg">${[['b', 'People-first'], ['a', 'Classic']].map(([k, l]) => `<button class="${(window.GT_UI || 'b') === k ? 'on' : ''}" data-ui="${k}">${l}</button>`).join('')}</div>
        <p class="note">Same gifts and money either way. Switch any time.</p></div>
      <h2>Your data</h2><p class="note">Everything stays on this phone. Save a backup now and then.</p>
      <div class="twobtn"><button class="btn" data-x="backup">Save backup</button><button class="btn" data-x="restore">Restore</button></div>
      <button class="btn" data-x="csv">Export for Excel / Sheets</button><button class="btn" data-x="share">Share the list as text</button>
      ${st.demo ? '<button class="btn danger" data-x="clear">Clear the example family</button>' : '<button class="btn" data-x="demo">Try the example family</button>'}
      ${!st.demo && (state.people.length || state.gifts.length || state.costs.length) ? '<button class="btn danger" data-x="erase">Erase everything and start over</button>' : ''}
      <input type="file" id="file" accept="application/json,.json" class="hide">
      <div class="sticky"><button class="btn primary" id="ok">Done</button></div>`, sheet => {
      sheet.querySelector('#ok').onclick = async () => {
        const xd = sheet.querySelector('#xd').value, ob = sheet.querySelector('#ob').value;
        state = { ...state, settings: { ...state.settings, total: parseMoney(sheet.querySelector('#tot').value), xmas: E.isDate(xd) ? xd : null, orderBy: E.isDate(ob) && ob !== E.orderByOf({ settings: { ...state.settings, orderBy: null } }, today()) ? ob : state.settings.orderBy && E.isDate(ob) ? ob : null } };
        await S.save(state); closeSheet(); render(); };
      sheet.addEventListener('click', async e => {
        const lk = e.target.closest('button[data-look]'); if (lk) { state.settings.skin = lk.dataset.look; await S.save(state); applyTheme(); sheet.querySelectorAll('[data-look]').forEach(x => x.classList.toggle('on', x === lk)); return render(); }
        const th = e.target.closest('button[data-th]'); if (th) { state.settings.theme = th.dataset.th; await S.save(state); applyTheme(); sheet.querySelectorAll('[data-th]').forEach(x => x.classList.toggle('on', x === th)); sheet.querySelector('#thnote').textContent = themeNote(); return render(); }
        const ui = e.target.closest('button[data-ui]'); /* button only: <html data-ui="b"> matched too, so in People-first every Settings button reloaded the page */ if (ui) { try { localStorage.setItem('gt-ui', ui.dataset.ui); } catch (err) {} const u = new URL(location.href); u.searchParams.delete('ui'); u.searchParams.delete('sheet'); location.replace(u.pathname + u.search); return; }
        const b = e.target.closest('button[data-x]'); if (!b) return;
        const x = b.dataset.x;
        if (x === 'backup') return S.download(S.backupBlob(state), `gift-tracker-backup-${today()}.json`);
        if (x === 'csv') return S.download(new Blob([S.giftsCsv(state, E)], { type: 'text/csv' }), `christmas-gifts-${today()}.csv`);
        if (x === 'restore') return sheet.querySelector('#file').click();
        if (x === 'share') { const txt = E.shareText(state, today()); try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast('Copied the list'); } } catch (err) {} return; }
        if (x === 'demo') { closeSheet(); return loadDemo(); }
        if (x === 'erase') { closeSheet(); return eraseSheet(); }
        if (x === 'clear') { closeSheet(); return commit(upgrade({ ...S.blank(), settings: { theme: state.settings.theme, skin: state.settings.skin } }), 'Example family cleared'); }
      });
      sheet.querySelector('#file').onchange = async e => { const f = e.target.files[0]; if (!f) return;
        try { const s = S.parseBackup(await f.text()); closeSheet(); await commit(upgrade(s), 'Backup restored'); } catch (err) { toast('That file is not a Gift Tracker backup'); } };
    });
  }
  // Owner 2026-12-01: a real way to wipe real names (new year, handing the phone on, testing). Two taps, backup offered first, Undo on the toast.
  function eraseSheet() {
    const n = state.people.length, g = state.gifts.length;
    openSheet(`<h3>Erase everything?</h3><p class="note">This removes ${n} ${n === 1 ? 'person' : 'people'}, ${g} ${g === 1 ? 'gift' : 'gifts'}, every note, photo and cost from this phone. Your look and light/dark stay. Save a backup first if you might want it back later.</p>
      <button class="btn" id="ebk">Save a backup first</button>
      <div class="sticky twobtn"><button class="btn" id="eno">Keep everything</button><button class="btn danger" id="eyes">Erase everything</button></div>`, sheet => {
      sheet.querySelector('#ebk').onclick = () => S.download(S.backupBlob(state), `gift-tracker-backup-${today()}.json`);
      sheet.querySelector('#eno').onclick = () => closeSheet();
      sheet.querySelector('#eyes').onclick = async () => { closeSheet(); await commit(upgrade({ ...S.blank(), settings: { theme: state.settings.theme, skin: state.settings.skin } }), 'Everything erased'); };
    });
  }
  function themeNote() {
    const t = state.settings.theme || 'auto', dark = matchMedia('(prefers-color-scheme: dark)').matches;
    return t === 'auto' ? `Follows your phone: dark at night if your phone switches. Your phone is ${dark ? 'dark' : 'light'} right now.` : `Always ${t}, whatever your phone is set to.`;
  }
  async function loadDemo() { await commit(upgrade(window.GT_DEMO(today(), E)), 'Example family loaded'); }

  // ---------- actions ----------
  function go(v) { view = v; render(); window.scrollTo(0, 0); }
  async function advance(g) {
    if (g.stage === 'idea') return buySheet(g);
    if (g.stage === 'ordered') return arriveSheet(g);
    const s = E.nextStage(g);
    await setGift(E.moveTo(g, s), `✓ ${g.name}: ${E.STAGE_NAME[s]}`);
  }
  function nxAction(b) {
    const ids = (b.dataset.ids || '').split(',').filter(Boolean), k = b.dataset.k;
    if (k === 'late' || k === 'pickup') return arriveSheet(G(ids[0]));
    if (k === 'tooLate') return giftSheet(G(ids[0]));
    if (k === 'orderBy') { shopSeg = 'online'; return go({ tab: 'shop' }); }
    if (k === 'noIdea') return ids.length === 1 ? giftSheet(null, ids[0]) : go({ tab: 'people' });
    if (k === 'over') return ids.length === 1 ? go({ tab: 'person', pid: ids[0] }) : go({ tab: 'money' });
    if (k === 'buy') { shopSeg = 'all'; return go({ tab: 'shop' }); }
    if (k === 'wrap') return wrapSheet();
  }
  document.addEventListener('click', async ev => {
    const el = ev.target.closest('[data-act],[data-tab]'); if (!el || $('#layer').contains(el) || el.closest('[data-b]')) return;
    const act = el.dataset.act || 'tab';
    if (act === 'tab') return go({ tab: el.dataset.tab });
    if (act === 'back') return go({ tab: 'people' });
    if (act === 'person') return go({ tab: 'person', pid: el.dataset.id });
    if (act === 'gift') return giftSheet(G(el.dataset.id));
    if (act === 'next') return advance(G(el.dataset.id));
    if (act === 'nx') return nxAction(el);
    if (act === 'allnext') return allNextSheet();
    if (act === 'add') return giftSheet(null, el.dataset.pid || (view.tab === 'person' ? view.pid : null));
    if (act === 'wish') return wishSheet(el.dataset.pid);
    if (act === 'search') return searchSheet();
    if (act === 'settings') return settingsSheet();
    if (act === 'addpeople') return addPeopleSheet();
    if (act === 'editperson') return personSheet(P(el.dataset.id));
    if (act === 'cost') return costSheet(state.costs.find(c => c.id === el.dataset.id));
    if (act === 'seg') { shopSeg = el.dataset.k; return render(); }
    if (act === 'demo') return loadDemo();
    if (act === 'setup') { const k = el.dataset.k; return k === 'budget' ? settingsSheet() : k === 'people' ? addPeopleSheet() : state.people.length ? giftSheet(null, state.people[0].id) : addPeopleSheet(); }
  });
  $('#fab').addEventListener('click', () => state.people.length ? giftSheet(null, view.tab === 'person' ? view.pid : null) : addPeopleSheet());

  // ---------- for draft B (app-b.js) ----------
  window.GTApp = { get state() { return state; }, get view() { return view; }, today, P, G, who, commit, setGift, go, render, advance, nxAction, upgrade,
    giftSheet, buySheet, arriveSheet, wrapSheet, wishSheet, searchSheet, personSheet, addPeopleSheet, costSheet, allNextSheet, settingsSheet,
    stage, nextLabel, giftMeta, moneyBar, initials, ic, M, D, relDay, parseMoney, shopSeg: { get: () => shopSeg, set: v => { shopSeg = v; } }, loadDemo };

  // ---------- start ----------
  (async function start() {
    if (!LG.buildCheck(APP_BUILD)) return;
    try { state = await S.load(); } catch (e) { state = null; }
    state = upgrade(state || S.blank());
    if (location.hash === '#demo' || qp.get('demo') === '1') { state = upgrade(window.GT_DEMO(today(), E)); await S.save(state); }
    const t = qp.get('tab'); if (t) view = { tab: t, pid: qp.get('pid'), g: qp.get('g') };
    if (qp.get('seg')) shopSeg = qp.get('seg');
    render();
    const sh = qp.get('sheet'), gid = qp.get('gift');
    if (sh === 'buy') buySheet(G(gid) || state.gifts.find(g => g.stage === 'idea'));
    else if (sh === 'add') giftSheet(null, qp.get('pid'));
    else if (sh === 'gift') giftSheet(G(gid));
    else if (sh === 'wrap') wrapSheet();
    else if (sh === 'wish') wishSheet(qp.get('pid') || state.people[0].id);
    else if (sh === 'search') { searchSheet(); const q = qp.get('q'); if (q) setTimeout(() => { const i = document.querySelector('#q'); i.value = q; i.dispatchEvent(new Event('input')); }, 80); }
    else if (sh === 'settings') settingsSheet();
    else if (window.GTB && window.GTB.sheet) window.GTB.sheet(sh);
    else if (sh === 'people') addPeopleSheet();
    LG.registerSW();
  })();
})();
