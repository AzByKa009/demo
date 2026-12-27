export const rate = (hall, wd, h, guests = 1) => {
  h %= 24; const day = (p, d) => p.days.includes(d);
  const ok = p => { if (p.from == null) return day(p, wd); const to = p.to % 24 || 24; return p.from < to ? day(p, wd) && h >= p.from && h < to : (h >= p.from && day(p, wd)) || (h < to && day(p, (wd + 6) % 7)); };
  const f = hall.prices.filter(ok), g = f.filter(p => p.guestsTo && guests <= p.guestsTo).sort((a, b) => a.guestsTo - b.guestsTo)[0];
  return g ?? f.filter(p => p.guestsTo).at(-1) ?? f.find(p => p.from != null) ?? f[0] ?? hall.prices.reduce((a, b) => b.price > a.price ? b : a);
};
