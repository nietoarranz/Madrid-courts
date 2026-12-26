const catalog = (() => {
  const storageKey = 'pistas-madrid:settings';
  const fields = {
    sp: 'Sport', tipo: 'Type', color: 'Colour', s: 'Surface',
    l: 'Lighting', a: 'Access', year: 'Photo year'
  };
  const labels = {
    number: 'Court number', ...fields, coord: 'Coordinates',
    hex: 'Colour tone', id: 'OpenStreetMap reference',
    t: 'Surrounding image file', cm: 'Resolution (cm/pixel)', W: 'Width (px)',
    H: 'Height (px)', poly: 'Outline', rings: 'Multiple outlines'
  };
  const verificationReason = 'The measurements or photograph do not confirm the use of this facility.';
  const generated = {
    '@id': 'id', color: 'color', fuente: 'year', categoria: 'tipo',
    deportes: 'sp', tono: 'hex'
  };

  function attributes(capture, settings) {
    const override = settings.captures[capture.n];
    const attributes = { ...courtAttributes[capture.n], ...override?.attributes };
    for (const [key, field] of Object.entries(generated)) {
      if (Object.hasOwn(override?.fields ?? {}, field)) attributes[key] = capture[field];
    }
    return attributes;
  }

  function load() {
    try {
      const draft = localStorage.getItem(storageKey);
      if (draft) return JSON.parse(draft);
    } catch (error) {
      console.warn('Local settings could not be read.', error);
    }
    return publishedSettings;
  }

  function records(settings) {
    const categories = new Set(settings.hiddenCategories);
    return pistas.map(source => {
      const override = settings.captures[source.n];
      const data = { ...source, number: source.n, ...override?.fields };
      data.sp = [...new Set(data.sp.map(sport => sport === 'Paddle tennis' ? 'Pádel' : sport))];
      data.imageGeometryEdited = ['t', 'coord', 'W', 'H', 'cm'].some(key => data[key] !== source[key]);
      const { fixme } = { ...courtAttributes[source.n], ...override?.attributes };
      const reasons = [
        data.tipo === 'Por verificar' && verificationReason,
        fixme && 'OpenStreetMap · ' + fixme,
        override?.reason
      ].filter(Boolean);
      return {
        data, reasons, individuallyHidden: !!override?.hidden,
        categoryHidden: categories.has(data.tipo),
        hidden: !!override?.hidden || categories.has(data.tipo)
      };
    });
  }

  function options(captures, key) {
    const counts = new Map();
    for (const capture of captures) {
      const values = key === 'sp' ? capture.sp : [String(capture[key])];
      for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
    }
    return [...counts].sort(([a, x], [b, y]) =>
      key === 'sp' ? y - x || a.localeCompare(b, 'es') : a.localeCompare(b, 'es', { numeric: true })
    );
  }

  function matches(capture, number, selections) {
    return (!number || Number(capture.number) === Number(number)) &&
      selections.every(([key, value]) => !value ||
        (key === 'sp' ? capture.sp.includes(value) : String(capture[key]) === value));
  }

  return {
    fields, labels, load, records, options, matches, verificationReason, attributes, generated,
    save: settings => localStorage.setItem(storageKey, JSON.stringify(settings))
  };
})();
