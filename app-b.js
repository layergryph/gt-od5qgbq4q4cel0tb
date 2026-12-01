/* LayerGryph Christmas Gift Tracker: DRAFT B, "people-first" (owner idea 2026-12-01).
 * A side rail (Home · People · Shop · Money, then your groups, then ＋ and ⋯ at the bottom), a "where we're at" checklist Home,
 * people as profiles (photo, favourites, sizes, likes, a note box that reads "Titus says his favorite color is blue"),
 * groups with their own pages and their own costs. Every buy/arrive/wrap/search/settings sheet is A's (app.js), so the
 * logic stays one tested thing. Same database as A: switching layouts never touches the data. */
(function () {
  'use strict';
  if (window.GT_UI !== 'b') return;
  const E = window.GTEngine, PR = window.GTProfile, LG = window.LG;
  const A = () => window.GTApp;
  const esc = LG.esc, uid = LG.uid, toast = LG.toast, openSheet = LG.openSheet, closeSheet = LG.closeSheet;
  const st = () => A().state, today = () => A().today();
  const M = c => E.money(c), M0 = c => E.money0(c);
  const P = id => st().people.find(p => p.id === id);
  const ic = (n, w) => A().ic(n, w);
  const B_ICON = {
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    note: '<path d="M13 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/><path d="M8 10h4M8 14h3"/><path d="M18.4 3.6a2 2 0 0 1 2.9 2.9L14 13.8l-3.6.9.9-3.6z"/>',
    dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    chev: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    group: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14 14.3c.6-.2 1.3-.3 2-.3 3.3 0 6 2.7 6 6"/>',
  };
  const bi = (n, w) => `<svg viewBox="0 0 24 24" width="${w || 20}" height="${w || 20}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${B_ICON[n]}</svg>`;
  const initials = n => A().initials(n);
  // each person/group gets one of the look's 4 Christmas colours (--x1..--x4)
  const hue = id => 'var(--x' + (1 + [...String(id)].reduce((t, c) => t + c.charCodeAt(0), 0) % 4) + ')';
  const avatar = (p, size) => p.photo
    ? `<img class="b-av" src="${p.photo}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`
    : `<span class="b-av" style="--c:${hue(p.id)};width:${size}px;height:${size}px;font-size:${Math.round(size * .38)}px" aria-hidden="true">${initials(p.name)}</span>`;
  const bar = (part, whole, cls) => `<span class="b-bar ${cls || ''}" aria-hidden="true"><i style="width:${whole > 0 ? Math.max(0, Math.min(100, Math.round(part / whole * 100))) : 0}%"></i></span>`;
  const check = (done, label) => `<span class="b-check ${done ? 'on' : ''}" role="img" aria-label="${done ? 'Done' : 'Not done'}${label ? ': ' + esc(label) : ''}">${done ? bi('check', 14) : ''}</span>`;
  const swatch = v => { try { return CSS.supports('color', E.clean(v).toLowerCase().replace(/\s+/g, '')) ? `<i class="b-sw" style="background:${esc(E.clean(v).toLowerCase().replace(/\s+/g, ''))}"></i>` : ''; } catch (e) { return ''; } };
  const ago = d => { const n = E.days(d, today()); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? `${n} days ago` : E.dayName(d); };
  let peopleFilter = 'all';

  // ---------- frame: side rail + page ----------
  function rail(view) {
    const tab = view.tab === 'person' ? 'people' : view.tab;
    const gl = PR.groupList(st());
    const item = (k, label, icon) => `<button class="b-ri ${tab === k ? 'on' : ''}" data-b="tab" data-k="${k}" aria-label="${label}" ${tab === k ? 'aria-current="page"' : ''}>${ic(icon, 22)}<span>${label}</span></button>`;
    return `<nav class="b-rail" aria-label="Main">
      <img class="b-mark" src="logo-160.png" alt="LayerGryph" width="34" height="34">
      ${item('home', 'Home', 'home')}${item('people', 'People', 'people')}${item('shop', 'Shop', 'shop')}${item('money', 'Money', 'money')}
      ${gl.length ? `<div class="b-rsep" role="presentation"></div><div class="b-groups">${gl.map(g => `<button class="b-gb ${view.tab === 'group' && view.g === g.key ? 'on' : ''}" data-b="group" data-g="${esc(g.key)}"><span class="b-gbi" style="--c:${hue(g.key)}" aria-hidden="true">${esc(initials(g.name))}</span><span>${esc(g.name)}</span></button>`).join('')}</div>` : ''}
      <div class="b-rbot"><button class="b-ri b-add" data-b="add" aria-label="Add">${ic('plus', 24)}</button>
        <button class="b-ri" data-b="settings">${bi('dots', 22)}<span>More</span><span class="sr"> settings and backup</span></button></div></nav>`;
  }
  const head = (title, sub, back) => `<header class="b-head">${back ? `<button class="b-back" data-b="back" data-to="${back}" aria-label="Back">${ic('back', 20)}</button>` : ''}
    <div class="b-ht"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><button class="b-icon" data-act="search" aria-label="Find a gift">${ic('search', 20)}</button></header>`;

  function render(view) {
    const s = st(), t = view.tab;
    let page;
    if (t === 'person' && P(view.pid)) page = profilePage(P(view.pid));
    else if (t === 'group' && PR.groupMoney(s, view.g)) page = groupPage(view.g);
    else if (t === 'people') page = peoplePage();
    else if (t === 'shop') page = shopPage();
    else if (t === 'money') page = moneyPage();
    else page = homePage();
    return rail(view) + `<div class="b-main">${page}</div>`;
  }

  // ---------- Home: where we're at ----------
  function homePage() {
    const s = st(), t = E.totals(s, today()), nu = E.nextUp(s, today());
    const dl = t.daysLeft;
    if (nu.setup) return head('Let\'s get Christmas sorted', 'Three quick steps. Everything stays on this phone.') + `<section class="b-card b-list">${nu.setup.map((x, i) => `<button class="b-row" data-act="setup" data-k="${x.k}">${check(x.done, x.text)}<span class="b-rt"><b>${esc(x.text)}</b></span>${bi('chev', 16)}</button>`).join('')}</section>
      <button class="b-btn" data-act="demo">Try it with an example family</button>`;
    const withIdea = t.people.filter(x => x.n > 0).length;
    const wrappable = s.gifts.filter(g => E.liveFor(s, g).length && E.isGot(g) && E.needsWrap(g));
    const wrappedN = wrappable.filter(E.isWrapped).length, givenN = s.gifts.filter(g => E.liveFor(s, g).length && g.stage === 'given').length;
    const pct = (part, whole) => whole > 0 ? Math.min(100, Math.round(part / whole * 100)) : 0;
    const row = (done, label, value, part, whole, extra) => `<div class="b-row b-stat">${done ? `<span class="b-pct b-full" role="img" aria-label="Done">${bi('check', 18)}</span>` : `<span class="b-pct ${extra || ''}">${pct(part, whole)}<small>%</small></span>`}<span class="b-rt"><b>${label}</b><small>${value}</small>${bar(part, whole, extra)}</span></div>`;
    const status = `<section class="b-card b-list" aria-label="Where we're at">
      ${t.totalC != null ? row(t.leftC >= 0 && t.got === t.gifts && t.gifts > 0, 'Budget', `${M(t.spentC)} of ${M(t.totalC)} · <span class="${t.leftC < 0 ? 'bad' : ''}">${t.leftC < 0 ? M(-t.leftC) + ' over' : M(t.leftC) + ' left'}</span>`, t.spentC, t.totalC, t.leftC < 0 ? 'over' : '') : `<button class="b-row" data-act="settings">${check(false)}<span class="b-rt"><b>Budget</b><small>${M(t.spentC)} spent · set a total</small></span>${bi('chev', 16)}</button>`}
      ${row(withIdea === t.people.length && t.people.length > 0, 'Everyone has an idea', `${withIdea} of ${t.people.length} people`, withIdea, t.people.length)}
      ${row(t.gifts > 0 && t.got === t.gifts, 'Bought', `${t.got} of ${t.gifts} gifts · ${t.toBuy} to buy`, t.got, t.gifts)}
      ${row(wrappable.length > 0 && wrappedN === wrappable.length, 'Wrapped', `${wrappedN} of ${wrappable.length} bought gifts`, wrappedN, wrappable.length)}
      ${row(t.gifts > 0 && givenN === t.gifts, 'Given', `${givenN} of ${t.gifts}`, givenN, t.gifts)}
    </section>`;
    const todo = nu.all.length ? `<h2 class="b-h2">To do <span>${nu.all.length}</span></h2><section class="b-card b-list">${nu.all.slice(0, 6).map(todoRow).join('')}${nu.all.length > 6 ? `<button class="b-more" data-act="allnext">See all ${nu.all.length}</button>` : ''}</section>`
      : `<section class="b-card b-done">🎁 ${esc(nu.done)}</section>`;
    const ppl = `<h2 class="b-h2">People <button class="b-link" data-b="tab" data-k="people">All ${t.people.length}</button></h2>
      <section class="b-card b-list">${t.people.map(x => personRow(x)).join('')}</section>`;
    return head(dl > 0 ? 'Where we\'re at' : 'Merry Christmas', dl > 0 ? `<b>${dl}</b> ${dl === 1 ? 'day' : 'days'} to Christmas` : '') + status + todo + ppl;
  }
  // To do: a tick only where ticking really finishes it (it arrived / picked up). Everything else opens what you need.
  const TODO_ICON = { late: 'truck', pickup: 'pin', tooLate: 'truck', orderBy: 'truck', noIdea: 'gift', over: 'money', buy: 'shop', wrap: 'ribbon' };
  const TODO_GO = { late: 'Where to hide it', pickup: 'Where to hide it', tooLate: 'Open the gift', orderBy: 'See online orders', noIdea: 'Add an idea', over: 'See the numbers', buy: 'Open Shop', wrap: 'Open the wrap list' };
  function todoRow(x) {
    const tickable = (x.k === 'late' || x.k === 'pickup') && x.ids.length === 1;
    if (tickable) return `<div class="b-row b-todo"><button class="b-tick" data-b="tick" data-id="${x.ids[0]}" aria-label="${x.k === 'pickup' ? 'Picked up' : "It's here"}: ${esc(x.text)}"><span class="b-check"></span></button>
      <button class="b-rt b-gname" data-act="nx" data-k="${x.k}" data-ids="${x.ids.join(',')}"><b>${esc(x.text)}</b><small>Tick when it's ${x.k === 'pickup' ? 'picked up' : 'here'} · tap to pick a hiding spot</small></button></div>`;
    return `<button class="b-row b-todo" data-act="nx" data-k="${x.k}" data-ids="${x.ids.join(',')}"><span class="b-ti" aria-hidden="true">${ic(TODO_ICON[x.k] || 'gift', 18)}</span><span class="b-rt"><b>${esc(x.text)}</b><small>${TODO_GO[x.k] || 'Open'}</small></span>${bi('chev', 16)}</button>`;
  }
  function personRow(x, opts) {
    const p = x.p, allBought = x.n > 0 && x.got === x.n;
    const latest = (p.notes || [])[0];
    // two taps side by side: the person (opens their page) and a notepad (a quick note or idea about them, from anywhere)
    return `<div class="b-row b-prow"><button class="b-pmain" data-b="person" data-id="${p.id}">${avatar(p, 40)}
      <span class="b-rt"><b>${esc(p.name)}${allBought ? ` <span class="b-ok">${bi('check', 13)}</span>` : ''}</b>
        <small>${x.n ? `${x.got} of ${x.n} bought` : 'No idea yet'} · ${x.leftC == null ? M(x.spentC) + ' spent' : `<span class="${x.leftC < 0 ? 'bad' : ''}">${x.leftC < 0 ? M(-x.leftC) + ' over' : M(x.leftC) + ' left'}</span>`}</small>
        ${opts && opts.note && latest ? `<small class="b-quote">“${esc(latest.text.length > 70 ? latest.text.slice(0, 68) + '…' : latest.text)}” · ${ago(latest.date)}</small>` : ''}
        ${bar(x.got, x.n)}</span></button><button class="b-nb" data-b="qnote" data-id="${p.id}" aria-label="Quick note or idea for ${esc(p.name)}">${bi('note', 20)}</button></div>`;
  }

  // ---------- People: profiles, by group ----------
  function peoplePage() {
    const s = st(), t = E.totals(s, today()), gl = PR.groupList(s).filter(g => g.members.length);
    const byId = Object.fromEntries(t.people.map(x => [x.p.id, x]));
    const solo = s.people.filter(p => !E.key(p.group));
    const filters = gl.length ? `<div class="b-filters" role="tablist">${[['all', 'All'], ...gl.map(g => [g.key, g.name]), ...(solo.length ? [['solo', 'Individuals']] : [])].map(([k, l]) => `<button role="tab" aria-selected="${peopleFilter === k}" class="${peopleFilter === k ? 'on' : ''}" data-b="pf" data-k="${esc(k)}">${esc(l)}</button>`).join('')}</div>` : '';
    const section = (title, ps, gkey) => !ps.length ? '' : `<h2 class="b-h2">${gkey ? `<button class="b-link b-gl" data-b="group" data-g="${esc(gkey)}">${esc(title)} <span>${ps.length}</span> ${bi('chev', 14)}</button>` : `${esc(title)} <span>${ps.length}</span>`}</h2>
      <section class="b-card b-list">${ps.map(p => personRow(byId[p.id], { note: true })).join('')}</section>`;
    let body;
    if (!s.people.length) body = `<section class="b-card b-empty">Add the people you buy for. Give each one a budget, and put the kids in a group to keep them even.</section>`;
    else if (!gl.length) body = section('Everyone', s.people);
    else body = gl.filter(g => peopleFilter === 'all' || peopleFilter === g.key).map(g => section(g.name, g.members, g.key)).join('')
      + (peopleFilter === 'all' || peopleFilter === 'solo' ? section('Individuals', solo) : '');
    return head('People', `${s.people.length} people · ${t.toBuy} gifts still to buy`) + `<div class="b-actions"><button class="b-btn primary" data-b="addperson">${ic('plus', 18)} Person</button><button class="b-btn" data-b="note">${bi('note', 18)} Note</button></div>` + filters + body;
  }

  // ---------- one person's page ----------
  function profilePage(p) {
    const s = st(), x = E.person(s, p);
    const facts = Object.entries(p.facts || {}).filter(([, v]) => E.clean(v));
    const sizes = Object.entries(p.sizes || {}).filter(([, v]) => E.clean(v));
    const likes = PR.likesOf(p), dislikes = p.dislikes || [];
    const order = ['ordered', 'idea', 'here', 'wrapped', 'given'];
    const gs = x.gifts.slice().sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage));
    const back = view().from === 'group' && view().g ? 'group:' + view().g : 'people';
    return `<header class="b-head b-head-p"><button class="b-back" data-b="back" data-to="${esc(back)}" aria-label="Back">${ic('back', 20)}</button><div class="b-ht"></div><button class="b-icon" data-act="editperson" data-id="${p.id}" aria-label="Edit ${esc(p.name)}">${ic('edit', 18)}</button></header>
      <section class="b-profile" style="--c:${hue(p.id)}">
        <div class="b-cover" aria-hidden="true"></div>
        <label class="b-photo" aria-label="Add a photo of ${esc(p.name)}">${avatar(p, 92)}<span class="b-cam">${bi('camera', 16)}</span><input type="file" accept="image/*" data-b="photo" data-id="${p.id}" class="b-file"></label>
        <h1>${esc(p.name)}</h1>
        <div class="b-tags">${p.group ? `<button class="b-tag" data-b="group" data-g="${esc(E.key(p.group))}">${bi('group', 14)} ${esc(p.group)}</button>` : `<span class="b-tag mute">${bi('user', 14)} Individual</span>`}<span class="b-tag ${x.step.k}">${esc(x.step.text)}</span></div>
        <div class="b-money">${x.budgetC == null ? `<b>${M(x.spentC)}</b> spent · no budget` : `<b>${M(x.spentC)}</b> of ${M(x.budgetC)} · <span class="${x.leftC < 0 ? 'bad' : 'good'}">${x.leftC < 0 ? M(-x.leftC) + ' over' : M(x.leftC) + ' left'}</span>`}${x.budgetC ? bar(x.spentC, x.budgetC, x.leftC < 0 ? 'over' : '') : ''}${x.overC > 0 ? `<small class="bad">Ideas add up to ${M(x.plannedC)}: ${M(x.overC)} over</small>` : ''}</div>
      </section>
      <h2 class="b-h2">Sizes &amp; favourites<button class="b-link" data-b="about" data-id="${p.id}">${ic('edit', 16)} Edit</button></h2>
      <section class="b-card b-about">
        ${facts.length || sizes.length ? `<div class="b-facts">${sizes.map(([k, v]) => `<div><small>${esc(E.SIZE_NAME[k] || k)} size</small><b>${esc(v)}</b></div>`).join('')}${facts.map(([k, v]) => `<div><small>${esc(PR.factLabel(k))}</small><b>${swatch(v)}${esc(v)}</b></div>`).join('')}</div>`
          : `<button class="b-btn b-fill" data-b="about" data-id="${p.id}">${ic('plus', 16)} Add sizes and favourites</button>`}
        ${likes.length ? `<div class="b-chips"><small>Into</small>${likes.map(l => `<span class="b-chip">${esc(l)}</span>`).join('')}</div>` : ''}
        ${dislikes.length ? `<div class="b-chips"><small>Not</small>${dislikes.map(l => `<span class="b-chip no">${esc(l)}</span>`).join('')}</div>` : ''}
      </section>
      <h2 class="b-h2">Gift ideas <span>${x.n}</span><button class="b-link" data-act="add" data-pid="${p.id}">${ic('plus', 16)} Idea</button></h2>
      <section class="b-card b-list">${gs.length ? gs.map(giftRow).join('') : `<div class="b-empty"><button class="b-btn primary b-fill" data-act="add" data-pid="${p.id}">${ic('plus', 16)} Add a gift idea for ${esc(E.clean(p.name).split(' ')[0])}</button></div>`}
        <button class="b-more" data-act="wish" data-pid="${p.id}">${ic('list', 16)} Type a wish list</button></section>
      <section class="b-card b-compose" data-b="compose">
        <label for="b-note"><b>${bi('note', 18)} Quick note</b><small>What did ${esc(E.clean(p.name).split(' ')[0])} mention? Sizes, favourites and wishes fill in above.</small></label>
        <textarea id="b-note" rows="2" placeholder="e.g. her favorite color is purple, shoe size 2, wants roller skates"></textarea>
        <div id="b-np" class="b-np" aria-live="polite"></div>
        <button class="b-btn primary" data-b="savenote" data-id="${p.id}" disabled>Save note</button>
      </section>
      ${(p.notes || []).length ? `<h2 class="b-h2">Notes <span>${p.notes.length}</span></h2><section class="b-card b-notes">${p.notes.slice(0, 20).map(n => `<div class="b-nt"><small>${ago(n.date)}</small><p>${esc(n.text)}</p>${n.did && n.did.length ? `<div class="b-did">${n.did.map(d => `<span>${esc(d)}</span>`).join('')}</div>` : ''}</div>`).join('')}</section>` : ''}`;
  }
  function giftRow(g) {
    const done = g.stage === 'given';
    return `<div class="b-row b-gift"><span class="b-sd s-${g.stage}" role="img" aria-label="${E.STAGE_NAME[g.stage]}"></span><button class="b-rt b-gname" data-act="gift" data-id="${g.id}"><b>${esc(g.name)}</b><small>${A().giftMeta(g)}</small></button>
      ${done ? `<span class="b-tag">Given</span>` : `<button class="b-go" data-act="next" data-id="${g.id}">${A().nextLabel(g)}</button>`}</div>`;
  }

  // ---------- a group's page ----------
  function groupPage(gkey) {
    const gm = PR.groupMoney(st(), gkey), g = gm.group;
    const max = Math.max(1, ...gm.members.map(m => Math.max(m.plannedC, m.budgetC || 0)));
    const even = gm.members.length > 1 ? (() => { const sp = gm.members.map(m => m.spentC), n = gm.members.map(m => m.n); const d = Math.max(...sp) - Math.min(...sp), dn = Math.max(...n) - Math.min(...n);
      return `<h2 class="b-h2">Keep it even</h2><section class="b-card b-even"><p class="${d || dn ? '' : 'good'}">${d || dn ? `${M(d)} apart · ${dn} gift${dn === 1 ? '' : 's'} apart` : 'Even ✓'}</p>
        ${gm.members.map(m => `<div class="b-er"><span>${esc(m.p.name)}</span>${bar(m.spentC, max)}<b class="num">${M(m.spentC)}<small> · ${m.n}</small></b></div>`).join('')}</section>`; })() : '';
    return head(esc(g.name), `${gm.members.length} ${gm.members.length === 1 ? 'person' : 'people'}`, 'people') + `
      <section class="b-card b-gsum"><div><small>Gifts</small><b>${M(gm.giftSpentC)}</b><span>of ${M(gm.giftBudgetC)}</span></div><div><small>Group costs</small><b>${M(gm.costSpentC)}</b><span>of ${M(gm.costBudgetC)}</span></div><div><small>Together</small><b>${M(gm.spentC)}</b><span>of ${M(gm.budgetC)}</span></div></section>
      <h2 class="b-h2">People <button class="b-link" data-b="addperson" data-g="${esc(g.name)}">${ic('plus', 16)} Add</button></h2>
      <section class="b-card b-list">${gm.members.length ? gm.members.map(x => personRow(x)).join('') : `<div class="b-empty">Nobody in ${esc(g.name)} yet.</div>`}</section>
      ${even}
      <h2 class="b-h2">${esc(g.name)} costs <span>${M(gm.costSpentC)}</span></h2>
      <section class="b-card b-list">${gm.costs.map(c => `<button class="b-row" data-b="gcost" data-id="${c.c.id}"><span class="b-rt"><b>${esc(c.c.name)}</b><small>${M(c.budgetC)} budget${c.hasSpent ? ` · ${M(c.spentC)} spent` : ''}</small>${c.budgetC ? bar(c.spentC, c.budgetC, c.overUnderC != null && c.overUnderC < 0 ? 'over' : '') : ''}</span>${bi('chev', 16)}</button>`).join('')}
        <button class="b-more" data-b="gcost" data-g="${esc(g.name)}">${ic('plus', 16)} Add a cost for ${esc(g.name)} (travel, dinner, a get-together)</button></section>`;
  }

  // ---------- Shop + Money (same numbers as A, this layout) ----------
  function shopPage() {
    const s = st(), all = E.shops(s), ob = E.orderByOf(s, today()), dOb = E.days(today(), ob), seg = A().shopSeg.get();
    const list = all.filter(x => seg === 'all' || (seg === 'online' ? x.online : !x.online));
    const n = all.reduce((a, x) => a + x.lines.length, 0), on = all.filter(x => x.online).reduce((a, x) => a + x.lines.length, 0);
    return head('Shop', `${n} ideas to buy${on ? ` · order online by <b>${E.dayName(ob)}</b>${dOb >= 0 ? ` (${dOb === 0 ? 'today' : dOb + ' days'})` : ''}` : ''}`)
      + `<div class="b-filters" role="tablist">${[['all', 'All shops'], ['store', 'In store'], ['online', 'Online']].map(([k, l]) => `<button role="tab" aria-selected="${seg === k}" class="${seg === k ? 'on' : ''}" data-act="seg" data-k="${k}">${l}</button>`).join('')}</div>`
      + (list.length ? list.map(x => `<h2 class="b-h2">${x.name ? esc(x.name) : 'No shop yet'} ${x.online ? '<em>online</em>' : ''}<span>${x.lines.length} · ~${M(x.estC)}</span></h2>
        <section class="b-card b-list">${x.lines.map(l => { const w = l.who[0]; const sz = Object.entries(w.p.sizes || {}).filter(([, v]) => v).map(([k, v]) => `${E.SIZE_NAME[k] || k} ${esc(v)}`).join(', ');
          return `<div class="b-row b-gift">${avatar(w.p, 32)}<button class="b-rt b-gname" data-act="gift" data-id="${l.g.id}"><b>${esc(l.g.name)}${E.qtyOf(l.g) > 1 ? ` ×${E.qtyOf(l.g)}` : ''}</b><small>${l.who.map(y => esc(y.p.name)).join(' &amp; ')}${sz ? ' · ' + sz : ''} · ${w.leftC == null ? 'no budget' : w.leftC < 0 ? `<span class="bad">${M(-w.leftC)} over</span>` : M(w.leftC) + ' left'}${E.hasPrice(l.g) ? ' · ~' + M(E.costC(l.g)) : ''}</small></button><button class="b-go" data-act="next" data-id="${l.g.id}">Bought</button></div>`; }).join('')}</section>`).join('')
        : `<section class="b-card b-empty">${n ? 'Nothing here.' : 'Every idea is bought. 🎉'}</section>`);
  }
  function moneyPage() {
    const s = st(), t = E.totals(s, today()), gl = PR.groupList(s);
    const byId = Object.fromEntries(t.people.map(x => [x.p.id, x]));
    const solo = s.people.filter(p => !E.key(p.group)), freeCosts = t.costs.filter(c => !E.key(c.c.group));
    const prow = x => `<button class="b-row" data-b="person" data-id="${x.p.id}">${avatar(x.p, 32)}<span class="b-rt"><b>${esc(x.p.name)}</b><small>${M(x.spentC)} spent${x.budgetC != null ? ` of ${M(x.budgetC)}` : ''}</small>${x.budgetC ? bar(x.spentC, x.budgetC, x.leftC < 0 ? 'over' : '') : ''}</span><span class="b-amt ${x.leftC != null && x.leftC < 0 ? 'bad' : ''}">${x.leftC == null ? '—' : x.leftC < 0 ? '−' + M(-x.leftC) : M(x.leftC)}</span></button>`;
    return head('Money', t.totalC == null ? `${M(t.spentC)} spent` : `${M(t.spentC)} of ${M(t.totalC)} · ${t.leftC < 0 ? M(-t.leftC) + ' over' : M(t.leftC) + ' left'}`)
      + `<section class="b-card b-total">${t.totalC != null ? `${bar(t.spentC, t.totalC, t.leftC < 0 ? 'over' : '')}<p class="${t.assignedC > t.totalC ? 'bad' : ''}">${esc(t.assignedText)}</p>` : '<button class="b-link" data-act="settings">Set a total budget</button>'}</section>`
      + gl.map(g => { const gm = PR.groupMoney(s, g.key); return `<h2 class="b-h2"><button class="b-link b-gl" data-b="group" data-g="${esc(g.key)}">${esc(g.name)} ${bi('chev', 14)}</button><span>${M(gm.spentC)}</span></h2>
        <section class="b-card b-list">${gm.members.map(prow).join('')}${gm.costs.map(c => `<button class="b-row" data-b="gcost" data-id="${c.c.id}"><span class="b-rt"><b>${esc(c.c.name)}</b><small>${g.name} cost · ${M(c.budgetC)} budget</small></span><span class="b-amt">${c.hasSpent ? M(c.spentC) : '—'}</span></button>`).join('')}</section>`; }).join('')
      + (solo.length ? `<h2 class="b-h2">Individuals <span>${M(solo.reduce((a, p) => a + byId[p.id].spentC, 0))}</span></h2><section class="b-card b-list">${solo.map(p => prow(byId[p.id])).join('')}</section>` : '')
      + `<h2 class="b-h2">Other Christmas costs <span>${M(freeCosts.reduce((a, c) => a + c.spentC, 0))}</span></h2><section class="b-card b-list">${freeCosts.map(c => `<button class="b-row" data-b="gcost" data-id="${c.c.id}"><span class="b-rt"><b>${esc(c.c.name)}</b><small>${M(c.budgetC)} budget</small></span><span class="b-amt">${c.hasSpent ? M(c.spentC) : '—'}</span></button>`).join('')}
        <button class="b-more" data-b="gcost">${ic('plus', 16)} Add a cost (dinner, travel, wrapping)</button></section>`;
  }

  // ---------- sheets B adds ----------
  function addChooser() {
    openSheet(`<h3>Add</h3><div class="b-choose">
      <button data-c="gift">${ic('gift', 24)}<b>Gift idea</b><small>For one person or a joint gift</small></button>
      <button data-c="person">${bi('user', 24)}<b>A person</b><small>On their own or in a group</small></button>
      <button data-c="note">${bi('note', 24)}<b>A note</b><small>"Titus says his favorite color is blue"</small></button>
      <button data-c="many">${ic('people', 24)}<b>Several people</b><small>Type a list of names</small></button></div>`, sheet => sheet.addEventListener('click', e => {
      const b = e.target.closest('[data-c]'); if (!b) return; closeSheet();
      const v = A().view, pid = v.tab === 'person' ? v.pid : null;
      setTimeout(() => ({ gift: () => st().people.length ? A().giftSheet(null, pid) : addPersonSheet(), person: () => addPersonSheet(v.tab === 'group' ? (PR.groupList(st()).find(g => g.key === v.g) || {}).name : ''), note: () => noteSheet(pid), many: () => A().addPeopleSheet() })[b.dataset.c](), 180);
    }));
  }
  function addPersonSheet(groupName) {
    const gl = PR.groupList(st());
    let kind = groupName ? 'group' : 'solo', gsel = groupName || '';
    openSheet(`<h3>Add a person</h3>
      <div class="twocol"><div class="field"><label for="bn">Name</label><input id="bn" autocomplete="off" placeholder="e.g. Titus"></div><div class="field"><label for="bb">Budget</label><input id="bb" inputmode="decimal" placeholder="$ (optional)"></div></div>
      <div class="field"><label>On their own, or part of a group?</label><div class="seg" id="bk"><button class="${kind === 'solo' ? 'on' : ''}" data-k="solo">Individual</button><button class="${kind === 'group' ? 'on' : ''}" data-k="group">Group</button></div></div>
      <div id="bg" class="field ${kind === 'group' ? '' : 'hide'}">${gl.length ? `<div class="chips">${gl.map(g => `<button class="chip ${E.key(g.name) === E.key(gsel) ? 'on' : ''}" data-g="${esc(g.name)}">${esc(g.name)}</button>`).join('')}</div>` : ''}
        <input id="bgn" placeholder="${gl.length ? 'Or a new group name' : 'Group name, e.g. Kids, Family, Friends'}" value="${gl.some(g => E.key(g.name) === E.key(gsel)) ? '' : esc(gsel)}" autocomplete="off">
        <p class="note">A new name creates the group: it gets its own page, its own costs (like travel) and a keep-it-even check.</p></div>
      <div class="sticky"><button class="btn primary" id="ok">Add person</button></div>`, sheet => {
      sheet.querySelector('#bk').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; kind = b.dataset.k; sheet.querySelectorAll('#bk button').forEach(x => x.classList.toggle('on', x === b)); sheet.querySelector('#bg').classList.toggle('hide', kind !== 'group'); });
      sheet.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { gsel = b.dataset.g; sheet.querySelector('#bgn').value = ''; sheet.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); });
      sheet.querySelector('#bgn').addEventListener('input', e => { if (E.clean(e.target.value)) { gsel = ''; sheet.querySelectorAll('[data-g]').forEach(x => x.classList.remove('on')); } });
      setTimeout(() => sheet.querySelector('#bn').focus(), 60);
      sheet.querySelector('#ok').onclick = async () => {
        const name = E.clean(sheet.querySelector('#bn').value); if (!name) return toast('Add a name');
        const typed = E.clean(sheet.querySelector('#bgn').value), existing = gl.find(g => E.key(g.name) === E.key(typed));
        const group = kind === 'group' ? (existing ? existing.name : typed || gsel) : '';
        if (kind === 'group' && !group) return toast('Pick or name a group');
        const p = { id: uid(), name, budget: A().parseMoney(sheet.querySelector('#bb').value), group, sizes: {}, likes: '', facts: {}, dislikes: [], notes: [] };
        closeSheet(); await A().commit({ ...st(), people: [...st().people, p] }, `Added ${name}${group ? ' to ' + group : ''}`);
        A().go({ tab: 'person', pid: p.id });
      };
    });
  }
  const HINT = 'Try: "favorite color is blue", "shoe size 10.5", "wants a bike", "loves Lego", "allergic to nuts".';
  function previewHTML(r) {
    const chips = r.changes.length ? `<div class="b-did">${r.changes.map(c => `<span class="${c.kind}">${esc(PR.describe(c))}</span>`).join('')}</div>` : '';
    if (r.newName) return `<div class="b-new"><p><b>${esc(r.newName)}</b> isn't on your list yet.</p><button class="b-btn primary" data-b="addnew" data-name="${esc(r.newName)}">${ic('plus', 16)} Add ${esc(r.newName)} and save</button></div>${chips}${r.changes.length ? '' : `<p class="b-mute">${HINT}</p>`}`;
    if (!r.who) return `<p class="b-mute">Who is this about? Start with their name ("Titus says…") or pick them below.</p>${chips}`;
    if (!r.changes.length) return `<p class="b-mute">Saves as a note on <b>${esc(r.who.name)}</b>'s page. Nothing to fill in yet. ${HINT}</p>`;
    return `<p class="b-mute">This updates <b>${esc(r.who.name)}</b>:</p>${chips}`;
  }
  async function saveNote(text, pid, force) {
    const s = st(), r = PR.parseNote(text, s, pid, force); if (!r.pid) return false;
    await A().commit(PR.applyNote(s, r, text, today(), uid), r.changes.length ? `Updated ${r.who.name}: ${r.changes.length} change${r.changes.length === 1 ? '' : 's'}` : 'Note saved');
    return true;
  }
  // "Titus' shoe size 10.5" when Titus isn't on the list: add him (on his own, no budget yet), then save the note to him
  async function addNewAndSave(name, text) {
    const s = st(), p = { id: uid(), name, budget: null, group: '', sizes: {}, likes: '', facts: {}, dislikes: [], notes: [] };
    const s2 = { ...s, people: [...s.people, p] }, r = PR.parseNote(text, s2, p.id, true);
    await A().commit(PR.applyNote(s2, r, text, today(), uid), `Added ${name}${r.changes.length ? ` with ${r.changes.length} detail${r.changes.length === 1 ? '' : 's'}` : ''}`);
    A().go({ tab: 'person', pid: p.id });
  }
  function noteSheet(pid) {
    let who = pid || null, forced = false;
    const named = pid && P(pid) ? esc(E.clean(P(pid).name).split(' ')[0]) : '';
    openSheet(`<h3>${named ? 'Quick note for ' + named : 'Add a note'}</h3><p class="sub">Write it how they said it, or jot an idea. Favourites, sizes, likes and wishes fill in on their page.</p>
      <textarea id="bnt" rows="3" placeholder="${pid && P(pid) ? esc(E.clean(P(pid).name).split(' ')[0]) + ' says ' : 'Titus says his '}favorite color is blue and wants a skateboard"></textarea>
      <div id="bnp" class="b-np" aria-live="polite"></div>
      <div id="bwho" class="field hide"><label>Or pick who it's about</label><div class="chips">${st().people.map(p => `<button class="chip" data-p="${p.id}">${esc(p.name)}</button>`).join('')}</div></div>
      <div class="sticky"><button class="btn primary" id="ok" disabled>Save note</button></div>`, sheet => {
      const ta = sheet.querySelector('#bnt'), ok = sheet.querySelector('#ok');
      const read = () => PR.parseNote(ta.value, st(), who, forced);
      const upd = () => { const r = read(), has = !!E.clean(ta.value);
        sheet.querySelector('#bwho').classList.toggle('hide', !has || (r.named && !r.newName && !forced));
        sheet.querySelectorAll('#bwho [data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === r.pid));
        sheet.querySelector('#bnp').innerHTML = has ? previewHTML(r) : ''; ok.disabled = !has || !r.pid; };
      ta.addEventListener('input', () => { forced = false; who = pid || null; upd(); });
      sheet.querySelector('#bwho').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; who = b.dataset.p; forced = true; upd(); });
      sheet.querySelector('#bnp').addEventListener('click', e => { const b = e.target.closest('[data-b="addnew"]'); if (!b) return; const text = ta.value; closeSheet(); addNewAndSave(b.dataset.name, text); });
      ok.onclick = async () => { const text = ta.value, r = read(); closeSheet(); await saveNote(text, r.pid, forced); };
      setTimeout(() => ta.focus(), 60); upd();
    });
  }
  // typing it in by hand: sizes, favourites, what they're into / not into. Blank a box to remove it.
  const COMMON_FACTS = ['color', 'food', 'treat', 'animal', 'show', 'game'];
  const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  function aboutSheet(pid) {
    const p = P(pid); if (!p) return;
    const facts = p.facts || {}, keys = [...COMMON_FACTS, ...Object.keys(facts).filter(k => !COMMON_FACTS.includes(k) && E.clean(facts[k]))];
    const first = esc(E.clean(p.name).split(' ')[0]);
    openSheet(`<h3>${first}'s sizes &amp; favourites</h3>
      <div class="field"><label>Sizes</label><div class="twocol b-sz">${E.SIZES.map(k => `<div><small>${E.SIZE_NAME[k]}</small><input data-size="${k}" aria-label="${E.SIZE_NAME[k]} size" value="${esc((p.sizes || {})[k] || '')}" autocomplete="off"></div>`).join('')}</div></div>
      <div class="field"><label>Favourites</label><div class="twocol b-sz">${keys.map(k => `<div><small>${esc(cap1(PR.factLabel(k).replace(/^Favourite /, '')))}</small><input data-fact="${esc(k)}" aria-label="${esc(PR.factLabel(k))}" value="${esc(facts[k] || '')}" autocomplete="off"></div>`).join('')}</div>
        <div class="twocol b-sz b-other"><div><small>Another favourite</small><input id="ofk" placeholder="e.g. team" aria-label="Another favourite: what" autocomplete="off"></div><div><small>is</small><input id="ofv" placeholder="e.g. Cubs" aria-label="Another favourite: value" autocomplete="off"></div></div></div>
      <div class="field"><label for="al">Into</label><input id="al" value="${esc(PR.likesOf(p).join(', '))}" placeholder="Lego, horses, art" autocomplete="off"></div>
      <div class="field"><label for="ad">Not into</label><input id="ad" value="${esc((p.dislikes || []).join(', '))}" placeholder="Slime, nuts" autocomplete="off"></div>
      <p class="note">Separate with commas. Blank a box to remove it.</p>
      <div class="sticky"><button class="btn primary" id="ok">Save</button></div>`, sheet => {
      sheet.querySelector('#ok').onclick = async () => {
        const sizes = {}, fx = {};
        sheet.querySelectorAll('[data-size]').forEach(i => { if (E.clean(i.value)) sizes[i.dataset.size] = E.clean(i.value); });
        sheet.querySelectorAll('[data-fact]').forEach(i => { if (E.clean(i.value)) fx[i.dataset.fact] = E.clean(i.value); });
        const ok = E.clean(sheet.querySelector('#ofk').value).toLowerCase().replace(/^fav(ou?rite)?\s+/, ''), ov = E.clean(sheet.querySelector('#ofv').value);
        if (ok && ov) fx[ok] = ov;
        const list = v => v.split(/\s*,\s*/).map(E.clean).filter(Boolean).filter((x, i, a) => a.findIndex(y => E.key(y) === E.key(x)) === i);   // "Horses, horses" -> once
        const likes = list(sheet.querySelector('#al').value), dislikes = list(sheet.querySelector('#ad').value);
        const s = st(); closeSheet();
        await A().commit({ ...s, people: s.people.map(x => x.id === pid ? { ...x, sizes, facts: fx, likes: likes.join(', '), likesList: undefined, dislikes } : x) }, `Saved ${E.clean(p.name)}'s details`);
      };
    });
  }
  function groupCostSheet(c, groupName) {
    const isNew = !c; c = c || { id: uid(), name: '', budget: null, spent: null, group: groupName || '' };
    const gl = PR.groupList(st());
    openSheet(`<h3>${isNew ? (c.group ? `A cost for ${esc(c.group)}` : 'Other cost') : esc(c.name)}</h3>
      <div class="field"><label for="cn">What</label><input id="cn" value="${esc(c.name)}" placeholder="${c.group ? 'e.g. Flights for ' + esc(c.group) : 'Christmas dinner'}"></div>
      <div class="twocol"><div class="field"><label for="cb">Budget</label><input id="cb" inputmode="decimal" value="${c.budget == null ? '' : c.budget}"></div><div class="field"><label for="cs">Spent</label><input id="cs" inputmode="decimal" value="${c.spent == null ? '' : c.spent}"></div></div>
      ${gl.length ? `<div class="field"><label>Belongs to</label><div class="chips" id="cg"><button class="chip ${!E.key(c.group) ? 'on' : ''}" data-g="">Everyone</button>${gl.map(g => `<button class="chip ${E.key(g.name) === E.key(c.group) ? 'on' : ''}" data-g="${esc(g.name)}">${esc(g.name)}</button>`).join('')}</div></div>` : ''}
      ${!isNew ? '<button class="btn danger" data-del="1">Delete</button>' : ''}<div class="sticky"><button class="btn primary" id="ok">Save</button></div>`, sheet => {
      let grp = c.group || '';
      const cg = sheet.querySelector('#cg'); if (cg) cg.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; grp = b.dataset.g; cg.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); });
      sheet.querySelector('#ok').onclick = async () => { const name = E.clean(sheet.querySelector('#cn').value); if (!name) return toast('Name the cost');
        const out = { ...c, name, budget: A().parseMoney(sheet.querySelector('#cb').value), spent: A().parseMoney(sheet.querySelector('#cs').value), group: grp };
        closeSheet(); await A().commit({ ...st(), costs: isNew ? [...st().costs, out] : st().costs.map(x => x.id === c.id ? out : x) }, 'Saved'); };
      const del = sheet.querySelector('[data-del]'); if (del) del.onclick = async () => { closeSheet(); await A().commit({ ...st(), costs: st().costs.filter(x => x.id !== c.id) }, 'Deleted'); };
    });
  }
  // a photo: cropped square, shrunk to 320px JPEG, kept only on this phone
  function readPhoto(file) {
    return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => {
      const n = 320, c = document.createElement('canvas'); c.width = c.height = n; const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n); res(c.toDataURL('image/jpeg', .82)); }; img.src = fr.result; }; fr.readAsDataURL(file); });
  }

  // ---------- actions ----------
  const view = () => A().view;
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-b]'); if (!el || !el.isConnected || document.querySelector('#layer').contains(el)) return;   // sheet buttons are handled by the sheet (and may already be gone)
    const b = el.dataset.b, go = A().go;
    if (b === 'tab') return go({ tab: el.dataset.k });
    if (b === 'person') { const v = view(); return go({ tab: 'person', pid: el.dataset.id, from: v.tab, g: v.g }); }
    if (b === 'group') return go({ tab: 'group', g: el.dataset.g });
    if (b === 'back') { const to = el.dataset.to || 'people'; return to.startsWith('group:') ? go({ tab: 'group', g: to.slice(6) }) : go({ tab: to }); }
    if (b === 'tick') { const g = st().gifts.find(y => y.id === el.dataset.id); if (!g) return;
      el.querySelector('.b-check').classList.add('on'); el.querySelector('.b-check').innerHTML = bi('check', 14);
      return setTimeout(() => A().commit({ ...st(), gifts: st().gifts.map(y => y.id === g.id ? E.moveTo(g, 'here') : y) }, `✓ ${g.name} is here`), 220); }
    if (b === 'pf') { peopleFilter = el.dataset.k; return A().render(); }
    if (b === 'add') return addChooser();
    if (b === 'settings') return A().settingsSheet();
    if (b === 'addperson') return addPersonSheet(el.dataset.g || '');
    if (b === 'note') return noteSheet(null);
    if (b === 'qnote') return noteSheet(el.dataset.id);
    if (b === 'about') return aboutSheet(el.dataset.id);
    if (b === 'gcost') return groupCostSheet(st().costs.find(c => c.id === el.dataset.id), el.dataset.g);
    if (b === 'savenote') { const ta = document.querySelector('#b-note'); return saveNote(ta.value, el.dataset.id); }
    if (b === 'addnew') { const ta = document.querySelector('#b-note'); return addNewAndSave(el.dataset.name, ta ? ta.value : ''); }
  });
  document.addEventListener('input', ev => {
    if (ev.target.id !== 'b-note') return;
    const btn = document.querySelector('[data-b="savenote"]'), r = PR.parseNote(ev.target.value, st(), btn.dataset.id);
    document.querySelector('#b-np').innerHTML = E.clean(ev.target.value) ? previewHTML(r) : ''; btn.disabled = !E.clean(ev.target.value) || !r.pid;
  });
  document.addEventListener('change', async ev => {
    const inp = ev.target.closest('[data-b="photo"]'); if (!inp || !inp.files[0]) return;
    try { const url = await readPhoto(inp.files[0]); const s = st(); await A().commit({ ...s, people: s.people.map(p => p.id === inp.dataset.id ? { ...p, photo: url } : p) }, 'Photo added'); }
    catch (e) { toast('That photo could not be read'); }
  });
  // A's "editperson" handler lives in app.js; B gives the edit sheet the extra fields through A's personSheet (it keeps facts/notes/photo)

  function sheet(name) { if (name === 'note') noteSheet(LG.params.get('pid')); else if (name === 'addperson') addPersonSheet(LG.params.get('g') || ''); else if (name === 'add') addChooser(); else if (name === 'gcost') groupCostSheet(null, LG.params.get('g') || ''); else if (name === 'about') aboutSheet(LG.params.get('pid')); }
  window.GTB = { render, sheet };
})();
