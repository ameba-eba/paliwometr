const icons = [
  'M3 10L12 3L21 10V21H15V14H9V21H3Z',
  'M3 5H21M3 12H21M3 19H16',
  'M3 3V21H22M6 15L11 9L15 12L21 5',
  'M4 21V5Q4 3 6 3H13Q15 3 15 5V21M2 21H17M4 11H15M15 13Q18 12 18 16V17Q18 20 21 18V8L18 5',
  'M4 6H20M4 12H20M4 18H20M9 4V8M15 10V14M8 16V20',
  'M4 20L5 15L17 3L21 7L9 19L4 20ZM14 6L18 10',
  'M3 5H21M6 12H18M9 19H15',
];
const icon = (i) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[i]}"/></svg>`;

const $ = (q) => document.querySelector(q),
  main = $('main'),
  nav = $('nav'),
  modal = $('#modal');
const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const stat = (label, val) => `<div class="card"><small>${label}</small><b class="big">${val}</b></div>`;
const title = (name, sub, extra = '') =>
  `<header><div><h1>${name}</h1><small>${esc(sub)}</small></div>${extra}</header>`;
const options = (values, current) =>
  Object.entries(Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values)
    .map(
      ([v, label]) => `<option value="${esc(v)}" ${current === v ? 'selected' : ''}>${esc(label)}</option>`,
    )
    .join('');
const select = (key, label, values, current) =>
  `<label>${label}<select id="${key}">${options(values, current)}</select></label>`;
const input = (key, label, value = '', type = 'text', extra = '') =>
  `<label>${label}<input id="${key}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const addBtn = `<button data-action="add" class="primary">＋ Dodaj tankowanie</button>`;
const tabs = ['Start', 'Historia', 'Ceny', 'Stacje', 'Ustawienia'];
let data,
  rows,
  settings,
  filters,
  page = 0,
  editId = null,
  previous = 0,
  previousY = 0,
  busy = false;
let sort = 'recent',
  rankSort = 'price',
  timer,
  dirty = false,
  chartMode = 'each';
function toast(message) {
  const el = $('#status');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 3200);
}
function confirmAction(msg, action, label = 'Potwierdź') {
  modal.querySelector('p').textContent = msg;
  $('#yes').textContent = label;
  $('#yes').onclick = () => {
    modal.close();
    action();
  };
  modal.showModal();
}
function useData(state) {
  data = state;
  rows = data.rows;
  settings = data.settings;
  document.documentElement.style.fontSize = settings.font + '%';
}
function persist(next) {
  try {
    const verified = parseData(JSON.stringify(next));
    localStorage.setItem(storageKey, JSON.stringify(verified));
    useData(verified);
    return true;
  } catch (e) {
    toast(
      e.name === 'QuotaExceededError'
        ? 'Brak miejsca na zapis. Utwórz kopię danych.'
        : 'Zapis nie powiódł się. ' + e.message,
    );
    return false;
  }
}
function start() {
  try {
    useData(readData());
    filters = { period: settings.period };
    go(0);
  } catch (e) {
    main.innerHTML =
      '<h2>Nie udało się odczytać danych</h2><p class="copy">Zapis został wstrzymany. Spróbuj ponownie lub przywróć kopię.</p><button data-action="retry">Ponów</button> <button data-action="import">Wczytaj kopię</button>';
    nav.hidden = true;
  }
}
function go(i) {
  page = i;
  nav.hidden = false;
  dirty = false;
  nav.innerHTML = tabs
    .map((t, j) => `<button data-tab="${j}" class="${i === j ? 'active' : ''}">${icon(j)}${t}</button>`)
    .join('');
  if (i === 0) home();
  else if (i === 4) preferences();
  else browse();
  window.scrollTo(0, 0);
}
function list(entries) {
  const measured = new Map(cycles(rows).map((c) => [c.id, c]));
  return (
    entries
      .map((r) => {
        const c = measured.get(r.id);
        return `<button type="button" class="row" data-edit="${r.id}">
   <div><small>${dateStr(r)} · ${r.date.slice(11)} · ${fmt(r.km, 0)} km</small>
   <b>${esc(r.station)}</b>${r.address && page !== 0 ? `<small>${esc(r.address)}</small>` : ''}
   <small>${esc(r.fuel)} · ${fmt(r.liters, 3)} l · ${r.type}</small>
   ${c ? `<small class="green">${fmt(c.km, 0)} km · ${fmt(c.rate)} l/100 km</small>` : ''}
   ${r.note ? `<small>${esc(r.note)}</small>` : ''}</div>
   <div><b>${fmt(r.cost)} zł</b><small>${fmt(r.price, r.price === +r.price.toFixed(2) ? 2 : 3)} zł/l</small><span class="edit">${icon(5)} Edytuj</span></div></button>`;
      })
      .join('') || '<p class="copy">Dodaj pierwsze tankowanie.</p>'
  );
}
function home() {
  const c = cycles(rows),
    km = sum(c, 'km'),
    rate = (100 * sum(c, 'liters')) / km,
    last = rows.at(-1),
    liters = sum(rows, 'liters'),
    cost = sum(rows, 'cost');
  const ticks = Array.from(
    { length: 51 },
    (_, i) =>
      `<path transform="rotate(${i * 3.6 - 90} 130 130)" d="M130 9V${i % 5 === 0 ? 26 : 19}" stroke="${i < Math.round((rate / 15) * 50) ? '#c0fb79' : '#383e36'}" stroke-width="3.1" stroke-linecap="round"/>`,
  ).join('');
  main.innerHTML =
    title(
      'Paliwometr',
      settings.car,
      `<button data-tab="4" class="badge" aria-label="Ustawienia">${icon(4)}</button>`,
    ) +
    `<div class="card hero"><small>Średnie spalanie</small><div class="meter"><svg viewBox="0 0 260 140">${ticks}</svg><div><strong>${fmt(rate)}</strong><small>l/100 km</small></div></div><small>${km ? 'Dystans pomiaru · ' + fmt(km, 0) + ' km' : 'Potrzebne dwa pełne tankowania'}</small><div class="flex"><div><small>Przebieg</small><b>${last ? fmt(last.km, 0) : '—'} km</b></div><div><small>Koszt 100 km</small><b>${fmt((sum(c, 'cost') * 100) / km)} zł</b></div></div></div>
 ${addBtn}
 <div class="flex section"><h2>Ostatnie tankowania</h2><button class="plain" data-tab="1">Historia ›</button></div>${list(rows.slice(-2).reverse())}
 <h2 class="section">Od początku rejestru</h2><div class="grid">${stat('Wydatki', fmt(cost) + ' zł') + stat('Zakupione paliwo', fmt(liters) + ' l') + stat('Śr. cena litra', fmt(cost / liters) + ' zł') + stat('Tankowania', rows.length) + stat('Najniższe spalanie', fmt(Math.min(...c.map((x) => x.rate))) + ' l/100 km') + stat('Najwyższe spalanie', fmt(Math.max(...c.map((x) => x.rate))) + ' l/100 km') + stat('Śr. koszt tankowania', fmt(cost / rows.length) + ' zł') + stat('Śr. ilość paliwa', fmt(liters / rows.length) + ' l')}</div><p class="copy">Spalanie i koszt przejazdu uwzględniają tankowania częściowe między pełnymi bakami.</p>`;
}
function stationOptions() {
  return Object.fromEntries(
    [
      ...new Map(
        rows.map((r) => [stationKey(r), [r.station, r.address].filter(Boolean).join(' · ')]),
      ).entries(),
    ].sort((a, b) => a[1].localeCompare(b[1], 'pl')),
  );
}
const sorts = {
  recent: 'Od najnowszych',
  old: 'Od najstarszych',
  cheap: 'Najtańszy litr',
  expensive: 'Najdroższy litr',
  cost: 'Najwyższa kwota',
  liters: 'Najwięcej litrów',
  km: 'Największy przebieg',
};
const rankModes = {
  price: 'Najniższa średnia cena',
  visits: 'Najwięcej wizyt',
  liters: 'Najwięcej litrów',
  cost: 'Największe wydatki',
  last: 'Ostatnio odwiedzane',
};
function browse() {
  const names = ['', 'Historia', 'Ceny paliwa', 'Ranking stacji'];
  const f = filters;
  const stations = stationOptions();
  if (f.station && !stations[f.station]) f.station = '';
  main.innerHTML =
    title(
      names[page],
      ['', 'Rejestr tankowań', 'Ceny z paragonów w zł/l', 'Na podstawie Twoich zakupów'][page],
      page === 1 ? '<button class="badge" data-action="add" aria-label="Dodaj tankowanie">＋</button>' : '',
    ) +
    `
 <div id="filterbox">
 <input id="search" type="search" value="${esc(f.search)}" placeholder="Stacja, adres, przebieg, notatka…" aria-label="Szukaj">
 <div class="grid">${select('period', 'Okres', periods, f.period)}${select('fuel', 'Paliwo', { '': 'Wszystkie', ...Object.fromEntries(fuels.map((v) => [v, v])) }, f.fuel)}</div>
 <div id="dates" class="grid" ${f.period === 'manual' ? '' : 'hidden'}>${input('start', 'Od', f.start, 'date')}${input('end', 'Do', f.end, 'date')}</div>
 <details id="more"><summary>${icon(6)} Więcej filtrów <span id="count"></span></summary>
 ${select('station', 'Stacja i adres', { '': 'Wszystkie stacje', ...stations }, f.station)}
 ${select('type', 'Rodzaj tankowania', { '': 'Dowolny', ...Object.fromEntries(types.map((v) => [v, v])) }, f.type)}
 ${filterFields.map(([k, label]) => `<div class="grid">${input(k + 'Min', label + ' od', f[k + 'Min'], 'text', 'inputmode="decimal"')}${input(k + 'Max', label + ' do', f[k + 'Max'], 'text', 'inputmode="decimal"')}</div>`).join('')}
 </details></div>
 <div class="flex sorting">${page === 1 ? select('sort', 'Kolejność', sorts, sort) : page === 3 ? select('rankSort', 'Ranking według', rankModes, rankSort) : select('chartMode', 'Widok wykresu', { each: 'Każde tankowanie', monthly: 'Średnie miesięczne' }, chartMode)}<button class="plain" data-action="clear">Wyczyść filtry</button></div>
 <div id="tags"></div><section></section>`;
  $('#filterbox').oninput = (e) => {
    f[e.target.id] = e.target.value;
    $('#dates').hidden = f.period !== 'manual';
    results();
  };
  $('.sorting select').onchange = (e) => {
    if (page === 1) sort = e.target.value;
    else if (page === 3) rankSort = e.target.value;
    else chartMode = e.target.value;
    results();
  };
  results();
}
function results() {
  const f = filters,
    section = $('section');
  const tags = [stationOptions()[f.station], f.type];
  for (const [k, label] of filterFields) {
    const min = f[k + 'Min'],
      max = f[k + 'Max'];
    if (min || max) tags.push(label + ' ' + (min || '0') + ' – ' + (max || '∞'));
  }
  const active = tags.filter(Boolean);
  $('#count').textContent = active.length ? '(' + active.length + ')' : '';
  $('#tags').innerHTML = active.map((t) => `<span class="chip">${esc(t)}</span>`).join('');
  let entries;
  try {
    entries = matches(rows, f);
  } catch (e) {
    section.innerHTML = `<p class="warn">${esc(e.message)}</p>`;
    return;
  }
  if (!entries.length) {
    section.innerHTML = '<p class="section muted">Brak tankowań dla wybranych filtrów.</p>';
    return;
  }
  section.innerHTML = `<div class="flex section"><small>Tankowania: ${entries.length} · ${fmt(sum(entries, 'liters'))} l</small><b>${fmt(sum(entries, 'cost'))} zł</b></div>`;
  if (page === 1) {
    const compare = {
      recent: (a, b) => byTime(b, a),
      old: byTime,
      cheap: (a, b) => a.price - b.price,
      expensive: (a, b) => b.price - a.price,
      cost: (a, b) => b.cost - a.cost,
      liters: (a, b) => b.liters - a.liters,
      km: (a, b) => b.km - a.km,
    };
    section.innerHTML += list(entries.sort(compare[sort]));
  } else if (page === 2) chart(entries, section);
  else {
    const ranked = ranking(entries, rankSort);
    section.innerHTML +=
      ranked
        .map(
          (a, i) =>
            `<button class="card rankcard" data-station="${esc(stationKey(a))}"><div class="flex"><div><span class="rank">${i + 1}.</span><b>${esc(a.station)}</b><small>${esc(a.address)}</small></div><b class="green">${fmt(a.price)} zł/l</b></div><div class="flex section"><small>Wizyty: ${a.n}</small><small>${fmt(a.liters)} l</small><small>${fmt(a.cost)} zł</small></div></button>`,
        )
        .join('') +
      '<p class="copy">Cena to suma wydatków podzielona przez liczbę litrów. Dotknij stacji, aby zobaczyć jej historię cen.</p>';
  }
}
function chart(entries, section) {
  let data = entries,
    monthly = chartMode === 'monthly';
  if (monthly) {
    const months = new Map();
    for (const r of entries) {
      const month = r.date.slice(0, 7),
        m = months.get(month) || { date: month + '-01T12:00', liters: 0, cost: 0 };
      m.liters += r.liters;
      m.cost += r.cost;
      m.price = m.cost / m.liters;
      months.set(month, m);
    }
    data = [...months.values()];
  }
  const label = (r) => (monthly ? r.date.slice(5, 7) + '.' + r.date.slice(0, 4) : dateStr(r));
  const values = data.map((r) => r.price),
    low = Math.min(...values),
    high = Math.max(...values),
    margin = Math.max(0.06, (high - low) * 0.15);
  const dates = data.map((r) => +new Date(r.date + 'Z')),
    span = dates.at(-1) - dates[0];
  const points = data.map((r, i) => [
    span ? 47 + (244 * (dates[i] - dates[0])) / span : 169,
    15 + (134 * (high + margin - r.price)) / (high - low + 2 * margin),
  ]);
  const grid = Array.from(
    { length: 5 },
    (_, i) =>
      `<path d="M43 ${15 + i * 33.5}h253" stroke="#313438"/><text x="0" y="${19 + i * 33.5}">${fmt(high + margin - ((high - low + margin * 2) * i) / 4)}</text>`,
  ).join('');
  section.innerHTML += `<div class="card"><div class="flex"><h2>${monthly ? 'Średnia za litr' : 'Cena za litr'}</h2><span class="chip">Śr. ${fmt(sum(entries, 'cost') / sum(entries, 'liters'))} zł</span></div>
 <svg class="chart" viewBox="0 0 307 185" font-size="12" fill="#a8adaf">${grid}<polyline fill="none" stroke="#c0fb79" stroke-width="2.5" points="${points.map((p) => p.join(',')).join(' ')}"/>${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#c0fb79" stroke="#121412"/>`).join('')}<text x="42" y="173">${label(data[0])}</text>${span ? `<text x="298" y="173" text-anchor="end">${label(data.at(-1))}</text>` : ''}</svg>
 <div id="point"></div></div><div class="grid">${stat('Minimum', fmt(low) + ' zł') + stat('Maksimum', fmt(high) + ' zł')}</div>${list(entries.slice().reverse())}`;
  const show = (i) =>
    ($('#point').textContent =
      label(data[i]) +
      ' · ' +
      (monthly ? fmt(data[i].liters) + ' l' : data[i].station) +
      ' · ' +
      fmt(data[i].price) +
      ' zł/l');
  show(data.length - 1);
  $('.chart').onclick = (e) => {
    const box = e.currentTarget.getBoundingClientRect(),
      x = ((e.clientX - box.left) * 307) / box.width,
      y = ((e.clientY - box.top) * 185) / box.height;
    const distance = ([px, py]) => Math.hypot(px - x, py - y);
    show(points.reduce((best, p, i) => (distance(p) < distance(points[best]) ? i : best), 0));
  };
}
