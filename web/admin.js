(() => {
  const byId = id => document.getElementById(id);
  const filters = byId('filters');
  const search = byId('number-filter');
  const list = byId('captures');
  const reviewHidden = byId('review-hidden');
  const hideHidden = byId('hide-hidden');
  const categories = byId('categories');
  const tabs = [...document.querySelectorAll('[data-view]')];
  const editor = byId('editor');
  const form = byId('capture-form');
  const error = byId('editor-error');
  const keepScroll = byId('keep-scroll');
  const scrollPreference = 'madrid-courts:keep-admin-scroll';
  try { keepScroll.checked = localStorage.getItem(scrollPreference) !== 'false'; } catch {}
  keepScroll.onchange = () => {
    try { localStorage.setItem(scrollPreference, String(keepScroll.checked)); } catch {}
  };
  const numberFormat = new Intl.NumberFormat('en-GB');
  const original = new Map(pistas.map(capture => [capture.n, capture]));
  const pageSize = 24;
  const technical = ['t', 'cm', 'W', 'H', 'poly', 'rings'];
  const settings = structuredClone(catalog.load());
  const selected = new Set();
  const selects = new Map();
  const inputs = new Map();
  const attributeInputs = new Map();
  const sportRows = document.createElement('div');
  sportRows.className = 'sport-rows';
  const addSport = document.createElement('button');
  addSport.type = 'button';
  addSport.textContent = 'Add sport';
  const sportSelects = [];

  function updateSportRows() {
    sportSelects.forEach((select, index) => {
      select.setAttribute('aria-label', 'Sport ' + (index + 1));
      select.required = index === 0;
      select.nextElementSibling.disabled = sportSelects.length === 1;
    });
  }

  function addSportRow(value = '') {
    const row = document.createElement('div');
    row.className = 'sport-row';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Sport ' + (sportSelects.length + 1));
    select.add(new Option('Choose sport', ''));
    const sports = catalog.options(records ? records.map(record => record.data) : pistas, 'sp')
      .sort(([a], [b]) => courtsCopy.label(a).localeCompare(courtsCopy.label(b), 'en', { sensitivity: 'base' }));
    for (const [sport] of sports) {
      select.add(new Option(courtsCopy.label(sport), sport));
    }
    select.value = value;
    select.required = sportSelects.length === 0;
    row.append(select);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.onclick = () => {
      if (sportSelects.length <= 1) return;
      sportSelects.splice(sportSelects.indexOf(select), 1);
      row.remove();
      updateSportRows();
    };
    row.append(remove);
    sportSelects.push(select);
    sportRows.append(row);
    updateSportRows();
    return select;
  }
  addSport.onclick = () => addSportRow().focus();
  const attributeLabels = {
    name: 'Name', 'addr:street': 'Street', 'addr:housenumber': 'Street number',
    'addr:postcode': 'Postcode', 'addr:city': 'Municipality', fixme: 'OpenStreetMap note'
  };
  let results = [];
  let records, view = 'all', page = 0, editing, noticeTimer;

  for (const [key, name] of Object.entries(catalog.fields)) {
    const label = document.createElement('label');
    const select = document.createElement('select');
    label.append(name, select);
    filters.insertBefore(label, byId('clear'));
    selects.set(key, select);
  }

  for (const [key, name] of Object.entries(catalog.labels)) {
    if (key === 'sp') {
      const field = document.createElement('div');
      field.className = 'sport-field wide';
      field.append('Sport', sportRows, addSport);
      byId('edit-fields').append(field);
      inputs.set(key, addSportRow());
      continue;
    }
    const label = document.createElement('label');
    const multiline = ['sp', 'poly', 'rings'].includes(key);
    const input = document.createElement(multiline ? 'textarea' : 'input');
    if (multiline) {
      input.rows = key === 'sp' ? 2 : 3;
      input.placeholder = key === 'poly' ? 'x,y x,y …' : 'One value per line';
      label.className = 'wide';
    }
    if (['W', 'H', 'cm'].includes(key)) {
      input.type = 'number';
      input.min = key === 'cm' ? '0.001' : '1';
      input.step = key === 'cm' ? 'any' : '1';
    }
    input.required = !['W', 'H', 'rings'].includes(key);
    label.append(name, input);
    byId(technical.includes(key) ? 'technical-fields' : 'edit-fields').append(label);
    inputs.set(key, input);
  }

  function notify(message) {
    const status = byId('status');
    clearTimeout(noticeTimer);
    status.textContent = message;
    status.hidden = false;
    noticeTimer = setTimeout(() => status.hidden = true, 4800);
  }

  function commit(next) {
    const position = keepScroll.checked ? { x: window.scrollX, y: window.scrollY } : null;
    try {
      catalog.save(next);
    } catch (failure) {
      return false;
    }
    Object.assign(settings, next);
    refresh();
    if (position) {
      const restore = () => window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
      restore();
      // Dialog closing and focus restoration can happen after the list is rebuilt.
      requestAnimationFrame(restore);
    }
    return true;
  }

  function refresh() {
    records = catalog.records(settings);
    const data = records.map(record => record.data);
    updateFilterOptions(data);

    const types = new Map(catalog.options(data, 'tipo'));
    for (const type of settings.hiddenCategories) if (!types.has(type)) types.set(type, 0);
    categories.replaceChildren();
    for (const [type, count] of types) {
      const label = document.createElement('label');
      label.className = 'category';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.value = type;
      box.checked = !settings.hiddenCategories.includes(type);
      const total = document.createElement('span');
      total.textContent = numberFormat.format(count);
      label.append(box, courtsCopy.label(type), total);
      categories.append(label);
      box.onchange = () => {
        const hiddenCategories = box.checked
          ? settings.hiddenCategories.filter(category => category !== type)
          : [...settings.hiddenCategories, type];
        if (commit({ ...settings, hiddenCategories })) {
          [...categories.querySelectorAll('input')].find(input =>
            input.value === type)?.focus({ preventScroll: keepScroll.checked });
          notify(box.checked ? 'Category visible.' : 'Category hidden.');
        } else {
          box.checked = !box.checked;
          notify('Settings could not be saved in this browser.');
        }
      };
    }

    const counts = {
      all: records.length,
      multisport: records.filter(record => record.data.sp.length > 1).length,
      hidden: records.filter(record => record.hidden).length,
      flagged: records.filter(record => record.reasons.length).length
    };
    for (const tab of tabs) tab.lastElementChild.textContent = numberFormat.format(counts[tab.dataset.view]);
    render();
  }

  function updateFilterOptions(data) {
    const visible = hideHidden.checked || view === 'all'
      ? records.filter(record => !record.hidden).map(record => record.data) : data;
    for (const [key, select] of selects) {
      const current = select.value;
      const options = catalog.options(visible, key);
      select.replaceChildren(new Option(key === 'sp' ? 'All' : 'Any', ''));
      for (const [value, count] of options) {
        select.add(new Option(key === 'sp' ? `${courtsCopy.label(value)} (${count})` : courtsCopy.label(value), value));
      }
      if (options.some(([value]) => value === current)) select.value = current;
      if (key === 'sp') continue;
      const id = 'suggest-' + key;
      let suggestions = byId(id);
      if (!suggestions) {
        suggestions = document.createElement('datalist');
        suggestions.id = id;
        inputs.get(key).setAttribute('list', id);
        form.append(suggestions);
      }
      suggestions.replaceChildren(...catalog.options(data, key).map(([value]) => new Option(value)));
    }
  }

  function render() {
    const selections = [...selects].map(([key, select]) => [key, select.value]);
    byId('review-filter').hidden = view !== 'flagged' || hideHidden.checked;
    results = records.filter(record =>
      (!hideHidden.checked || !record.hidden) &&
      (view !== 'hidden' || record.hidden) &&
      (view !== 'multisport' || record.data.sp.length > 1) &&
      (view !== 'flagged' || (record.reasons.length && (!reviewHidden.checked || record.hidden))) &&
      catalog.matches(record.data, search.value.trim(), selections)
    );
    const visibleCount = results.filter(record => !record.hidden).length;
    const individuallyHiddenCount = results.filter(record => record.individuallyHidden).length;
    byId('hide-results').disabled = !results.some(record => !record.individuallyHidden);
    byId('show-results').disabled = individuallyHiddenCount === 0;
    byId('bulk-summary').textContent = numberFormat.format(results.length) +
      ' matches across all pages · ' + numberFormat.format(visibleCount) + ' visible';
    const pages = Math.max(1, Math.ceil(results.length / pageSize));
    page = Math.min(page, pages - 1);
    byId('count').textContent = `${numberFormat.format(results.length)} ${results.length === 1 ? 'record' : 'records'}`;
    byId('page').textContent = `${page + 1} / ${pages}`;
    byId('prev').disabled = page === 0;
    byId('next').disabled = page + 1 >= pages;
    byId('empty').hidden = results.length !== 0;
    list.replaceChildren(...results.slice(page * pageSize, (page + 1) * pageSize).map(record => {
      const { data, reasons, categoryHidden, individuallyHidden } = record;
      const row = document.createElement('li');
      row.className = record.hidden ? 'capture is-hidden' : 'capture';
      row.classList.toggle('is-selected', selected.has(data.n));
      const photo = document.createElement('img');
      photo.src = 'hd/' + data.n + '.webp';
      photo.loading = 'lazy';
      photo.alt = '';
      const imageFrame = document.createElement('div');
      imageFrame.className = 'capture-image';
      imageFrame.append(photo);
      const selection = document.createElement('label');
      selection.className = 'card-select';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selected.has(data.n);
      checkbox.setAttribute('aria-label', 'Select record ' + data.number);
      function setSelected(checked) {
        checkbox.checked = checked;
        if (checked) selected.add(data.n);
        else selected.delete(data.n);
        row.classList.toggle('is-selected', checked);
        updateSelection();
      }
      checkbox.onchange = () => setSelected(checkbox.checked);
      row.onclick = event => {
        if (event.target.closest('button, label, input, a')) return;
        setSelected(!checkbox.checked);
      };
      selection.append(checkbox);
      imageFrame.append(selection);
      if (record.hidden) {
        const badge = document.createElement('span');
        badge.className = 'hidden-indicator';
        badge.setAttribute('role', 'img');
        badge.setAttribute('aria-label', 'Hidden record');
        badge.title = 'Hidden record';
        badge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A11 11 0 0112 5c5.5 0 9 7 9 7a15 15 0 01-3 3.8M6.2 6.2A17 17 0 003 12s3.5 7 9 7a10 10 0 004.1-.9"/></svg>';
        imageFrame.append(badge);
      }
      const details = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = data.number + ' · ' + data.sp.map(courtsCopy.label).join(' · ');
      const meta = document.createElement('p');
      const status = [categoryHidden && 'category', individuallyHidden && 'record'].filter(Boolean).join(' and ');
      meta.textContent = [...[data.tipo, data.color, data.s, data.l, data.a].map(courtsCopy.label), data.year,
        status ? 'Hidden by ' + status : 'Visible'].join(' · ');
      details.append(title, meta);
      if (reasons.length) {
        const flag = document.createElement('p');
        flag.className = 'flag';
        flag.textContent = reasons.join(' ');
        details.append(flag);
      }
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.textContent = 'Edit';
      edit.dataset.capture = data.n;
      edit.setAttribute('aria-label', 'Edit record ' + data.number);
      edit.onclick = () => openEditor(record);
      row.append(imageFrame, details, edit);
      return row;
    }));
    updateSelection();
  }

  function updateSelection() {
    byId('selection-count').textContent = numberFormat.format(selected.size) + ' selected';
    byId('clear-selection').disabled = byId('bulk-edit').disabled = byId('hide-selection').disabled = selected.size === 0;
    byId('select-results').disabled = !results.some(record => !selected.has(record.data.n));
  }

  function fill(data, hidden, reason) {
    sportRows.replaceChildren();
    sportSelects.length = 0;
    for (const sport of data.sp.length ? data.sp : ['']) addSportRow(sport);
    inputs.set('sp', sportSelects[0]);
    for (const [key, input] of inputs) {
      if (key === 'sp') continue;
      const value = data[key];
      input.value = Array.isArray(value) ? value.join('\n') : value ?? '';
    }
    fillAttributes(data.n, data === editing.data);
    form.elements.hidden.checked = hidden;
    form.elements.reason.value = reason ?? '';
  }

  function fillAttributes(id, useOverrides) {
    const source = courtAttributes[id];
    const values = useOverrides ? { ...source, ...settings.captures[id]?.attributes } : source;
    const container = byId('source-fields');
    container.replaceChildren();
    attributeInputs.clear();
    const keys = new Set([...Object.keys(attributeLabels), ...Object.keys(values)]);
    for (const key of keys) {
      if (Object.hasOwn(catalog.generated, key)) continue;
      const label = document.createElement('label');
      const input = document.createElement('input');
      if (typeof source[key] === 'number') input.type = 'number';
      input.value = values[key] ?? '';
      label.append(attributeLabels[key] ?? key, input);
      container.append(label);
      attributeInputs.set(key, input);
    }
  }

  function openEditor(record) {
    editing = record;
    byId('editor-title').textContent = 'Edit record ' + record.data.number;
    byId('preview').src = 'hd/' + record.data.n + '.webp';
    byId('technical').open = false;
    byId('source-details').open = false;
    byId('editor-note').textContent = [
      record.categoryHidden && 'The category is hidden in the gallery.',
      ...record.reasons.filter(reason => reason !== settings.captures[record.data.n]?.reason)
    ].filter(Boolean).join(' ');
    error.hidden = true;
    form.noValidate = true;
    fill(record.data, record.individuallyHidden, settings.captures[record.data.n]?.reason);
    editor.showModal();
  }

  function readFields(source) {
    const position = /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/;
    const ring = value => value.split(/\s+/).length >= 3 && value.split(/\s+/).every(point => position.test(point));
    const data = {};
    for (const [key, input] of inputs) {
      if (key === 'sp') {
        data.sp = [...new Set(sportSelects.map(select => select.value).filter(Boolean))];
        if (!data.sp.length) throw Error('Choose at least one sport.');
        continue;
      }
      if (!input.validity.valid) throw Error('Check the field “' + catalog.labels[key] + '”.');
      const value = input.value.trim();
      data[key] = value;
      if (['sp', 'rings'].includes(key)) data[key] = [...new Set(value.split('\n').map(line => line.trim()).filter(Boolean))];
      if (['W', 'H', 'cm'].includes(key)) data[key] = value ? Number(value) : null;
      if (key === 'year' && String(source.year) === value) data[key] = source.year;
      if (input.required && !value) throw Error('Complete the field “' + catalog.labels[key] + '”.');
    }
    if (!/^\d{1,9}$/.test(data.number) || Number(data.number) === 0) throw Error('Enter a valid court number.');
    if (records.some(record => record.data.n !== source.n && Number(record.data.number) === Number(data.number))) {
      throw Error('A record with that number already exists.');
    }
    const [lat, lng] = data.coord.split(',').map(Number);
    if (!position.test(data.coord) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw Error('Enter coordinates as latitude,longitude.');
    }
    if (!/^#[a-f\d]{6}$/i.test(data.hex)) throw Error('Enter the colour as #RRGGBB.');
    if (!/^(node|way|relation)\/\d+$/.test(data.id)) throw Error('Enter an OpenStreetMap reference such as way/123.');
    if (!/^\d+-\d+(?:-\d+)?\.(jpg|webp)$/.test(data.t)) throw Error('Enter a valid orthophoto filename.');
    if (data.tipo === 'Punto' ? !position.test(data.poly) && !ring(data.poly) : !ring(data.poly)) {
      throw Error('Check the outline. Use x,y for each point and separate points with spaces.');
    }
    if (!data.rings.every(ring)) throw Error('Enter one valid outline per line.');
    return data;
  }

  form.onsubmit = event => {
    event.preventDefault();
    const source = original.get(editing.data.n);
    try {
      const data = readFields(source);
      const fields = Object.fromEntries(Object.entries(data).filter(([key, value]) => {
        const previous = key === 'number' ? source.n : source[key] ?? (key === 'rings' ? [] : null);
        return JSON.stringify(previous) !== JSON.stringify(value);
      }));
      const attributes = {};
      for (const [key, input] of attributeInputs) {
        const previous = courtAttributes[source.n][key];
        const text = input.value;
        const value = input.type === 'number' && text ? Number(text) : text;
        if (input.validity.badInput) throw Error('Check the attribute “' + key + '”.');
        if (value !== (previous ?? '')) attributes[key] = value;
      }
      const hidden = form.elements.hidden.checked;
      const reason = form.elements.reason.value.trim();
      const captures = { ...settings.captures };
      if (Object.keys(fields).length || Object.keys(attributes).length || hidden || reason) {
        captures[source.n] = { fields, attributes, hidden, reason };
      }
      else delete captures[source.n];
      if (!commit({ ...settings, captures })) throw Error('Settings could not be saved in this browser.');
      editor.close();
      (list.querySelector(`[data-capture="${source.n}"]`) || search).focus({ preventScroll: keepScroll.checked });
      notify('Changes saved.');
    } catch (failure) {
      error.textContent = failure.message;
      error.hidden = false;
      error.scrollIntoView({ block: 'nearest' });
    }
  };

  byId('restore').onclick = () => {
    const source = original.get(editing.data.n);
    fill({ ...source, number: source.n }, false, '');
    error.hidden = true;
  };
  byId('close').onclick = byId('cancel').onclick = () => editor.close();
  function resetPage() {
    page = 0;
    render();
  }
  filters.onsubmit = event => event.preventDefault();
  filters.onreset = () => {
    reviewHidden.checked = false;
    queueMicrotask(resetPage);
  };
  hideHidden.onchange = () => {
    if (hideHidden.checked && view === 'hidden') {
      view = 'all';
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.view === view));
    }
    if (hideHidden.checked) reviewHidden.checked = false;
    updateFilterOptions(records.map(record => record.data));
    resetPage();
  };
  reviewHidden.onchange = resetPage;
  filters.oninput = resetPage;
  for (const tab of tabs) tab.onclick = () => {
    view = tab.dataset.view;
    if (view === 'hidden' && hideHidden.checked) {
      hideHidden.checked = false;
      updateFilterOptions(records.map(record => record.data));
    }
    for (const other of tabs) other.setAttribute('aria-pressed', String(other === tab));
    updateFilterOptions(records.map(record => record.data));
    resetPage();
  };
  function setResultsHidden(hidden) {
    const categoryHidden = results.some(record => record.categoryHidden);
    const captures = { ...settings.captures };
    let changed = 0;
    for (const record of results) {
      if (hidden === record.individuallyHidden) continue;
      const id = record.data.n;
      const override = { ...captures[id] };
      if (hidden) override.hidden = true;
      else delete override.hidden;
      if (Object.keys(override).length) captures[id] = override;
      else delete captures[id];
      changed++;
    }
    if (!changed) return;
    if (!commit({ ...settings, captures })) {
      notify('Settings could not be saved in this browser.');
      return;
    }
    notify(numberFormat.format(changed) + (changed === 1 ? ' record' : ' records') + (hidden ? ' hidden.' : ' enabled.') +
      (!hidden && categoryHidden ? ' Hidden categories remain disabled.' : ''));
  }

  byId('hide-results').onclick = () => setResultsHidden(true);
  byId('show-results').onclick = () => setResultsHidden(false);
  byId('select-results').onclick = () => {
    for (const record of results) selected.add(record.data.n);
    render();
  };
  byId('clear-selection').onclick = () => {
    selected.clear();
    render();
  };

  byId('hide-selection').onclick = () => {
    const captures = { ...settings.captures };
    for (const id of selected) captures[id] = { ...captures[id], hidden: true };
    const count = selected.size;
    if (!commit({ ...settings, captures })) {
      notify('Settings could not be saved in this browser.');
      return;
    }
    selected.clear();
    render();
    notify(numberFormat.format(count) + (count === 1 ? ' record hidden.' : ' records hidden.'));
  };

  const bulkEditor = byId('bulk-editor');
  const bulkField = byId('bulk-field');
  const bulkValue = byId('bulk-value');
  const bulkError = byId('bulk-error');
  const bulkSports = byId('bulk-sports');
  const bulkSportRows = byId('bulk-sport-rows');
  const bulkSportMode = byId('bulk-sport-mode');
  const bulkSportSelects = [];
  const bulkFields = { ...catalog.fields, hex: catalog.labels.hex, name: 'Name' };
  for (const [key, label] of Object.entries(bulkFields)) bulkField.add(new Option(label, key));

  function addBulkSport(value = '') {
    const row = document.createElement('div');
    row.className = 'sport-row';
    const select = document.createElement('select');
    select.add(new Option('Choose sport', ''));
    for (const [sport] of catalog.options(records.map(record => record.data), 'sp')
      .sort(([a], [b]) => courtsCopy.label(a).localeCompare(courtsCopy.label(b), 'en'))) {
      select.add(new Option(courtsCopy.label(sport), sport));
    }
    select.value = value;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    const updateRows = () => bulkSportSelects.forEach((item, index) => {
      item.setAttribute('aria-label', 'Bulk sport ' + (index + 1));
      item.required = index === 0;
      item.nextElementSibling.disabled = bulkSportSelects.length === 1;
    });
    remove.onclick = () => {
      if (bulkSportSelects.length <= 1) return;
      bulkSportSelects.splice(bulkSportSelects.indexOf(select), 1);
      row.remove();
      updateRows();
    };
    row.append(select, remove);
    bulkSportSelects.push(select);
    bulkSportRows.append(row);
    updateRows();
    return select;
  }
  byId('bulk-add-sport').onclick = () => addBulkSport().focus();

  function updateBulkValues() {
    const key = bulkField.value;
    const isSport = key === 'sp';
    bulkSports.hidden = !isSport;
    bulkSports.disabled = !isSport;
    byId('bulk-value-field').hidden = isSport;
    bulkValue.required = !isSport;
    if (isSport) {
      bulkSportRows.replaceChildren();
      bulkSportSelects.length = 0;
      bulkSportMode.value = 'add';
      addBulkSport();
    }
    const values = key === 'name'
      ? records.map(record => catalog.attributes(record.data, settings).name).filter(Boolean)
      : records.flatMap(record => key === 'sp' ? record.data.sp : [String(record.data[key])]);
    byId('bulk-values').replaceChildren(...[...new Set(values)].sort().map(value => new Option(value)));
    byId('bulk-help').textContent = key === 'sp'
      ? 'Choose one or more sports. Add keeps each record’s existing sports, or choose Replace to overwrite them.'
      : 'This value will be applied to all selected records.';
    bulkValue.value = '';
    bulkError.hidden = true;
  }

  bulkField.onchange = updateBulkValues;
  byId('bulk-edit').onclick = () => {
    byId('bulk-description').textContent = numberFormat.format(selected.size) + ' records selected.';
    updateBulkValues();
    bulkEditor.showModal();
  };
  byId('bulk-cancel').onclick = () => bulkEditor.close();
  byId('bulk-form').onsubmit = event => {
    event.preventDefault();
    const key = bulkField.value;
    const value = bulkValue.value.trim();
    const sports = [...new Set(bulkSportSelects.map(select => select.value).filter(Boolean))];
    if ((key === 'sp' ? !sports.length : !value) || (key === 'hex' && !/^#[a-f\d]{6}$/i.test(value))) {
      bulkError.textContent = 'Enter a valid value.';
      bulkError.hidden = false;
      return;
    }
    const captures = { ...settings.captures };
    const existingSports = key === 'sp' ? new Map(records.map(record => [record.data.n, record.data.sp])) : null;
    for (const id of selected) {
      const current = captures[id] ?? {};
      if (key === 'name') {
        captures[id] = { ...current, attributes: { ...current.attributes, name: value } };
      } else {
        const existing = existingSports?.get(id) || [];
        const updated = key === 'sp'
          ? bulkSportMode.value === 'add' ? [...new Set([...existing, ...sports])] : sports
          : key === 'year' && /^\d{4}$/.test(value) ? Number(value) : value;
        captures[id] = { ...current, fields: { ...current.fields, [key]: updated } };
      }
    }
    if (!commit({ ...settings, captures })) {
      bulkError.textContent = 'Settings could not be saved in this browser.';
      bulkError.hidden = false;
      return;
    }
    const count = selected.size;
    selected.clear();
    bulkEditor.close();
    render();
    notify(numberFormat.format(count) + (count === 1 ? ' record updated.' : ' records updated.'));
  };
  function changePage(direction) {
    const button = byId(direction < 0 ? 'prev' : 'next');
    if (button.disabled) return false;
    page += direction;
    render();
    const resultBar = button.closest('.result-bar');
    if (resultBar.getBoundingClientRect().top < 0) resultBar.scrollIntoView({ block: 'start' });
    return true;
  }
  byId('prev').onclick = () => changePage(-1);
  byId('next').onclick = () => changePage(1);
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      document.querySelector('dialog[open]') ||
      event.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return;
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (direction && changePage(direction)) event.preventDefault();
  });
  byId('export').onclick = () => {
    const contents = 'const publishedSettings = ' + JSON.stringify(settings, null, 2) + ';\n';
    const url = URL.createObjectURL(new Blob([contents], { type: 'text/javascript;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ajustes-publicados.js';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  refresh();
})();
