/* LayerGryph Christmas Gift Tracker storage: the shared store (lib/lg-store.js).
 * NEVER change `db` after release: buyers' data lives under 'layergryph-gift-tracker'. */
(function (root) {
  'use strict';
  const S = root.LGStore.create({
    db: 'layergryph-gift-tracker',
    app: 'LayerGryph Christmas Gift Tracker',
    blank: () => ({ version: 1, settings: {}, people: [], gifts: [], costs: [], spots: [], received: [], history: [] }),
    validate: s => Array.isArray(s.people) && Array.isArray(s.gifts) && Array.isArray(s.costs),
  });
  // CSV of every gift, for Excel or Google Sheets
  S.giftsCsv = (state, E) => S.csv([['For', 'Gift', 'Qty', 'Type', 'Stage', 'Price each', 'Paid', 'Extra', 'Cost', 'Shop', 'Hiding spot', 'Expected']]
    .concat(state.gifts.filter(g => E.liveFor(state, g).length).map(g => [
      E.liveFor(state, g).map(id => state.people.find(p => p.id === id).name).join(' & '), g.name, E.qtyOf(g), E.TYPE_NAME[E.typeOf(g)],
      E.STAGE_NAME[g.stage], g.est == null ? '' : g.est, g.paid == null ? '' : g.paid, g.extra == null ? '' : g.extra, E.cost(g),
      g.store || '', g.spot || '', g.due || ''])));
  root.GTStore = S;
})(window);
