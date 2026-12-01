/* The example family ("Try it with an example family"). Dates are relative to today, so the demo always has a late
 * order, a pickup ready, things to wrap and an order-by day coming up. Design target: 8 people, ~15 gifts (FOUNDATION §5). */
(function (root) {
  'use strict';
  root.GT_DEMO = function (today, E) {
    const d = n => E.addDays(today, n);
    const people = [
      { id: 'emma', name: 'Emma', budget: 150, group: 'Kids', sizes: { tops: 'Kids 8', shoes: 'Youth 2' }, likes: 'Horses, Lego Friends, art',
        facts: { color: 'Purple', animal: 'Horses', show: 'Bluey' }, dislikes: ['Slime'],
        notes: [{ id: 'n1', date: d(-3), text: 'Emma says her favorite color is purple now and she loves horses. No more slime!', did: ['Favourite colour → Purple', 'Likes: Horses', 'Not: Slime'] }] },
      { id: 'jack', name: 'Jack', budget: 150, group: 'Kids', sizes: { tops: 'Kids 6', shoes: 'Kids 12' }, likes: 'Dinosaurs, Hot Wheels',
        facts: { color: 'Green', dinosaur: 'T-rex' },
        notes: [{ id: 'n2', date: d(-6), text: "Jack's favorite dinosaur is the T-rex, he wears size 6 in tops", did: ['Favourite dinosaur → T-rex', 'Tops size → 6'] }] },
      { id: 'sam', name: 'Sam', budget: 120, group: '', sizes: { tops: 'M', bottoms: '32x30', shoes: '10' }, likes: 'Coffee, hiking, vinyl',
        facts: { band: 'Fleetwood Mac', drink: 'Pour-over coffee' },
        notes: [{ id: 'n3', date: d(-1), text: 'Sam mentioned his favorite band is Fleetwood Mac', did: ['Favourite band → Fleetwood Mac'] }] },
      { id: 'rose', name: 'Grandma Rose', budget: 60, group: 'Grandparents', sizes: { tops: 'L' }, likes: 'Gardening, puzzles', facts: { flower: 'Hydrangeas' } },
      { id: 'joe', name: 'Grandpa Joe', budget: 60, group: 'Grandparents', sizes: { tops: 'XL' }, likes: 'Fishing, history books' },
      { id: 'lisa', name: 'Aunt Lisa', budget: 40, group: '', sizes: {}, likes: 'Candles, tea' },
      { id: 'patel', name: 'Mrs. Patel', budget: 25, group: '', sizes: {}, likes: "Emma's teacher" },
      { id: 'davis', name: 'Coach Davis', budget: null, group: '', sizes: {}, likes: "Jack's soccer coach" },
    ];
    const G = (id, people, name, o) => ({ id, people, name, qty: 1, type: 'thing', est: null, paid: null, extra: null, store: '', stage: 'idea', spot: '', via: null, due: null, asked: false, occasion: 'christmas', ...o });
    const gifts = [
      G('g1', ['emma'], 'Lego Friends Horse Stable', { est: 60, store: 'Target', stage: 'here', paid: 54.99, spot: 'Closet top shelf', asked: true }),
      G('g2', ['emma'], 'Art set with easel', { est: 45, store: 'Amazon', stage: 'ordered', via: 'ship', due: d(-2), paid: 42.5, extra: 3.4 }),
      G('g3', ['emma'], 'Horse riding lesson', { type: 'experience', est: 40, store: 'Willow Farm', asked: true }),
      G('g4', ['jack'], 'Dino dig kit', { est: 25, store: 'Target', stage: 'wrapped', paid: 24.99, spot: 'Closet top shelf', asked: true }),
      G('g5', ['jack'], 'Hot Wheels track', { est: 50, store: 'Walmart', stage: 'ordered', via: 'pickup', due: d(0), paid: 47.97 }),
      G('g6', ['jack'], 'Dinosaur pajamas', { est: 18, store: 'Target', qty: 2 }),
      G('g7', ['sam'], 'Pour-over coffee set', { est: 65, store: 'Amazon', stage: 'here', paid: 69, spot: 'Garage cabinet' }),
      G('g8', ['sam'], 'Trail map print', { est: 35, store: 'Etsy' }),
      G('g9', ['rose', 'joe'], 'Family photo calendar', { est: 30, store: 'Shutterfly', stage: 'ordered', via: 'ship', due: d(6), paid: 32, extra: 6.99 }),
      G('g10', ['rose'], 'Seed starter kit', { est: 28, store: 'Garden centre', stage: 'here', paid: 26, spot: 'Garage cabinet' }),
      G('g11', ['joe'], 'WWII history book', { est: 22, store: 'Local bookstore' }),
      G('g12', ['lisa'], 'Tea sampler', { est: 20, store: 'Amazon' }),
      G('g13', ['lisa'], 'Soy candles', { est: 8, qty: 3, store: 'Target', stage: 'here', paid: 24, spot: 'Under our bed' }),
      G('g14', ['patel'], 'Coffee shop gift card', { type: 'card', est: 25, store: 'Starbucks', stage: 'here', paid: 25 }),
    ];
    return {
      version: 1,
      settings: { total: 900, xmas: `${today.slice(0, 4)}-12-25`, theme: 'auto', onboarded: true, demo: true },
      people, gifts,
      costs: [
        { id: 'c1', name: 'Christmas dinner', budget: 150, spent: null, group: 'Grandparents' },
        { id: 'c2', name: 'Wrapping & cards', budget: 40, spent: 18.5 },
        { id: 'c3', name: 'Stocking stuffers', budget: 60, spent: 22 },
      ],
      spots: ['Closet top shelf', 'Garage cabinet', 'Under our bed', 'Car trunk'],
      received: [], history: [],
    };
  };
})(window);
