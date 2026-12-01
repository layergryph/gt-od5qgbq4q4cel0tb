/* LayerGryph Christmas Gift Tracker: the maths. Pure functions, no DOM. Logic approved by the owner 2026-11-30 (SPEC.md).
 *
 * Sheet rules (ported from the Christmas Budget & Gift Tracker workbook, checked against real Excel: tests/households.js)
 *   got      = any stage after "idea";  wrapped = wrapped or given
 *   spent    = cost of got gifts;  left = budget - spent (none without a budget)
 *   planned  = cost of every gift, ideas included; "over budget" when planned > budget and some gift has a price
 *   sheetStep= add a gift / N to buy / N to wrap / ✓ all set
 *   season   = total budget, spent (gifts + other costs), left, people over, assigned vs total, countdown
 *   other    = over/under = budget - spent, only once something is spent
 * App rules (checked against an independent model: tests/model.js)
 *   quantity : one gift = one thing to give; qty multiplies the price each (est). Buying part of it splits the gift.
 *   joint    : a gift for several people shows on each card; its cost is split evenly (spare cents to the first
 *              people listed), and it counts ONCE in season totals and gift counts.
 *   type     : thing / card / experience. Cards and experiences need no wrapping (unless wrap is set true).
 *   orders   : via store / ship / pickup, expected date, late, after need-by, online order-by day (default Dec 15).
 *   next up  : ranked list of what to do now (SPEC §4).
 *
 * Money: inputs are dollars; every sum is done in whole cents so totals always equal their parts exactly.
 * A gift's cost: an idea costs est x qty; a bought gift costs what was paid in total (else est x qty) plus extra.
 */
(function (root) {
  'use strict';
  const STAGES = ['idea', 'ordered', 'here', 'wrapped', 'given'];
  const STAGE_NAME = { idea: 'Idea', ordered: 'On its way', here: 'Here', wrapped: 'Wrapped', given: 'Given' };
  const TYPES = ['thing', 'card', 'experience'];
  const TYPE_NAME = { thing: 'Gift', card: 'Gift card', experience: 'Experience' };
  const SIZES = ['tops', 'bottoms', 'shoes', 'dress', 'coat', 'other'];
  const SIZE_NAME = { tops: 'Tops', bottoms: 'Bottoms', shoes: 'Shoes', dress: 'Dress', coat: 'Coat', other: 'Other' };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MAX_QTY = 99, MAX_NAME = 120, SHOW_NEXT = 3, ORDER_BY_WARN = 7;

  // ---- small helpers ----
  const num = v => (typeof v === 'number' && isFinite(v)) ? v : null;
  const toC = v => num(v) == null ? null : Math.round(v * 100);
  const $ = c => c / 100;                                  // cents -> dollars
  const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
  const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const key = s => clean(s).toLowerCase();
  const sumC = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
  const money0 = c => { const d = Math.round(Math.abs(c) / 100); return (c < 0 && d ? '-' : '') + '$' + d.toLocaleString('en-US'); };
  const money = c => (c < 0 ? '-' : '') + '$' + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: Math.abs(c) % 100 ? 2 : 0, maximumFractionDigits: 2 });

  // ---- dates (ISO yyyy-mm-dd, local, no time zones) ----
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const days = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);   // b - a in days
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;
  const dayName = s => `${MONTHS[Number(s.slice(5, 7)) - 1]} ${Number(s.slice(8, 10))}`;
  const defaultXmas = today => `${today.slice(0, 4)}-12-25`;
  const xmasOf = (state, today) => isDate(state.settings.xmas) ? state.settings.xmas : defaultXmas(today);
  /** the last day a delivery is still in time: the user's need-by day, else Christmas Eve */
  const needByOf = (state, today) => isDate(state.settings.needBy) ? state.settings.needBy : addDays(xmasOf(state, today), -1);
  /** the online order-by day: the user's choice, else Dec 15 of Christmas's year */
  const orderByOf = (state, today) => isDate(state.settings.orderBy) ? state.settings.orderBy : `${xmasOf(state, today).slice(0, 4)}-12-15`;

  // ---- one gift ----
  const qtyOf = g => { const q = num(g.qty); return q == null ? 1 : Math.max(1, Math.min(MAX_QTY, Math.floor(q))); };
  const typeOf = g => TYPES.includes(g.type) ? g.type : 'thing';
  const needsWrap = g => typeof g.wrap === 'boolean' ? g.wrap : typeOf(g) === 'thing';
  const isGot = g => g.stage !== 'idea';
  const isWrapped = g => g.stage === 'wrapped' || g.stage === 'given';
  /** the people a gift is for: `people` (joint) or the older single `person` */
  const peopleOf = g => Array.isArray(g.people) ? g.people : (g.person != null ? [g.person] : []);
  /** who it's for, among people who still exist (a deleted person's gift stays with the others) */
  const liveFor = (state, g) => { const ids = new Set(state.people.map(p => p.id)); return [...new Set(peopleOf(g))].filter(id => ids.has(id)); };
  /** cost in cents */
  function costC(g) {
    const q = qtyOf(g), est = toC(g.est);
    if (!isGot(g)) return est == null ? 0 : est * q;
    const paid = toC(g.paid) != null ? toC(g.paid) : (est == null ? 0 : est * q);
    return paid + (toC(g.extra) || 0);
  }
  const cost = g => $(costC(g));
  const hasPrice = g => isGot(g) ? (num(g.paid) != null || num(g.est) != null || num(g.extra) != null) : num(g.est) != null;
  /** this person's share of a gift in cents: split evenly, spare cents go to the first people listed */
  function shareC(state, g, pid) {
    const ids = liveFor(state, g), i = ids.indexOf(pid);
    if (i < 0) return 0;
    const c = costC(g), n = ids.length, base = Math.floor(c / n);
    return base + (i < c - base * n ? 1 : 0);
  }

  // ---- one person (sheet card) ----
  function person(state, p) {
    const gs = state.gifts.filter(g => liveFor(state, g).includes(p.id));
    const got = gs.filter(isGot), wrapped = gs.filter(isWrapped);
    const spentC = sumC(got, g => shareC(state, g, p.id));
    const plannedC = sumC(gs, g => shareC(state, g, p.id));
    const budgetC = toC(p.budget);
    const leftC = budgetC == null ? null : budgetC - spentC;
    const overC = budgetC != null && gs.some(hasPrice) && plannedC > budgetC ? plannedC - budgetC : 0;
    const n = gs.length, toBuy = n - got.length, toWrap = got.length - wrapped.length;
    const sheetStep = n === 0 ? 'add a gift' : toBuy > 0 ? `${toBuy} to buy` : toWrap > 0 ? `${toWrap} to wrap` : '✓ all set';
    // the app's step is finer than the sheet's: a gift on its way can't be wrapped yet; cards need no wrapping
    const onWay = gs.filter(g => g.stage === 'ordered').length;
    const wrapLeft = gs.filter(g => g.stage === 'here' && needsWrap(g)).length;
    const toGive = gs.filter(g => (g.stage === 'wrapped') || (g.stage === 'here' && !needsWrap(g))).length;
    const step = n === 0 ? { k: 'add', text: 'Add a gift idea' }
      : toBuy > 0 ? { k: 'buy', n: toBuy, text: `${toBuy} to buy` }
      : onWay > 0 ? { k: 'way', n: onWay, text: `${onWay} on the way` }
      : wrapLeft > 0 ? { k: 'wrap', n: wrapLeft, text: `${wrapLeft} to wrap` }
      : { k: 'done', text: 'All set' };
    return { p, gifts: gs, n, got: got.length, wrapped: wrapped.length, toBuy, toWrap, onWay, wrapLeft, toGive,
      spentC, plannedC, budgetC, leftC, overC,
      spent: $(spentC), planned: $(plannedC), budget: budgetC == null ? null : $(budgetC),
      left: leftC == null ? null : $(leftC), over: $(overC), sheetStep, step,
      planText: n === 0 || !gs.some(hasPrice) ? '' : `All gifts listed: ${money0(plannedC)}` + (budgetC != null && plannedC > budgetC ? `  ⚠ ${money0(plannedC - budgetC)} over budget` : '') };
  }

  function otherCost(c) {
    const budgetC = toC(c.budget) || 0, spentC = toC(c.spent);
    return { c, budgetC, spentC: spentC || 0, hasSpent: spentC != null, overUnderC: spentC == null ? null : budgetC - spentC,
      budget: $(budgetC), spent: $(spentC || 0), overUnder: spentC == null ? null : $(budgetC - spentC) };
  }

  // ---- the whole season (sheet dashboard) ----
  function totals(state, today) {
    const ps = state.people.map(p => person(state, p));
    const all = state.gifts.filter(g => liveFor(state, g).length > 0);      // each gift once
    const giftSpentC = sumC(all.filter(isGot), costC);
    const costs = state.costs.map(otherCost);
    const otherSpentC = sumC(costs, c => c.spentC), otherBudgetC = sumC(costs, c => c.budgetC);
    const totalC = toC(state.settings.total);
    const spentC = giftSpentC + otherSpentC;
    const leftC = (totalC || 0) - spentC;
    const assignedC = sumC(ps, x => x.budgetC) + otherBudgetC;
    const n = all.length, got = all.filter(isGot).length, wrapped = all.filter(isWrapped).length;
    const xmas = xmasOf(state, today), d = days(today, xmas);
    const peopleOver = ps.filter(x => x.leftC != null && x.leftC < 0).length;
    return {
      people: ps, costs, gifts: n, got, wrapped, toBuy: n - got, toWrap: got - wrapped,
      wrapLeft: all.filter(g => g.stage === 'here' && needsWrap(g)).length,
      onWay: all.filter(g => g.stage === 'ordered').length, here: all.filter(g => g.stage === 'here').length,
      given: all.filter(g => g.stage === 'given').length,
      totalC, spentC, giftSpentC, otherSpentC, otherBudgetC, leftC, assignedC,
      total: totalC == null ? null : $(totalC), spent: $(spentC), giftSpent: $(giftSpentC), otherSpent: $(otherSpentC),
      otherBudget: $(otherBudgetC), left: $(leftC), assigned: $(assignedC),
      used: totalC ? spentC / totalC : null,
      peopleOver, ideasOver: ps.filter(x => x.overC > 0).length,
      unassigned: totalC == null ? null : $(totalC - assignedC),
      assignedText: totalC == null ? '' : `${money0(assignedC)} assigned to people and other costs  ·  ` +
        (totalC - assignedC < 0 ? `${money0(assignedC - totalC)} over your total ⚠` : `${money0(totalC - assignedC)} unassigned`),
      leftText: leftC < 0 ? '⚠ over budget' : peopleOver === 0 ? 'to spend' : `${peopleOver} ${peopleOver === 1 ? 'person' : 'people'} over`,
      giftsText: n === 0 ? 'add gifts to cards' : n - got === 0 ? '✓ nothing left to buy' : `${n - got} still to buy`,
      allStep: n === 0 ? '' : n - got > 0 ? `${n - got} to buy` : got - wrapped > 0 ? `${got - wrapped} to wrap` : '✓ all set',
      xmas, daysLeft: d,
      countdown: d <= 0 ? 'Merry Christmas!' : `${d} ${d === 1 ? 'day' : 'days'} until Christmas`,
    };
  }

  // ---- money before you buy ----
  /** what buying `g` for `paid` (+ extra) does to each person's money. Nothing is changed. */
  function buyPreview(state, g, paid, extra) {
    const sim = { ...g, stage: isGot(g) ? g.stage : 'here', paid: num(paid) != null ? paid : g.paid, extra: num(extra) != null ? extra : g.extra };
    const after = { ...state, gifts: state.gifts.map(x => x.id === g.id ? sim : x) };
    if (!state.gifts.some(x => x.id === g.id)) after.gifts = after.gifts.concat([sim]);
    return {
      costC: costC(sim), cost: cost(sim),
      people: liveFor(state, sim).map(pid => {
        const p = state.people.find(x => x.id === pid), b = person(state, p), a = person(after, p);
        return { p, shareC: shareC(after, sim, pid), budgetC: b.budgetC, spentBeforeC: b.spentC, spentAfterC: a.spentC,
          leftBeforeC: b.leftC, leftAfterC: a.leftC, goesOver: a.leftC != null && a.leftC < 0 && b.leftC >= 0,
          text: b.budgetC == null ? `${clean(p.name)}: ${money(b.spentC)} spent → ${money(a.spentC)}`
            : `${clean(p.name)}: ${money(b.leftC)} left → ${money(a.leftC)} after this` };
      }),
    };
  }

  // ---- already got? ----
  const STOP = new Set(['a', 'an', 'the', 'of', 'for', 'and', 'with', 'set', 'gift', 'new', 'mini', 'pack', 'kit', 'some', 'pair', 'big', 'small']);
  const words = s => key(s).split(/[^a-z0-9]+/).filter(w => w && !STOP.has(w)).map(w => w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  /** two gift names look like the same thing: same words, one inside the other, or a shared word of 4+ letters */
  function alike(a, b) {
    const ka = words(a).join(' '), kb = words(b).join(' ');
    if (!ka || !kb) return false;
    if (ka === kb) return true;
    const [s, l] = ka.length <= kb.length ? [ka, kb] : [kb, ka];
    if (s.length >= 4 && (' ' + l + ' ').includes(' ' + s + ' ')) return true;
    const wa = new Set(words(a).filter(w => w.length >= 4));
    return words(b).some(w => w.length >= 4 && wa.has(w));
  }
  /** this person's gifts so far, newest stage first, with `alike` set for ones that look like `name` */
  function alreadyGot(state, pid, name, exceptId) {
    return state.gifts.filter(g => g.id !== exceptId && liveFor(state, g).includes(pid))
      .map(g => ({ g, alike: !!clean(name) && alike(g.name, name) }))
      .sort((a, b) => b.alike - a.alike || STAGES.indexOf(b.g.stage) - STAGES.indexOf(a.g.stage) || key(a.g.name).localeCompare(key(b.g.name)));
  }

  // ---- wish lists ----
  /** text typed or pasted, one wish per line -> clean names. Bullets, numbers and tick boxes are removed, blank lines
   *  dropped, repeats kept once, long lines cut. `already` = this person already has a gift that looks the same. */
  function parseWishList(text, state, pid) {
    const seen = new Set(), items = [];
    let skipped = 0;
    for (const raw of String(text == null ? '' : text).split(/\r?\n/)) {
      let s = clean(raw).replace(/^(\[[ xX✓]?\]|[-*•·–—>]+|\d{1,3}[.)])\s*/, '');
      s = clean(s);
      if (!s) continue;
      if (s.length > MAX_NAME) s = s.slice(0, MAX_NAME).trim();
      const k = key(s);
      if (seen.has(k)) { skipped++; continue; }
      seen.add(k);
      items.push({ name: s, already: !!(state && pid != null) && alreadyGot(state, pid, s).some(x => x.alike) });
    }
    return { items, skipped };
  }

  // ---- where is it? ----
  /** every word typed must appear in the gift's name, who it's for, its shop, hiding spot or notes */
  function search(state, q) {
    const ws = key(q).split(' ').filter(Boolean);
    if (!ws.length) return { gifts: [], people: [] };
    const nameOf = new Map(state.people.map(p => [p.id, clean(p.name)]));
    const gifts = state.gifts.filter(g => liveFor(state, g).length).map(g => {
      const who = liveFor(state, g).map(id => nameOf.get(id));
      return { g, who, hay: key([g.name, who.join(' '), g.store, g.spot, g.notes].join(' ')) };
    }).filter(x => ws.every(w => x.hay.includes(w))).map(({ g, who }) => ({ g, who, where: clean(g.spot) }));
    const people = state.people.filter(p => ws.every(w => key(p.name).includes(w)));
    return { gifts, people };
  }

  // ---- the shop list ----
  const ONLINE = /(amazon|etsy|ebay|temu|shein|wayfair|online|\.com\b|website|web\b)/i;
  const isOnline = g => typeof g.online === 'boolean' ? g.online : ONLINE.test(clean(g.store));
  /** every idea, grouped by shop (case and spaces ignored); "" = no shop yet */
  function shops(state) {
    const by = new Map(), P = new Map(state.people.map(p => [p.id, person(state, p)]));
    for (const g of state.gifts) {
      const who = liveFor(state, g);
      if (g.stage !== 'idea' || !who.length) continue;
      const k = key(g.store);
      if (!by.has(k)) by.set(k, { key: k, name: clean(g.store), online: isOnline(g), lines: [], estC: 0 });
      const s = by.get(k); s.lines.push({ g, who: who.map(id => P.get(id)) }); s.estC += costC(g);
    }
    const list = [...by.values()].map(s => ({ ...s, est: $(s.estC) }));
    const first = l => clean(l.who[0].p.name);
    list.forEach(s => s.lines.sort((a, b) => first(a).localeCompare(first(b)) || key(a.g.name).localeCompare(key(b.g.name))));
    return list.sort((a, b) => (a.key === '') - (b.key === '') || b.lines.length - a.lines.length || a.name.localeCompare(b.name));
  }

  // ---- orders ----
  /** gifts on the way: soonest first, no date last. late = past its date (delivery) / ready to collect (pickup);
   *  tooLate = a delivery expected after the need-by day */
  function arrivals(state, today) {
    const needBy = needByOf(state, today);
    return state.gifts.filter(g => g.stage === 'ordered' && liveFor(state, g).length).map(g => {
      const pickup = g.via === 'pickup', dated = isDate(g.due);
      return { g, pickup, daysTo: dated ? days(today, g.due) : null,
        late: dated && !pickup && g.due < today, ready: dated && pickup && g.due <= today,
        tooLate: dated && !pickup && g.due > needBy };
    }).sort((a, b) => (a.daysTo == null) - (b.daysTo == null) || (a.daysTo || 0) - (b.daysTo || 0) || key(a.g.name).localeCompare(key(b.g.name)));
  }

  /** wrapping night: everything here that needs wrapping, grouped by hiding spot (most first; not hidden yet last) */
  function wrapNight(state) {
    const by = new Map();
    for (const g of state.gifts) {
      if (g.stage !== 'here' || !needsWrap(g) || !liveFor(state, g).length) continue;
      const k = key(g.spot);
      if (!by.has(k)) by.set(k, { key: k, name: clean(g.spot), gifts: [] });
      by.get(k).gifts.push(g);
    }
    return [...by.values()].sort((a, b) => (a.key === '') - (b.key === '') || b.gifts.length - a.gifts.length || a.name.localeCompare(b.name));
  }

  /** hiding spots in use + remembered ones, most used first */
  function spots(state) {
    const n = new Map();
    for (const s of state.spots || []) if (clean(s)) n.set(key(s), { name: clean(s), n: 0 });
    for (const g of state.gifts) if (clean(g.spot) && isGot(g) && g.stage !== 'given') { const k = key(g.spot); if (!n.has(k)) n.set(k, { name: clean(g.spot), n: 0 }); n.get(k).n++; }
    return [...n.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  }

  /** keep it even: people in each named group side by side; spreads = most - least */
  function groups(state) {
    const by = new Map();
    for (const p of state.people) { const k = key(p.group); if (!k) continue; if (!by.has(k)) by.set(k, { key: k, name: clean(p.group), members: [] }); by.get(k).members.push(person(state, p)); }
    const spread = a => Math.max(...a) - Math.min(...a);
    return [...by.values()].map(gr => ({ ...gr,
      spreadC: spread(gr.members.map(m => m.spentC)), plannedSpreadC: spread(gr.members.map(m => m.plannedC)),
      giftSpread: spread(gr.members.map(m => m.n)),
    })).map(gr => ({ ...gr, spread: $(gr.spreadC), plannedSpread: $(gr.plannedSpreadC) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // ---- after Christmas (should-have) ----
  function returnsDue(state, today) {
    return state.gifts.filter(g => isGot(g) && isDate(g.returnBy) && g.stage !== 'given' && liveFor(state, g).length)
      .map(g => ({ g, daysTo: days(today, g.returnBy) }))
      .map(x => ({ ...x, past: x.daysTo < 0, soon: x.daysTo >= 0 && x.daysTo <= 7 }))
      .sort((a, b) => a.daysTo - b.daysTo || key(a.g.name).localeCompare(key(b.g.name)));
  }
  function thanks(state) {
    const r = state.received || [];
    return { list: [...r].sort((a, b) => (a.thanked === true) - (b.thanked === true) || clean(a.from).localeCompare(clean(b.from))),
      left: r.filter(x => !x.thanked).length, n: r.length };
  }

  // ---- opening the app: what do I do now? (SPEC §4) ----
  /** first-open checklist; null once people and a gift exist */
  function setup(state) {
    const steps = [
      { k: 'budget', text: 'Set your total budget', done: num(state.settings.total) != null },
      { k: 'people', text: 'Add the people you buy for', done: state.people.length > 0 },
      { k: 'idea', text: 'Add one gift idea', done: state.gifts.some(g => liveFor(state, g).length) },
    ];
    return steps[1].done && steps[2].done ? null : steps;
  }
  /** everything worth doing now, most urgent first. Show the first SHOW_NEXT; `all` is the full list. */
  function nextUp(state, today) {
    const t = totals(state, today), out = [];
    const who = g => liveFor(state, g).map(id => clean(state.people.find(p => p.id === id).name)).join(' & ');
    const xmas = t.xmas, after = today > xmas;
    const add = (pr, k, text, ids, extra) => out.push({ pr, k, text, ids: ids || [], ...(extra || {}) });
    if (!after) {
      for (const a of arrivals(state, today)) {
        const g = a.g;
        if (a.late) add(1, 'late', `${clean(g.name)} for ${who(g)} is ${plural(-a.daysTo, 'day')} late`, [g.id]);
        else if (a.ready) add(1, 'pickup', `Pick up ${clean(g.name)} for ${who(g)}${clean(g.store) ? ' at ' + clean(g.store) : ''}` + (a.daysTo < 0 ? ` (ready since ${dayName(g.due)})` : ''), [g.id]);
        else if (a.tooLate) add(2, 'tooLate', `${clean(g.name)} for ${who(g)} arrives ${dayName(g.due)}, after ${dayName(needByOf(state, today))}`, [g.id]);
      }
      const online = state.gifts.filter(g => g.stage === 'idea' && isOnline(g) && liveFor(state, g).length);
      const ob = orderByOf(state, today), dOb = days(today, ob);
      if (online.length && dOb <= ORDER_BY_WARN) {
        add(3, 'orderBy', dOb > 0 ? `Order ${plural(online.length, 'online gift')} by ${dayName(ob)} (${plural(dOb, 'day')})`
          : dOb === 0 ? `Order ${plural(online.length, 'online gift')} today`
          : `${plural(online.length, 'online gift')} not ordered, past ${dayName(ob)}: try store pickup or a local shop`, online.map(g => g.id));
      }
      const none = t.people.filter(x => x.n === 0);
      if (none.length) add(4, 'noIdea', none.length === 1 ? `${clean(none[0].p.name)} has no gift idea yet` : `${none.length} people have no gift idea yet`, none.map(x => x.p.id), { people: none.map(x => x.p.id) });
      const over = t.people.filter(x => x.overC > 0);
      if (over.length) add(5, 'over', over.length === 1 ? `${clean(over[0].p.name)}'s ideas are ${money(over[0].overC)} over budget` : `${over.length} people's ideas are over budget`, over.map(x => x.p.id), { people: over.map(x => x.p.id) });
      if (t.toBuy > 0) add(6, 'buy', `${plural(t.toBuy, 'gift')} to buy` + (t.daysLeft > 0 ? ` · ${plural(t.daysLeft, 'day')} left` : ''));
    }
    if (t.wrapLeft > 0) {
      const w = wrapNight(state), top = w.find(s => s.key);
      add(7, 'wrap', `${t.wrapLeft} to wrap` + (top ? ` (${top.gifts.length} in ${top.name.toLowerCase().startsWith('the ') ? '' : 'the '}${top.name})` : ''));
    }
    if (after) {
      const r = returnsDue(state, today).filter(x => !x.past);
      if (r.length) add(8, 'returns', `${plural(r.length, 'return')} due by ${dayName(r[r.length - 1].g.returnBy)}`, r.map(x => x.g.id));
      const th = thanks(state);
      if (th.left) add(8, 'thanks', `${plural(th.left, 'thank-you')} to write`);
    }
    out.sort((a, b) => a.pr - b.pr);
    const s = setup(state);
    return { setup: s, all: out, show: out.slice(0, SHOW_NEXT), more: Math.max(0, out.length - SHOW_NEXT),
      done: !s && out.length === 0 ? (after || t.daysLeft === 0 ? 'All done. Merry Christmas.' : 'All set. Merry Christmas.') : '' };
  }

  // ---- changing gifts (each returns new objects; the caller saves) ----
  function moveTo(g, stage, extra) {
    if (!STAGES.includes(stage)) throw new Error('unknown stage ' + stage);
    if (stage === 'wrapped' && !needsWrap(g)) throw new Error('this gift does not need wrapping');
    const out = { ...g, ...(extra || {}), stage };
    if (stage === 'idea') Object.assign(out, { paid: null, extra: null, due: null, via: null, spot: '', returnBy: null });
    if (stage !== 'ordered' && stage !== 'idea' && g.stage === 'ordered') out.arrived = true;
    return out;
  }
  /** the one-tap move from a stage */
  const nextStage = g => ({ idea: 'here', ordered: 'here', here: needsWrap(g) ? 'wrapped' : 'given', wrapped: 'given', given: 'given' })[g.stage];
  /** bought `n` of a gift's quantity: the bought part keeps the id, the rest stays an idea with a new id */
  function splitBuy(g, n, newId) {
    const q = qtyOf(g);
    if (!Number.isInteger(n) || n < 1 || n >= q) throw new Error(`buy between 1 and ${q - 1} of ${q}`);
    return [{ ...g, qty: n }, { ...g, id: newId, qty: q - n, stage: 'idea', paid: null, extra: null, due: null, via: null, spot: '' }];
  }
  /** quick budgets: a total split evenly in whole dollars where possible, cents kept exact */
  function splitEvenly(total, n) {
    const c = toC(total);
    if (c == null || !n) return [];
    const base = Math.floor(c / n / 100) * 100, rest = c - base * n;
    return Array.from({ length: n }, (_, i) => $(base + (i === 0 ? rest : 0)));
  }
  /** a gift typed in: names cleaned, quantity kept to 1–99, type known */
  function validGift(g) {
    const errs = [];
    if (!clean(g.name)) errs.push('name');
    if (g.qty != null && (!Number.isInteger(g.qty) || g.qty < 1 || g.qty > MAX_QTY)) errs.push('qty');
    for (const f of ['est', 'paid', 'extra']) if (g[f] != null && (num(g[f]) == null || g[f] < 0)) errs.push(f);
    if (!peopleOf(g).length) errs.push('people');
    if (g.type != null && !TYPES.includes(g.type)) errs.push('type');
    return errs;
  }

  // ---- next Christmas (should-have) ----
  function nextYear(state, today) {
    const year = Number(xmasOf(state, today).slice(0, 4));
    const history = (state.history || []).concat(state.gifts.filter(g => liveFor(state, g).length)
      .map(g => ({ people: liveFor(state, g), name: g.name, year, cost: isGot(g) ? cost(g) : null, got: isGot(g) })));
    const t = totals(state, today);
    return {
      ...state,
      settings: { ...state.settings, xmas: `${year + 1}-12-25`, needBy: null, orderBy: null },
      people: state.people.map(p => ({ ...p, sizesYear: p.sizesYear || year })),
      gifts: [], received: [],
      costs: state.costs.map(c => ({ ...c, spent: null })),
      history,
      archive: (state.archive || []).concat([{ year, spent: t.spent, giftSpent: t.giftSpent, otherSpent: t.otherSpent, gifts: t.gifts }]),
    };
  }
  const pastGifts = (state, pid) => (state.history || []).filter(h => (h.people || [h.person]).includes(pid) && h.got).sort((a, b) => b.year - a.year);

  /** plain text for a partner */
  function shareText(state, today) {
    const t = totals(state, today), lines = [`Christmas gifts: ${t.countdown}`, ''];
    for (const x of t.people) {
      lines.push(`${clean(x.p.name)}${x.leftC != null ? ` (${money(x.leftC)} left)` : ''}`);
      for (const g of x.gifts) lines.push(`  ${isGot(g) ? '☑' : '☐'} ${clean(g.name)}${qtyOf(g) > 1 ? ' ×' + qtyOf(g) : ''}${clean(g.store) ? ' · ' + clean(g.store) : ''} · ${STAGE_NAME[g.stage]}`);
    }
    return lines.join('\n');
  }

  const api = { STAGES, STAGE_NAME, TYPES, TYPE_NAME, SIZES, SIZE_NAME, MAX_QTY, SHOW_NEXT,
    r2, toC, clean, key, money, money0, iso, parse, days, addDays, isDate, dayName, defaultXmas, xmasOf, needByOf, orderByOf,
    qtyOf, typeOf, needsWrap, isGot, isWrapped, peopleOf, liveFor, costC, cost, hasPrice, shareC,
    person, otherCost, totals, buyPreview, alike, alreadyGot, parseWishList, search, isOnline, shops, arrivals, wrapNight,
    spots, groups, returnsDue, thanks, setup, nextUp, moveTo, nextStage, splitBuy, splitEvenly, validGift,
    nextYear, pastGifts, shareText };
  if (typeof module !== 'undefined') module.exports = api; else root.GTEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
