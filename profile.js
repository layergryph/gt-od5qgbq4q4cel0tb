/* LayerGryph Christmas Gift Tracker: people profiles, the note reader and groups (draft B, owner idea 2026-12-01).
 * Pure: no DOM. Sits beside engine.js (which the Excel tests prove) and never changes the money maths.
 *
 *   parseNote(text, state, pid?) -> { pid, who, changes:[...], unknown:bool }
 *       "Titus says his favorite color is blue"   -> fact  color = "Blue"
 *       "shoe size is 10" / "wears a size M"       -> size  shoes = "10" / tops = "M"
 *       "loves dinosaurs and Lego"                 -> like  "Dinosaurs", "Lego"
 *       "is allergic to nuts" / "hates socks"      -> dislike
 *       "wants a skateboard" / "asked for a bike"  -> want  (becomes a gift idea marked "asked for")
 *   applyNote(state, parsed, text, today, newId) -> new state (profile updated, ideas added, note kept in the person's log)
 *   groupList(state) -> [{ key, name, members:[p], costs:[c] }]  (from people's group + costs tied to a group)
 *   groupMoney(state, gkey) -> { budgetC, spentC, costBudgetC, costSpentC }
 */
(function (root) {
  'use strict';
  const E = root.GTEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const key = s => clean(s).toLowerCase();
  const cap = s => { s = clean(s); return s ? s[0].toUpperCase() + s.slice(1) : s; };

  // favourites we know by name (anything else, "favorite X is Y", is kept under its own label)
  const FACTS = { color: 'Favourite colour', food: 'Favourite food', drink: 'Favourite drink', treat: 'Favourite treat',
    shop: 'Favourite shop', brand: 'Favourite brand', team: 'Favourite team', sport: 'Favourite sport', book: 'Favourite book',
    author: 'Favourite author', show: 'Favourite show', movie: 'Favourite movie', band: 'Favourite band', music: 'Favourite music',
    animal: 'Favourite animal', game: 'Favourite game', character: 'Favourite character', scent: 'Favourite scent', flower: 'Favourite flower', toy: 'Favourite toy' };
  const FACT_ALIAS = { colour: 'color', colors: 'color', colours: 'color', snack: 'treat', candy: 'treat', sweet: 'treat', sweets: 'treat', store: 'shop',
    tv: 'show', 'tv show': 'show', series: 'show', film: 'movie', singer: 'band', artist: 'band', smell: 'scent', perfume: 'scent', 'video game': 'game', meal: 'food', dinner: 'food' };
  const factKey = w => { const k = key(w).replace(/\s+/g, ' '); return FACT_ALIAS[k] || k; };
  const factLabel = k => FACTS[k] || 'Favourite ' + k;

  const SIZE_WORD = { shoe: 'shoes', shoes: 'shoes', sneaker: 'shoes', sneakers: 'shoes', boot: 'shoes', boots: 'shoes', foot: 'shoes',
    shirt: 'tops', shirts: 'tops', top: 'tops', tops: 'tops', 't-shirt': 'tops', tshirt: 'tops', hoodie: 'tops', sweater: 'tops', jumper: 'tops', pajama: 'tops', pajamas: 'tops', pyjamas: 'tops',
    pant: 'bottoms', pants: 'bottoms', jeans: 'bottoms', trousers: 'bottoms', bottoms: 'bottoms', shorts: 'bottoms', leggings: 'bottoms',
    dress: 'dress', dresses: 'dress', coat: 'coat', jacket: 'coat', ring: 'other', hat: 'other', glove: 'other', gloves: 'other', sock: 'other', socks: 'other', bra: 'other' };
  const SIZE_VAL = "(?:size\\s+)?([a-z0-9./½\\-]+(?:\\s?(?:x|/)\\s?[0-9]+)?(?:\\s(?:wide|tall|petite|toddler|youth|kids|women's|men's|t))?)";
  const PRON = "(?:he|she|they|him|her|them|his|hers|their|theirs|i|me|my)";

  // split a note into short clauses: sentences, then "and/but" only where a new verb starts
  function clauses(text) {
    return String(text || '').split(/[!?;\n]+|\.(?!\d)|,\s*(?=(?:and\s+)?(?:he|she|they|his|her|their)\b)|\s+and\s+(?=(?:he|she|they|his|her|their)\b)|,?\s+but\s+/i).map(s => clean(s).replace(/[,:\s]+$/, '')).filter(Boolean);
  }
  function listOf(s) {   // "dinosaurs, Lego and art" -> 3 items
    return clean(s).replace(/^(?:a|an|the|some)\s+/i, '').split(/\s*,\s*|\s+and\s+|\s*&\s*/i).map(x => clean(x).replace(/^(?:a|an|the|some)\s+/i, '').replace(/\s+(?:anymore|any more|now|lately|these days|right now|at the moment|too|as well|please)$/i, '').replace(/[\s"'”’,]+$/,'')).filter(x => x && x.length <= 60);
  }

  // "favorite color is blue, shoe size is 3 and she wants skates": a comma or "and" starts a new statement only when
  // the next piece makes sense on its own; otherwise it's part of a list ("loves dinosaurs, Lego and art").
  function splitMore(cl) {
    const parts = cl.split(/\s*,\s*|\s+and\s+/i).filter(Boolean);
    if (parts.length < 2) return [cl];
    const out = []; let cur = parts[0];
    for (let i = 1; i < parts.length; i++) {
      const glue = cl.slice(cl.indexOf(parts[i - 1]) + parts[i - 1].length).match(/^\s*(,|and)\s*/i);
      if (readClause(parts[i]).length && readClause(cur).length) { out.push(cur); cur = parts[i]; }
      else cur += (glue && /and/i.test(glue[1]) ? ' and ' : ', ') + parts[i];
    }
    out.push(cur); return out;
  }

  // who is the note about? a name at the start ("Titus says", "Grandma Rose said", "Titus's favorite ...")
  function findPerson(text, state) {
    const t = key(text);
    const cands = state.people.map(p => ({ p, full: key(p.name), first: key(p.name).split(' ').filter(w => !/^(mr|mrs|ms|dr|aunt|uncle|grandma|grandpa|coach)\.?$/.test(w))[0] || key(p.name) }));
    for (const c of cands.sort((a, b) => b.full.length - a.full.length)) if (t.startsWith(c.full)) return { p: c.p, len: c.full.length };
    for (const c of cands) if (c.first && new RegExp('^' + c.first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?:'s|’s|'|’|\\b)").test(t)) return { p: c.p, len: c.first.length };
    return null;
  }
  // a name at the start that isn't on the list yet ("Titus' shoe size 10.5", "Maya says ..."), so the app can offer to add them
  function guessName(text) {
    const m = clean(text).match(/^([A-Za-z][A-Za-z.-]{1,20}(?:\s[A-Z][A-Za-z.-]{1,20})?)(?:'s|’s|'|’|\s+(?=(?:says|said|mentioned|told|wants|loves|likes|wears|needs|asked|hates|doesn't|doesnt)\b)|\s*:\s)/);
    if (!m) return null;
    const n = m[1];
    if (SIZE_WORD[key(n)] || FACTS[key(n)] || FACT_ALIAS[key(n)]) return null;   // "pants: 32x30", "color: blue"
    if (/^(he|she|they|his|her|their|i|my|we|our|you|your|it|this|that|someone|somebody|everyone|favorite|favourite|fav|shoe|shoes|size|no|also|so)$/i.test(n.split(' ')[0])) return null;
    return n.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
  }
  // known favourites, longest first, for "favorite color blue" (no "is")
  const FACT_WORDS = [...Object.keys(FACTS), ...Object.keys(FACT_ALIAS)].sort((a, b) => b.length - a.length);

  function readClause(cl) {
    let s = clean(cl)
      .replace(/^(?:also|oh|and|so|apparently|btw|plus)\s*,?\s+/i, '')
      .replace(/^(?:says|said|mentioned|told me|told us|thinks|tells me)\s+(?:that\s+)?/i, '')
      .replace(new RegExp('^' + PRON + "(?:'s|’s)?\\s+", 'i'), m => /^(his|her|their|my)\s/i.test(m) ? '' : m.replace(new RegExp('^' + PRON + '\\s+', 'i'), ''))
      .replace(/^(?:'s|’s)\s+/i, '');
    s = s.replace(/^(?:is|'s)\s+(?=(?:really\s+)?(?:into|obsessed|allergic|crazy|mad|big))/i, 'is ');
    // time words don't change the meaning: "she now wears shoe size 3", "shoe size is now 3", "currently takes a medium"
    s = s.replace(/^(?:now|currently|still|actually|usually)\s+/i, '').replace(/(^|\s)(is|are|in|wears|takes)\s+(?:now|currently|still|actually)\s+/i, '$1$2 ');
    const out = [];
    let m;
    // favourite X is Y  /  X is her favourite
    if ((m = s.match(/^(?:new\s+)?fav(?:ou?rite|e)?\s+([a-z][a-z \-]{0,24}?)\s+(?:is|are|=|:)\s+(?:now\s+)?(.+)$/i))) { out.push({ kind: 'fact', key: factKey(m[1]), value: cap(m[2].replace(/^(?:a|an|the)\s+/i, '')) }); return out; }
    if ((m = s.match(/^(.+?)\s+(?:is|are)\s+(?:his|her|their|my)\s+(?:new\s+)?fav(?:ou?rite|e)?\s+([a-z][a-z \-]{0,24})$/i))) { out.push({ kind: 'fact', key: factKey(m[2]), value: cap(m[1].replace(/^(?:a|an|the)\s+/i, '')) }); return out; }
    if ((m = s.match(/^(?:new\s+)?fav(?:ou?rite|e)?\s+(.+)$/i))) {   // "favorite color blue", "fav snack - takis"
      const rest = m[1], w = FACT_WORDS.find(k => key(rest).startsWith(k + ' ') || key(rest).startsWith(k + ':') || key(rest).startsWith(k + ' -'));
      if (w) { const v = clean(rest.slice(w.length).replace(/^\s*(?:[:=\-–]|is|are)?\s*/i, '')); if (v) { out.push({ kind: 'fact', key: factKey(w), value: cap(v.replace(/^(?:a|an|the)\s+/i, '')) }); return out; } }
    }
    // sizes
    if ((m = s.match(new RegExp('^(?:wears\\s+(?:a\\s+)?|is\\s+(?:a\\s+)?|takes\\s+(?:a\\s+)?)?([a-z\\-]+)\\s+size\\s*(?:(?:is|in|of|=|:|-)\\s*(?:a\\s+)?)?' + SIZE_VAL + '$', 'i'))) && SIZE_WORD[key(m[1])]) { out.push({ kind: 'size', key: SIZE_WORD[key(m[1])], value: m[2].toUpperCase().length <= 3 ? m[2].toUpperCase() : cap(m[2]) }); return out; }
    if ((m = s.match(new RegExp('^(?:wears|takes|is|needs)\\s+(?:a\\s+)?(?:size\\s+)?' + SIZE_VAL + '\\s+(?:in\\s+)?([a-z\\-]+)$', 'i'))) && SIZE_WORD[key(m[2])]) { out.push({ kind: 'size', key: SIZE_WORD[key(m[2])], value: m[1].length <= 3 ? m[1].toUpperCase() : cap(m[1]) }); return out; }
    if ((m = s.match(new RegExp('^size\\s+' + SIZE_VAL + '\\s+(?:in\\s+|for\\s+)?([a-z\\-]+)$', 'i'))) && SIZE_WORD[key(m[2])]) { out.push({ kind: 'size', key: SIZE_WORD[key(m[2])], value: m[1].length <= 3 ? m[1].toUpperCase() : cap(m[1]) }); return out; }
    if ((m = s.match(/^([a-z\-]+)(?:\s*[:=–-]\s*|\s+(?:(?:are|is|in)\s+)?)(?:a\s+)?(?:size\s+)?([a-z0-9./½\-]+(?:\s?(?:x|\/)\s?[0-9]+)?(?:\s(?:wide|narrow|tall|petite|toddler|youth|kids|w|t))?)$/i)) && SIZE_WORD[key(m[1])] && /\d|^(?:xx?s|s|m|l|xx?l|small|medium|large)$/i.test(m[2])) { out.push({ kind: 'size', key: SIZE_WORD[key(m[1])], value: m[2].length <= 3 ? m[2].toUpperCase() : cap(m[2]) }); return out; }
    if ((m = s.match(/^(?:wears|is)\s+(?:a\s+)?(?:size\s+)?(xx?s|s|m|l|xx?l|xxxl|small|medium|large|x-large|extra large)$/i))) { out.push({ kind: 'size', key: 'tops', value: m[1].length <= 4 ? m[1].toUpperCase() : cap(m[1]) }); return out; }
    // wants / asked for
    if ((m = s.match(/^(?:really\s+|still\s+)?(?:wants|want|asked for|asks for|is asking for|wishes for|is hoping for|hopes for|would love|'d love|needs a new|needs new|needs|has been asking for|keeps asking for|is begging for|begged for)\s+(?:a\s+new\s+|new\s+)?(.+)$/i))) { listOf(m[1]).forEach(v => out.push({ kind: 'want', value: cap(v) })); return out; }
    // dislikes
    if ((m = s.match(/^(?:doesn't|does not|don't|dont|doesnt)\s+(?:like|want|eat|wear)\s+(?:any\s+)?(.+)$/i)) || (m = s.match(/^(?:hates|dislikes|can't stand|cannot stand|is allergic to|is not into|isn't into|is over|is done with|can't have|cannot have|can't eat)\s+(.+)$/i))) { listOf(m[1]).forEach(v => out.push({ kind: 'dislike', value: cap(v) })); return out; }
    if ((m = s.match(/^no\s+(.+?)(?:\s+please)?$/i))) { listOf(m[1]).forEach(v => out.push({ kind: 'dislike', value: cap(v) })); return out; }
    // likes
    if ((m = s.match(/^(?:really\s+|totally\s+|now\s+)?(?:likes|loves|love|like|adores|is into|is really into|is obsessed with|is crazy about|is mad about|is big into|is a big fan of|is a fan of|enjoys|collects|is learning|is learning to|plays|started|has gotten into|got into|can't stop talking about)\s+(.+)$/i))) { listOf(m[1]).forEach(v => out.push({ kind: 'like', value: cap(v) })); return out; }
    return out;
  }

  function parseNote(text, state, pid, force) {   // force: the person was picked by hand, so names in the text do not move it
    let t = clean(text), who = pid ? state.people.find(p => p.id === pid) : null;
    if (!t) return { pid: who ? who.id : null, who, changes: [], unknown: !who };
    const f = findPerson(t, state);
    const newName = f ? null : guessName(t);
    if (f) { if (!(force && who)) who = f.p; t = clean(t.slice(f.len)); }   // a name in the note wins over the page it was typed on
    else if (newName) { if (!(force && who)) who = null; t = clean(t.slice(t.toLowerCase().indexOf(newName.toLowerCase()) + newName.length)); }
    t = t.replace(/^(?:'s|’s|'|’|:|,|–|-)\s*/, '');
    if (!f && !newName) t = t.replace(/^[A-Z][\w'’.-]*(?:\s[A-Z][\w'’.-]*)?\s+(?=(?:says|said|mentioned|told)\b)/, '');   // "Someone says ..." with no match
    const changes = [];
    for (const cl of clauses(t).flatMap(splitMore)) for (const c of readClause(cl)) {
      if (c.kind === 'fact') c.label = factLabel(c.key);
      if (c.kind === 'size') c.label = (E ? E.SIZE_NAME[c.key] : c.key) + ' size';
      if (!changes.some(x => x.kind === c.kind && key(x.key || '') === key(c.key || '') && key(x.value) === key(c.value))) changes.push(c);
    }
    // a later fact or size of the same kind wins (one value per field)
    const last = {}; changes.forEach((c, i) => { if (c.kind === 'fact' || c.kind === 'size') last[c.kind + ':' + c.key] = i; });
    const kept = changes.filter((c, i) => !(c.kind === 'fact' || c.kind === 'size') || last[c.kind + ':' + c.key] === i);
    if (who && E) kept.forEach(c => { if (c.kind === 'want') { const hit = E.alreadyGot(state, who.id, c.value).find(x => x.alike); c.already = hit ? hit.g.name : null; } });
    return { pid: who ? who.id : null, who, changes: kept, unknown: !who, named: !!f || !!newName, newName: force && who ? null : newName };
  }

  // short sentence for the preview / the log: "Favourite colour → Blue"
  function describe(c) {
    if (c.kind === 'fact' || c.kind === 'size') return `${c.label} → ${c.value}`;
    if (c.kind === 'like') return `Likes: ${c.value}`;
    if (c.kind === 'dislike') return `Not: ${c.value}`;
    if (c.kind === 'want') return c.already ? `Wants ${c.value} (already on the list)` : `New idea: ${c.value} (asked for)`;
    return '';
  }

  const likesOf = p => Array.isArray(p.likesList) ? p.likesList : clean(p.likes).split(/\s*,\s*/).filter(Boolean);
  const merge = (list, add) => { const out = list.slice(); for (const v of add) if (!out.some(x => key(x) === key(v))) out.push(v); return out; };

  function applyNote(state, parsed, text, today, newId) {
    const pid = parsed.pid; if (!pid) return state;
    const ch = parsed.changes;
    const people = state.people.map(p => {
      if (p.id !== pid) return p;
      const facts = { ...(p.facts || {}) }, sizes = { ...(p.sizes || {}) };
      ch.filter(c => c.kind === 'fact').forEach(c => { facts[c.key] = c.value; });
      ch.filter(c => c.kind === 'size').forEach(c => { sizes[c.key] = c.value; });
      let likes = likesOf(p), dislikes = Array.isArray(p.dislikes) ? p.dislikes.slice() : [];
      const dis = ch.filter(c => c.kind === 'dislike').map(c => c.value);
      likes = merge(likes.filter(l => !dis.some(d => key(d) === key(l))), ch.filter(c => c.kind === 'like').map(c => c.value));
      dislikes = merge(dislikes.filter(d => !likes.some(l => key(l) === key(d))), dis);
      const notes = [{ id: newId(), date: today, text: clean(text), did: ch.map(describe) }, ...(p.notes || [])].slice(0, 200);
      return { ...p, facts, sizes, likes: likes.join(', '), dislikes, notes };
    });
    const ideas = ch.filter(c => c.kind === 'want' && !c.already).map(c => ({ id: newId(), people: [pid], name: c.value, qty: 1, type: 'thing', est: null, paid: null, extra: null, store: '', stage: 'idea', spot: '', via: null, due: null, asked: true, occasion: 'christmas', fromNote: true }));
    return { ...state, people, gifts: [...state.gifts, ...ideas] };
  }

  // ---- groups ----
  function groupList(state) {
    const by = new Map();
    const add = (name) => { const k = key(name); if (!k) return null; if (!by.has(k)) by.set(k, { key: k, name: clean(name), members: [], costs: [] }); return by.get(k); };
    for (const p of state.people) { const g = add(p.group); if (g) g.members.push(p); }
    for (const c of state.costs || []) { const g = add(c.group); if (g) g.costs.push(c); }
    return [...by.values()].sort((a, b) => b.members.length - a.members.length || a.name.localeCompare(b.name));
  }
  function groupMoney(state, gkey) {
    const g = groupList(state).find(x => x.key === key(gkey)); if (!g || !E) return null;
    const ms = g.members.map(p => E.person(state, p)), cs = g.costs.map(E.otherCost);
    const giftBudgetC = ms.reduce((t, x) => t + (x.budgetC || 0), 0), giftSpentC = ms.reduce((t, x) => t + x.spentC, 0);
    const costBudgetC = cs.reduce((t, x) => t + x.budgetC, 0), costSpentC = cs.reduce((t, x) => t + x.spentC, 0);
    return { group: g, members: ms, costs: cs, giftBudgetC, giftSpentC, costBudgetC, costSpentC, budgetC: giftBudgetC + costBudgetC, spentC: giftSpentC + costSpentC };
  }

  const api = { FACTS, factLabel, parseNote, applyNote, describe, likesOf, groupList, groupMoney, clauses };
  if (typeof module !== 'undefined') module.exports = api; else root.GTProfile = api;
})(typeof window !== 'undefined' ? window : globalThis);
