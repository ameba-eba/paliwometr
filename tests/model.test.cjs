const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadModel() {
  const values = new Map();
  const context = vm.createContext({
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  });
  for (const file of ['seed.js', 'model.js', 'ocr.js']) {
    const source = fs.readFileSync(path.join(__dirname, '../app/src/main/assets', file), 'utf8');
    vm.runInContext(source, context, { filename: file });
  }
  return context;
}

function row(day, km, liters, price, type = 'Do pełna') {
  return {
    id: 'demo-' + day, date: '2025-02-0' + day + 'T09:00', km, liters, price,
    cost: liters * price, fuel: 'Pb95', type, station: 'Stacja A', address: 'Łąkowa 1', note: '',
  };
}

const model = loadModel();
const data = [row(1, 10000, 25, 6), row(2, 10100, 10, 5, 'Częściowe'), row(3, 10400, 20, 6)];

test('Nowa instalacja i migracja starej listy tylko raz', () => {
  assert.equal(loadModel().readData().rows.length, 0);
  const old = loadModel();
  old.localStorage.setItem('paliwometr-1', JSON.stringify(data));
  assert.equal(old.readData().rows.length, 3);
  old.localStorage.setItem('paliwometr-1', '[]');
  assert.equal(old.readData().rows.length, 3);
});

test('Pełny bak otwiera cykl, dolewka nie zamyka pomiaru', () => {
  assert.equal(model.cycles(data.slice(0, 2)).length, 0);
  const [result] = model.cycles(data);
  assert.equal(result.km, 400);
  assert.equal(result.liters, 30);
  assert.equal(result.rate, 7.5);
  assert.equal(result.per, 42.5);
});

test('Nowa baza pomija niekompletny odcinek', () => {
  const start = {...data[2], type: 'Nowa baza'};
  const result = model.cycles([...data.slice(0, 2), start, row(4, 10500, 6, 6)]);
  assert.equal(result.length, 1);
  assert.equal(result[0].rate, 6);
});

test('Brak dystansu nie powoduje dzielenia przez zero w cyklu', () => {
  assert.equal(model.cycles([data[0], row(2, 10000, 4, 6)]).length, 0);
});

test('Liczby w polskim formacie i ograniczenia precyzji', () => {
  assert.equal(model.numberValue('1 234,567', 3), 1234.567);
  assert.equal(model.numberValue('2.34', 2), 2.34);
  for (const s of ['-2', '', '1,234', '1e3', '2zł']) assert.ok(Number.isNaN(model.numberValue(s, 2)));
  assert.equal(model.validate({...data[0], cost: 0})[0], 'cost');
  assert.equal(model.validate({...data[0], date: '2025-02-29T10:00'})[0], 'day');
});

test('Powtórzony pomiar i malejący licznik są blokowane', () => {
  assert.equal(model.chronology(data), undefined);
  assert.ok(model.chronology([data[0], data[0]]));
  assert.ok(model.chronology([data[0], row(2, 9800, 5, 6)]));
});

test('Filtry łączą słowa, daty i wartości graniczne', () => {
  const results = model.matches(data, {
    period: 'manual', start: '2025-02-02', end: '2025-02-03',
    search: 'LAKOWA stacja', priceMin: '5,0', priceMax: '5', type: 'Częściowe',
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, data[1].id);
  assert.throws(() => model.matches(data, {costMin: '15', costMax: '10'}));
  assert.throws(() => model.matches(data, {period: 'manual', start:'2025-02-04', end:'2025-02-01'}));
});

test('Poprzedni miesiąc uwzględnia rok przestępny i zmianę roku', () => {
  assert.equal(model.dateRange({period:'previous'}, new Date(2024, 2, 1))[1], '2024-02-29');
  assert.equal(model.dateRange({period:'previous'}, new Date(2025, 0, 1))[0], '2024-12-01');
});

test('Ranking uwzględnia adres i waży ceny litrami', () => {
  const other = {...row(4, 10500, 5, 4), address:'Łąkowa 2'};
  const result = model.ranking([...data, other], 'price');
  assert.equal(result.length, 2);
  assert.equal(result[0].price, 4);
  assert.equal(result[1].price, 320 / 55);
  assert.equal(model.ranking([...data, other], 'visits')[0].n, 3);
});

test('Kopia jest sortowana i weryfikowana przed zapisem', () => {
  const backup = {...loadModel().readData(), rows:[...data].reverse()};
  assert.equal(model.parseData(JSON.stringify(backup)).rows[0].id, data[0].id);
  assert.throws(() => model.parseData(JSON.stringify({...backup, format:'obcy'})));
  assert.throws(() => model.parseData(JSON.stringify({...backup, rows:[data[0], data[0]]})));
});

test('Paragon z przecinkiem, dodatkową pozycją i datą', () => {
  const r = model.parseReceipt('STACJA PALIW A\nPB95 20,000 x 6,00 120,00\nKAWA 8,00\n03-02-2025 09:00');
  assert.equal(r.liters, 20);
  assert.equal(r.cost, 120);
  assert.equal(r.date, data[2].date);
  assert.equal(r.fuel, 'Pb95');
});

test('Brak wydrukowanej kwoty oznacza estymację', () => {
  const r = model.parseReceipt('DIESEL 10.00 * 5.80');
  assert.equal(r.estimated, true);
  assert.equal(r.cost, 58);
  assert.equal(r.fuel, 'ON');
});
