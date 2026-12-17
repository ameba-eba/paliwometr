'use strict';
function preferences() {
  settingsChanged = false;
  const { manual, ...ranges } = periods;
  const toggle = (id, text) =>
    `<label class="toggle"><input id="${id}" type="checkbox" ${settings[id] ? 'checked' : ''}>${text}</label>`;
  main.innerHTML =
    title('Ustawienia', 'Paliwometr 1.1 · dane na urządzeniu') +
    `<div id="prefs">
 ${input('car', 'Nazwa samochodu', settings.car, 'text', 'maxlength="90"')}
 <div class="grid">${select('defaultFuel', 'Domyślne paliwo', fuels, settings.fuel)}${select('defaultType', 'Tankowanie', types.slice(0, 2), settings.type)}</div>
 ${toggle('reuse', 'Podpowiadaj ostatnią stację i adres')}
 ${toggle('autoCost', 'Wyliczaj kwotę z litrów i ceny')}
 ${select('periodDefault', 'Początkowy okres filtrowania', ranges, settings.period)}
 ${select('font', 'Wielkość tekstu', { 100: 'Standardowa', 112: 'Większa', 125: 'Duża' }, settings.font)}
 <button class="primary" data-action="prefs">Zapisz ustawienia</button></div>
 <div class="card"><h2>Kopia danych</h2><p class="copy">Tankowania: ${rows.length}. Zapisz plik JSON przed zmianą telefonu lub odinstalowaniem aplikacji. Kopia zawiera wpisy oraz zapisane ustawienia.</p>
 <div class="grid"><button data-action="export">Zapisz kopię</button><button data-action="import">Przywróć</button></div></div>
 <details><summary>Jak mierzysz spalanie?</summary><p class="copy">Pierwszy pełny bak rozpoczyna pomiar. Kolejny zamyka cykl. Pomiędzy nimi zapisuj wszystkie dolewki. Gdy zabraknie paragonu za tankowanie, przy następnym pełnym baku wybierz „Nowa baza”. Po usunięciu wpisu dane są przeliczane z pozostałych tankowań.</p></details>`;
  $('#prefs').oninput = () => (settingsChanged = true);
}
function savePreferences() {
  const prefs = {
    car: fieldValue('car'),
    fuel: fieldValue('defaultFuel'),
    type: fieldValue('defaultType'),
    reuse: $('#reuse').checked,
    autoCost: $('#autoCost').checked,
    period: fieldValue('periodDefault'),
    font: fieldValue('font'),
  };
  if (!prefs.car) {
    toast('Podaj nazwę samochodu.');
    $('#car').focus();
    return;
  }
  const changed = prefs.period !== settings.period;
  if (persist({ ...data, settings: prefs })) {
    if (changed) filters = { period: prefs.period };
    settingsChanged = false;
    toast('Ustawienia zapisane.');
  }
}
function exportData() {
  const json = JSON.stringify(data, null, 2);
  if (new Blob([json]).size > 4000000) {
    toast('Kopia przekracza limit 4 MB.');
    return;
  }
  if (window.Backup) {
    window.Backup.save(json);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = 'Paliwometr-' + localDate(new Date()).slice(0, 10) + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
$('#restore').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 4000000) throw Error('Zbyt duży plik. Maksymalny rozmiar to 4 MB.');
    const state = parseData(await file.text());
    confirmAction(
      `Zastąpić bieżące wpisy (${rows?.length ?? 0}) i ustawienia danymi z kopii? Liczba wpisów w kopii: ${state.rows.length}.`,
      () => {
        if (persist(state)) {
          localStorage.removeItem(draftKey);
          filters = { period: state.settings.period };
          go(0);
          toast('Przywrócono kopię.');
        }
      },
      'Przywróć',
    );
  } catch (err) {
    toast(err instanceof SyntaxError ? 'Błędny plik JSON. Nie zmieniono danych.' : err.message);
  } finally {
    e.target.value = '';
  }
};
const actions = {
  add: () => openEditor(),
  save: saveEntry,
  delete: removeEntry,
  recalc: () => {
    autoCost = true;
    calculate();
    dirty = true;
    saveDraft();
  },
  clear: () => {
    filters = { period: '' };
    browse();
    window.scrollTo(0, 0);
  },
  stop: cancelScan,
  back: backApp,
  prefs: savePreferences,
  export: exportData,
  import: () => $('#restore').click(),
  retry: () => location.reload(),
  cancel: () => modal.close(),
};
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const d = button.dataset;
  if (d.action) {
    actions[d.action]();
    return;
  }
  if (d.tab !== undefined) {
    if (page === 4 && settingsChanged && Number(d.tab) !== 4) {
      confirmAction('Odrzucić zmiany ustawień?', () => go(Number(d.tab)), 'Odrzuć');
      return;
    }
    if (page !== Number(d.tab)) go(Number(d.tab));
    return;
  }
  if (d.edit) {
    openEditor(d.edit);
    return;
  }
  if (d.pick) {
    saveDraft();
    $('#' + d.pick).click();
    return;
  }
  if (d.station) {
    filters.station = d.station;
    go(2);
  }
});
start();
if (data) {
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey));
    if (draft?.values && (!draft.editId || rows.some((r) => r.id === draft.editId)))
      openEditor(draft.editId, draft);
  } catch (e) {
    localStorage.removeItem(draftKey);
  }
}
