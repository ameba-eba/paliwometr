'use strict';
const defaults = {
  car: 'Citroën C-Elysée 1.2 PureTech · 2018',
  fuel: 'Pb95',
  type: 'Do pełna',
  reuse: false,
  period: '',
  font: '100',
  autoCost: true,
};
const fuels = ['Pb95', 'Pb98', 'ON', 'LPG', 'Inne'];
const types = ['Do pełna', 'Częściowe', 'Nowa baza'];
const periods = {
  '': 'Cały okres',
  week: 'Ostatnie 7 dni',
  month: 'Ten miesiąc',
  previous: 'Poprzedni miesiąc',
  days30: 'Ostatnie 30 dni',
  days90: 'Ostatnie 90 dni',
  year: 'Ten rok',
  days365: 'Ostatnie 365 dni',
  manual: 'Własny zakres',
};
const fields = ['day', 'time', 'km', 'station', 'address', 'fuel', 'type', 'liters', 'price', 'cost', 'note'];
const fmt = (n, d = 2) =>
  Number.isFinite(n)
    ? n.toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d })
    : '—';
const localDate = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const dateStr = (r) => r.date.slice(0, 10).split('-').reverse().join('.');
const sum = (list, k) => list.reduce((v, r) => v + r[k], 0);
const fold = (s) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/\s+/g, ' ');
const stationKey = (r) => JSON.stringify([fold(r.station), fold(r.address)]);
const byTime = (a, b) => a.date.localeCompare(b.date) || a.km - b.km;
const uid = () => crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
const shiftDay = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
function dateRange(f, now = new Date()) {
  const toDay = (d) => localDate(d).slice(0, 10);
  if (!f.period) return ['', ''];
  if (f.period === 'manual') return [f.start || '', f.end || ''];
  const month = new Date(now.getFullYear(), now.getMonth(), 1, 12);
  if (f.period === 'previous')
    return [toDay(new Date(now.getFullYear(), now.getMonth() - 1, 1, 12)), toDay(shiftDay(month, -1))];
  if (f.period === 'month') return [toDay(month), toDay(now)];
  if (f.period === 'year') return [now.getFullYear() + '-01-01', toDay(now)];
  return [toDay(shiftDay(now, 1 - { week: 7, days30: 30, days90: 90, days365: 365 }[f.period])), toDay(now)];
}
function cycles(data) {
  let base = null,
    liters = 0,
    cost = 0,
    out = [];
  for (const r of data) {
    liters += r.liters;
    cost += r.cost;
    if (r.type === 'Częściowe') continue;
    if (base && r.type === 'Do pełna' && r.km > base.km) {
      let km = r.km - base.km;
      out.push({ km, liters, cost, rate: (100 * liters) / km, per: (100 * cost) / km, id: r.id });
    }
    base = r;
    liters = 0;
    cost = 0;
  }
  return out;
}
function numberValue(value, places) {
  const s = String(value)
    .trim()
    .replace(/[\s\u00a0]/g, '')
    .replace(',', '.');
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) || (s.split('.')[1] || '').length > places) return NaN;
  return Number(s);
}
function validate(r) {
  if (
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(r.date) ||
    isNaN(Date.parse(r.date + 'Z')) ||
    new Date(r.date + 'Z').toISOString().slice(0, 16) !== r.date
  )
    return ['day', 'Podaj prawidłową datę i godzinę.'];
  if (!Number.isSafeInteger(r.km) || r.km < 0 || r.km > 9999999)
    return ['km', 'Wpisz przebieg w pełnych kilometrach.'];
  if (!r.station?.trim()) return ['station', 'Wpisz nazwę stacji lub wybierz ją z listy.'];
  if (!fuels.includes(r.fuel) || !types.includes(r.type))
    return ['fuel', 'Wybierz paliwo i rodzaj tankowania.'];
  for (let [k, label, places] of [
    ['liters', 'ilość paliwa', 3],
    ['price', 'cenę litra', 3],
    ['cost', 'kwotę za paliwo', 2],
  ]) {
    if (!(Number.isFinite(r[k]) && r[k] > 0 && r[k] < 10000000 && Number.isFinite(numberValue(r[k], places))))
      return [k, `Sprawdź ${label}. Wpisz liczbę większą od zera, do ${places} miejsc po przecinku.`];
  }
}
function chronology(list) {
  for (let i = 1; i < list.length; i++) {
    const prev = list[i - 1],
      r = list[i];
    if (prev.date === r.date && prev.km === r.km)
      return ['km', 'Wpis z tą datą, godziną i przebiegiem już istnieje. Otwórz go w historii.'];
    if (prev.km > r.km)
      return [
        'km',
        `Przebieg maleje z ${fmt(prev.km, 0)} km (${dateStr(prev)}) do ${fmt(r.km, 0)} km (${dateStr(r)}). Sprawdź datę i stan licznika.`,
      ];
  }
}
function parseData(text) {
  const raw = JSON.parse(text);
  if (!raw || raw.format !== 'Paliwometr-1' || !Array.isArray(raw.rows) || !raw.settings)
    throw Error('To nie jest kopia Paliwometru 1.1.');
  const settings = { ...defaults };
  for (const k of Object.keys(defaults)) {
    if (typeof raw.settings[k] !== typeof defaults[k]) throw Error('Uszkodzone ustawienia.');
    settings[k] = raw.settings[k];
  }
  if (
    !settings.car.trim() ||
    settings.car.length > 90 ||
    !fuels.includes(settings.fuel) ||
    !types.slice(0, 2).includes(settings.type) ||
    !Object.hasOwn(periods, settings.period) ||
    settings.period === 'manual' ||
    !['100', '112', '125'].includes(settings.font)
  )
    throw Error('Nieprawidłowe ustawienia.');
  const ids = new Set();
  const rows = raw.rows
    .map((r, i) => {
      if (
        !r ||
        !['date', 'id', 'station', 'address', 'note', 'fuel', 'type'].every(
          (k) => typeof r[k] === 'string' && r[k].length <= 600,
        ) ||
        !/^[a-zA-Z0-9-]{1,80}$/.test(r.id) ||
        ids.has(r.id) ||
        validate(r)
      )
        throw Error('Błąd danych we wpisie nr ' + (i + 1) + '.');
      ids.add(r.id);
      return Object.fromEntries(['id', 'date', ...fields.slice(2)].map((k) => [k, r[k]]));
    })
    .sort(byTime);
  const err = chronology(rows);
  if (err) throw Error(err[1]);
  return { rows, settings, format: 'Paliwometr-1' };
}
const storageKey = 'paliwometr.data.v1',
  draftKey = 'paliwometr.draft';
function readData() {
  const text = localStorage.getItem(storageKey);
  if (text !== null) return parseData(text);
  const migrated = JSON.parse(localStorage.getItem('paliwometr-1') || 'null') ?? seed;
  const data = parseData(
    JSON.stringify({
      format: 'Paliwometr-1',
      settings: defaults,
      rows: migrated.map((r, i) => ({ ...r, id: 'start-' + i, note: r.note || '' })),
    }),
  );
  localStorage.setItem(storageKey, JSON.stringify(data));
  return data;
}
const filterFields = [
  ['price', 'Cena (zł/l)', 3],
  ['cost', 'Kwota (zł)', 2],
  ['liters', 'Ilość (l)', 3],
  ['km', 'Przebieg (km)', 0],
];
function matches(list, f, now = new Date()) {
  let [start, end] = dateRange(f, now);
  if (start && end && start > end) throw Error('Data początkowa jest późniejsza niż końcowa.');
  const limits = filterFields.map(([key, label, places]) => {
    const min = f[key + 'Min'] ? numberValue(f[key + 'Min'], places) : 0;
    const max = f[key + 'Max'] ? numberValue(f[key + 'Max'], places) : Infinity;
    if (isNaN(min) || isNaN(max) || min > max) throw Error('Sprawdź zakres pola „' + label + '”.');
    return [key, min, max];
  });
  const terms = fold(f.search).split(' ').filter(Boolean);
  return list.filter((r) => {
    const d = r.date.slice(0, 10);
    if (
      d < start ||
      (end && d > end) ||
      (f.station && stationKey(r) !== f.station) ||
      (f.type && r.type !== f.type) ||
      (f.fuel && r.fuel !== f.fuel)
    )
      return false;
    const desc = fold([r.station, r.address, r.note, r.km, r.fuel, dateStr(r), r.date].join(' '));
    return (
      terms.every((t) => desc.includes(t)) && limits.every(([k, min, max]) => r[k] >= min && r[k] <= max)
    );
  });
}
function ranking(data, mode) {
  const groups = new Map();
  for (const r of data) {
    const key = stationKey(r),
      g = groups.get(key) || { station: r.station, address: r.address, n: 0, liters: 0, cost: 0 };
    g.n++;
    g.liters += r.liters;
    g.cost += r.cost;
    g.price = g.cost / g.liters;
    g.last = r.date;
    groups.set(key, g);
  }
  const sorts = {
    visits: (a, b) => b.n - a.n,
    liters: (a, b) => b.liters - a.liters,
    price: (a, b) => a.price - b.price,
    cost: (a, b) => b.cost - a.cost,
    last: (a, b) => b.last.localeCompare(a.last),
  };
  return [...groups.values()].sort((a, b) => sorts[mode](a, b) || a.station.localeCompare(b.station, 'pl'));
}
