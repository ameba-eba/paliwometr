'use strict';
let autoCost,
  scanGeneration = 0,
  scanTimer,
  settingsChanged = false;
const fieldValue = (k) => $('#' + k).value.trim();
const readFields = () => Object.fromEntries(fields.map((k) => [k, fieldValue(k)]));
function saveDraft() {
  if (page !== 5) return;
  try {
    localStorage.setItem(draftKey, JSON.stringify({ editId, values: readFields(), autoCost }));
  } catch (e) {
    toast('Nie udało się zapisać szkicu.');
  }
}
function leaveEditor() {
  localStorage.removeItem(draftKey);
  go(previous);
  window.scrollTo(0, previousY);
}
function backApp() {
  if (modal.open) {
    modal.close();
    return true;
  }
  if (page === 5) {
    if (busy) {
      cancelScan();
      return true;
    }
    if (dirty) confirmAction('Odrzucić niezapisane zmiany?', leaveEditor, 'Odrzuć');
    else leaveEditor();
    return true;
  }
  if (page === 4 && settingsChanged) {
    confirmAction('Odrzucić zmiany ustawień?', () => go(0), 'Odrzuć');
    return true;
  }
  if (page !== 0) {
    go(0);
    return true;
  }
  return false;
}
function scanBox(k, title) {
  return `<div class="scan"><b>${title}</b><div class="grid">
 ${['Aparat', 'Galeria'].map((txt, i) => `<button type="button" data-pick="${k}${i}">${txt}</button><input id="${k}${i}" type="file" accept="image/*" ${i ? '' : 'capture="environment"'} data-kind="${k}">`).join('')}</div>
 <img hidden class="photo" id="img${k}" alt="${title}"><small role="status" id="msg${k}"></small></div>`;
}
function openEditor(id = null, draft = null) {
  const current = rows.find((r) => r.id === id);
  if (id && !current) {
    toast('Nie znaleziono wpisu.');
    return;
  }
  previous = page;
  previousY = window.scrollY;
  page = 5;
  editId = id;
  dirty = !!draft;
  nav.hidden = true;
  $('#status').hidden = true;
  const last = settings.reuse ? rows.at(-1) : null;
  const r = current || {
    date: localDate(new Date()),
    station: last?.station,
    address: last?.address,
    type: settings.type,
    fuel: settings.fuel,
  };
  const v = draft?.values || { ...r, day: r.date.slice(0, 10), time: r.date.slice(11, 16) };
  autoCost =
    draft?.autoCost ?? (settings.autoCost && (!current || Math.abs(r.cost - r.price * r.liters) < 0.0051));
  const decimal = 'inputmode="decimal" maxlength="14"';
  main.innerHTML = `<header class="editorTop"><button class="plain" data-action="back">‹ Wróć</button><h2>${id ? 'Edytuj tankowanie' : 'Nowe tankowanie'}</h2></header>
 <div id="editor">
 <div class="card scans"><div class="flex"><h2>Odczyt ze zdjęć</h2><small>Opcjonalnie</small></div>
 ${scanBox('odo', 'Licznik')}${scanBox('bill', 'Paragon')}
 <button class="plain" id="stop" data-action="stop" hidden>Przerwij odczyt</button>
 <details hidden id="raw"><summary>Tekst z paragonu</summary><pre></pre></details></div>
 <div class="grid">${input('day', 'Data', v.day, 'date')}${input('time', 'Godzina', v.time, 'time')}</div>
 ${input('km', 'Przebieg całkowity (km)', v.km, 'text', 'inputmode="numeric" maxlength="10"')}
 <small id="mileageTip"></small>
 <div class="grid">${select('type', 'Tankowanie', types, v.type)}${select('fuel', 'Paliwo', fuels, v.fuel)}</div>
 <small id="hint"></small>
 <div class="grid">${input('liters', 'Ilość (l)', v.liters, 'text', decimal)}${input('price', 'Cena (zł/l)', v.price, 'text', decimal)}</div>
 ${input('cost', 'Kwota za paliwo (zł)', v.cost, 'text', decimal)}
 <button class="plain" data-action="recalc">Oblicz kwotę z litrów i ceny</button>
 ${rows.length ? select('savedStation', 'Zapisane stacje', { '': 'Wybierz stację lub wpisz poniżej', ...stationOptions() }, stationKey(v)) : ''}
 ${input('station', 'Nazwa stacji', v.station, 'text', 'maxlength="160"')}
 ${input('address', 'Adres (opcjonalnie)', v.address, 'text', 'maxlength="220"')}
 ${input('note', 'Notatka (opcjonalnie)', v.note, 'text', 'maxlength="600"')}
 ${id ? '<button class="delete" data-action="delete">Usuń wpis</button>' : ''}
 <div class="saveBar"><small id="notice" role="alert"></small><button class="primary" data-action="save" id="save">${id ? 'Zapisz zmiany' : 'Zapisz tankowanie'}</button></div></div>`;
  $('#editor').oninput = (e) => {
    if (e.target.type === 'file') return;
    const k = e.target.id;
    dirty = true;
    $('#notice').textContent = '';
    e.target.removeAttribute('aria-invalid');
    if (k === 'savedStation' && e.target.value) {
      const match = rows.find((x) => stationKey(x) === e.target.value);
      if (match) {
        $('#station').value = match.station;
        $('#address').value = match.address;
      }
    }
    if ((k === 'station' || k === 'address') && $('#savedStation')) $('#savedStation').value = '';
    if (k === 'cost') autoCost = false;
    if ((k === 'price' || k === 'liters') && autoCost) calculate();
    showHint();
    saveDraft();
  };
  $('#editor').onchange = (e) => {
    if (e.target.type === 'file') recognize(e.target, e.target.dataset.kind);
  };
  showHint();
  window.scrollTo(0, 0);
  if (draft) toast('Przywrócono niezapisany formularz.');
}
function showHint() {
  $('#hint').textContent = {
    'Do pełna': '',
    Częściowe: 'Dolewka zostanie uwzględniona przy kolejnym pełnym baku.',
    'Nowa baza': 'Pełny bak po pominiętym tankowaniu rozpoczyna nowy pomiar.',
  }[fieldValue('type')];
  const stamp = fieldValue('day') + 'T' + fieldValue('time');
  const before = rows.filter((r) => r.id !== editId && r.date <= stamp).at(-1);
  $('#mileageTip').textContent = before ? 'Poprzedni stan · ' + fmt(before.km, 0) + ' km' : '';
}
function calculate() {
  const qty = numberValue(fieldValue('liters'), 3),
    price = numberValue(fieldValue('price'), 3);
  $('#cost').value =
    qty > 0 && price > 0 ? (Math.round((qty * price + 1e-8) * 100) / 100).toFixed(2).replace('.', ',') : '';
}
function entryError(k, message) {
  const el = $('#' + k);
  $('#notice').textContent = message;
  el.setAttribute('aria-invalid', 'true');
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'center' });
}
function saveEntry() {
  if (busy || page !== 5) return;
  const { day, time, ...r } = readFields();
  if (!time) return entryError('time', 'Uzupełnij godzinę tankowania.');
  r.date = day + 'T' + time;
  r.id = editId || uid();
  for (const k of ['km', 'liters', 'price', 'cost'])
    r[k] = numberValue(r[k], { km: 0, liters: 3, price: 3, cost: 2 }[k]);
  const err = validate(r);
  if (err) return entryError(...err);
  const next = rows.filter((x) => x.id !== editId);
  next.push(r);
  next.sort(byTime);
  const invalid = chronology(next);
  if (invalid) return entryError(...invalid);
  const warnings = [];
  const original = rows.find((x) => x.id === editId);
  const changedAmount = !original || ['price', 'liters', 'cost'].some((k) => r[k] !== original[k]);
  if (changedAmount && Math.abs(r.liters * r.price - r.cost) > 0.02)
    warnings.push(`Cena × litry daje ${fmt(r.liters * r.price)} zł. Podana kwota to ${fmt(r.cost)} zł.`);
  if (next.some((x) => x.id !== r.id && x.km === r.km))
    warnings.push('Inny wpis ma taki sam przebieg. Sprawdź, czy nie dodajesz duplikatu.');
  if (r.date > localDate(new Date())) warnings.push('Data tankowania jest w przyszłości.');
  const commit = () => {
    if (!persist({ ...data, rows: next })) return;
    const message = editId ? 'Zapisano zmiany' : 'Dodano tankowanie';
    leaveEditor();
    const outside = previous !== 0 && !main.querySelector('[data-edit="' + r.id + '"]');
    toast(message + (outside ? '. Wpis poza filtrami.' : '.'));
  };
  if (warnings.length) confirmAction(warnings.join(' ') + ' Zapisać wpis?', commit, 'Zapisz');
  else commit();
}
function removeEntry() {
  const index = rows.findIndex((r) => r.id === editId);
  if (index < 0) return;
  const r = rows[index];
  confirmAction(
    `Usunąć tankowanie z ${dateStr(r)} za ${fmt(r.cost)} zł? Spalanie zostanie przeliczone z pozostałych wpisów.`,
    () => {
      if (persist({ ...data, rows: rows.filter((x) => x.id !== editId) })) {
        leaveEditor();
        toast('Usunięto wpis.');
      }
    },
    'Usuń',
  );
}
function scanState(active) {
  busy = active;
  $('#stop').hidden = !active;
  main
    .querySelectorAll('#editor input,#editor select,#editor button:not(#stop)')
    .forEach((e) => (e.disabled = active));
  $('#save').textContent = active ? 'Trwa odczyt…' : editId ? 'Zapisz zmiany' : 'Zapisz tankowanie';
}
function cancelScan() {
  ++scanGeneration;
  clearTimeout(scanTimer);
  resetEngine();
  scanState(false);
  $('#notice').textContent = 'Odczyt przerwany. Możesz wpisać dane ręcznie.';
  main.querySelectorAll('.scan small').forEach((e) => {
    if (e.textContent.includes('Odczytuję')) e.textContent = 'Przerwano odczyt.';
  });
}
function applyReceipt(res) {
  $('#raw').hidden = false;
  $('#raw pre').textContent = res.text;
  const missing = [];
  const parsed = { ...res, day: res.date?.slice(0, 10), time: res.date?.slice(11, 16) };
  for (const [k, label] of Object.entries({
    day: 'datę',
    time: 'godzinę',
    station: 'stację',
    address: 'adres',
    fuel: 'paliwo',
    liters: 'litry',
    price: 'cenę',
    cost: 'kwotę',
  })) {
    if (!parsed[k]) {
      missing.push(label);
      continue;
    }
    if (k === 'day' && isNaN(Date.parse(parsed[k]))) {
      missing.push(label);
      continue;
    }
    const input = $('#' + k),
      old = input.value;
    input.value = parsed[k];
    if (!input.value) {
      input.value = old;
      missing.push(label);
    }
  }
  if (
    res.station &&
    !res.address &&
    !rows.some((r) => fold(r.station) === fold(res.station) && r.address === fieldValue('address'))
  )
    $('#address').value = '';
  if ($('#savedStation')) $('#savedStation').value = stationKey(readFields());
  if (res.cost) autoCost = !!res.estimated;
  return (
    (missing.length ? 'Sprawdź ' + missing.join(', ') + '. ' : '') +
    (res.estimated ? 'Kwotę wyliczono. ' : '') +
    'Porównaj wpis z paragonem.'
  );
}
async function recognize(input, kind) {
  const file = input.files[0];
  if (!file || busy) return;
  const generation = ++scanGeneration;
  const image = $('#img' + kind),
    msg = $('#msg' + kind);
  scanState(true);
  $('#notice').textContent = '';
  msg.textContent = 'Odczytuję zdjęcie…';
  msg.className = 'warn';
  const url = URL.createObjectURL(file);
  let bitmap;
  scanTimer = setTimeout(cancelScan, 60000);
  try {
    image.src = url;
    image.hidden = false;
    await image.decode();
    if (generation !== scanGeneration) return;
    const scale = Math.min(1, 2400 / Math.max(image.naturalWidth, image.naturalHeight));
    bitmap = await createImageBitmap(file, {
      imageOrientation: 'from-image',
      resizeWidth: Math.round(image.naturalWidth * scale),
      resizeHeight: Math.round(image.naturalHeight * scale),
    });
    if (generation !== scanGeneration) return;
    if (kind === 'odo') {
      const result =
        dash(bitmap) ||
        Number(
          ((
            await readText(canvasOf(bitmap, Math.min(1, 1650 / Math.max(bitmap.width, bitmap.height))))
          ).match(/\b\d{6}\b/) || [])[0],
        );
      if (generation !== scanGeneration) return;
      if (!result) throw Error();
      $('#km').value = result;
      msg.textContent = 'Odczytano ' + fmt(result, 0) + ' km. Sprawdź przebieg.';
    } else {
      const res = await receipt(bitmap);
      if (generation !== scanGeneration) return;
      msg.textContent = applyReceipt(res);
    }
    dirty = true;
    showHint();
    saveDraft();
  } catch (e) {
    if (generation === scanGeneration) {
      msg.textContent = 'Nie udało się odczytać danych. Spróbuj ponownie lub wpisz je ręcznie.';
      resetEngine();
    }
  } finally {
    bitmap?.close();
    URL.revokeObjectURL(url);
    input.value = '';
    if (generation === scanGeneration) {
      clearTimeout(scanTimer);
      scanState(false);
    }
  }
}
