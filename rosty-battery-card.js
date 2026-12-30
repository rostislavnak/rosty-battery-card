/* Rosty Battery Card — Home Assistant dashboard card */
const VERSION = '1.4.4';

class RostyBatteryCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
  }

  setConfig(config) {
    if (!config || !config.soc) throw new Error('Rosty Battery Card: set the SOC entity.');
    this._config = {
      name: 'Battery',
      soc: '',
      voltage: '',
      current: '',
      power: '',
      capacity: '',
      low_color: '#f05b70',
      normal_color: '#f5c542',
      full_color: '#55c98a',
      background_color: '#171719',
      panel_color: '#25252a',
      track_color: '#34343c',
      text_color: '#ffffff',
      muted_color: '#a8a8b0',
      needle_color: '#ffffff',
      tick_color: '#c7c7ce',
      neon_glow_enabled: true,
      neon_glow: 8,
      tick_interval: 5,
      label_interval: 10,
      show_ticks: true,
      show_labels: true,
      show_status: false,
      ...config,
    };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  get hass() { return this._hass; }
  getCardSize() { return 3; }

  _state(entity) {
    if (!entity || !this._hass || !this._hass.states[entity]) return null;
    const state = this._hass.states[entity];
    const value = Number(state.state);
    if (!Number.isFinite(value)) return null;
    return { value: value, unit: state.attributes && state.attributes.unit_of_measurement || '' };
  }

  _format(value, digits) {
    if (value === null || value === undefined || !Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('uk-UA', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  }

  _escape(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  _validColor(value, fallback) {
    return /^#[0-9a-fA-F]{6}$/.test(String(value)) ? value : fallback;
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const c = this._config;
    const socState = this._state(c.soc);
    const voltageState = this._state(c.voltage);
    const currentState = this._state(c.current);
    const powerState = this._state(c.power);
    const capacityState = this._state(c.capacity);
    const soc = Math.max(0, Math.min(100, socState ? socState.value : 0));
    const voltage = voltageState ? voltageState.value : null;
    const current = currentState ? currentState.value : null;
    const power = powerState ? powerState.value :
      (voltage !== null && current !== null ? voltage * current : null);
    const color = soc <= 30
      ? this._validColor(c.low_color, '#f05b70')
      : (soc >= 70 ? this._validColor(c.full_color, '#55c98a') : this._validColor(c.normal_color, '#f5c542'));
    const backgroundColor = this._validColor(c.background_color, '#171719');
    const panelColor = this._validColor(c.panel_color, '#25252a');
    const trackColor = this._validColor(c.track_color, '#34343c');
    const textColor = this._validColor(c.text_color, '#ffffff');
    const mutedColor = this._validColor(c.muted_color, '#a8a8b0');
    const needleColor = this._validColor(c.needle_color, '#ffffff');
    const tickColor = this._validColor(c.tick_color, '#c7c7ce');
    const neonGlowEnabled = c.neon_glow_enabled !== false;
    const neonGlow = Math.max(0, Math.min(20, Number(c.neon_glow ?? 8) || 0));
    const zoneGlow = (zoneColor) => neonGlowEnabled && neonGlow > 0
      ? 'filter:drop-shadow(0 0 ' + neonGlow + 'px ' + zoneColor + ') drop-shadow(0 0 ' + (neonGlow * 1.6).toFixed(1) + 'px ' + zoneColor + '88);'
      : '';
    const lowZoneColor = this._validColor(c.low_color, '#f05b70');
    const normalZoneColor = this._validColor(c.normal_color, '#f5c542');
    const fullZoneColor = this._validColor(c.full_color, '#55c98a');
    const tickInterval = Math.max(1, Math.min(50, Math.round(Number(c.tick_interval) || 5)));
    const labelInterval = Math.max(5, Math.min(50, Math.round(Number(c.label_interval) || 10)));
    const showTicks = c.show_ticks !== false;
    const showLabels = c.show_labels !== false;
    const status = !socState ? 'Немає даних' :
      (soc <= 30 ? 'Низький заряд' : (soc >= 70 ? 'Високий заряд' : 'У роботі'));
    const cx = 150, cy = 130, radius = 108;
    const pointAt = (percent, r) => {
      const angle = Math.PI * (1 - percent / 100);
      return { x: cx + Math.cos(angle) * r, y: cy - Math.sin(angle) * r };
    };
    const arcPath = (from, to, r) => {
      const a = pointAt(from, r), b = pointAt(to, r);
      return 'M ' + a.x.toFixed(2) + ' ' + a.y.toFixed(2) + ' A ' + r + ' ' + r + ' 0 0 1 ' + b.x.toFixed(2) + ' ' + b.y.toFixed(2);
    };
    const tickValues = [];
    for (let p = 0; p < 100; p += tickInterval) tickValues.push(p);
    if (tickValues[tickValues.length - 1] !== 100) tickValues.push(100);
    const tickMarkup = showTicks ? tickValues.map(p => {
      const major = p % labelInterval === 0 || p === 30 || p === 70 || p === 100;
      const a = pointAt(p, 115), b = pointAt(p, major ? 126 : 121);
      return '<line x1="' + a.x.toFixed(2) + '" y1="' + a.y.toFixed(2) + '" x2="' + b.x.toFixed(2) + '" y2="' + b.y.toFixed(2) + '" stroke="' + tickColor + '" stroke-width="' + (major ? 1.8 : 1) + '" stroke-linecap="round" opacity="' + (major ? '0.95' : '0.55') + '"/>';
    }).join('') : '';
    const labelValues = new Set([0, 30, 50, 70, 100]);
    for (let p = 0; p <= 100; p += labelInterval) labelValues.add(p);
    const scaleMarkup = showLabels ? Array.from(labelValues).sort((a, b) => a - b).map(p => {
      const pt = pointAt(p, 88);
      const y = (p === 0 || p === 100) ? pt.y + 15 : pt.y - 5;
      return '<text x="' + pt.x.toFixed(2) + '" y="' + y.toFixed(2) + '" text-anchor="middle" fill="' + mutedColor + '" font-size="9" font-weight="600">' + p + '</text>';
    }).join('') : '';
    const needleTip = pointAt(soc, 78);
    const needleBase = pointAt(soc, 61);
    const dx = needleTip.x - cx, dy = needleTip.y - cy;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const needleMarkup =
      '<line x1="' + cx + '" y1="' + cy + '" x2="' + needleBase.x.toFixed(2) + '" y2="' + needleBase.y.toFixed(2) + '" stroke="' + needleColor + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '<polygon points="' + needleTip.x.toFixed(2) + ',' + needleTip.y.toFixed(2) + ' ' + (needleBase.x + nx * 5).toFixed(2) + ',' + (needleBase.y + ny * 5).toFixed(2) + ' ' + (needleBase.x - nx * 5).toFixed(2) + ',' + (needleBase.y - ny * 5).toFixed(2) + '" fill="' + needleColor + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="' + needleColor + '" stroke="' + backgroundColor + '" stroke-width="2"/>';
    const unitValue = (value, unit, digits) => value === null
      ? '—'
      : this._format(value, digits) + ' ' + this._escape(unit);

    this.shadowRoot.innerHTML =
      '<style>' +
      ':host{display:block;color:' + textColor + '}' +
      'ha-card{box-sizing:border-box;overflow:hidden;padding:16px 17px 15px;border-radius:20px;background:' + backgroundColor + ';color:' + textColor + '}' +
      '.head{display:flex;align-items:center;justify-content:space-between;gap:10px}' +
      '.name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:650;letter-spacing:.09em;text-transform:uppercase}' +
      '.status{flex:none;border:1px solid ' + color + '66;border-radius:30px;padding:4px 8px;color:' + color + ';font-size:10px;letter-spacing:.06em}' +
      '.gauge{display:block;width:100%;max-width:330px;margin:0 auto -3px;overflow:visible}' +
      '.track{fill:none;stroke:' + trackColor + ';stroke-width:13;stroke-linecap:round}' +
      '.zone{fill:none;stroke-width:13;stroke-linecap:butt}' +
      '.zone-low{stroke:' + lowZoneColor + ';' + zoneGlow(lowZoneColor) + '}' +
      '.zone-normal{stroke:' + normalZoneColor + ';' + zoneGlow(normalZoneColor) + '}' +
      '.zone-full{stroke:' + fullZoneColor + ';' + zoneGlow(fullZoneColor) + '}' +
      '.percent{fill:' + textColor + ';font-size:36px;font-weight:650;text-anchor:middle;font-variant-numeric:tabular-nums}' +
      '.caption{fill:' + mutedColor + ';font-size:8px;letter-spacing:2px;text-anchor:middle}' +
      '.metrics{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:-1px}' +
      '.metric,.power{min-width:0;border-radius:12px;background:' + panelColor + ';text-align:center}' +
      '.metric{padding:10px 7px 9px}.label{margin-bottom:5px;color:' + mutedColor + ';font-size:9px;letter-spacing:1.05px}' +
      '.value{overflow:hidden;color:' + textColor + ';font-size:clamp(16px,5vw,23px);font-weight:550;white-space:nowrap;text-overflow:ellipsis;font-variant-numeric:tabular-nums}' +
      '.power{margin-top:9px;padding:9px}.power .label{margin-bottom:2px}.power .value{font-size:26px}' +
      '.capacity{margin-top:8px;color:' + mutedColor + ';text-align:center;font-size:11px;letter-spacing:.02em}.capacity strong{color:' + textColor + ';font-weight:600;font-variant-numeric:tabular-nums}' +
      '@media(prefers-reduced-motion:reduce){.zone{transition:none}}' +
      '</style>' +
      '<ha-card>' +
      '<div class="head"><div class="name">' + this._escape(c.name) + '</div>' +
      (c.show_status ? '<div class="status">' + status + '</div>' : '') + '</div>' +
      '<svg class="gauge" viewBox="0 0 300 202" role="img" aria-label="Спідометр заряду батареї ' + this._format(soc, 1) + ' відсотків">' +
      '<path class="track" d="' + arcPath(0, 100, radius) + '"/>' +
      '<path class="zone zone-low" d="' + arcPath(0, 30, radius) + '"/>' +
      '<path class="zone zone-normal" d="' + arcPath(30, 70, radius) + '"/>' +
      '<path class="zone zone-full" d="' + arcPath(70, 100, radius) + '"/>' +
      '<g class="ticks">' + tickMarkup + '</g>' +
      '<g class="scale-labels">' + scaleMarkup + '</g>' +
      '<g class="needle">' + needleMarkup + '</g>' +
      '<text class="percent" x="150" y="177">' + (socState ? this._format(soc, 1) + '%' : '—') + '</text>' +
      '<text class="caption" x="150" y="193">STATE OF CHARGE</text></svg>' +
      '<div class="metrics">' +
      '<div class="metric"><div class="label">НАПРУГА</div><div class="value">' + unitValue(voltage, voltageState ? voltageState.unit || 'V' : 'V', 2) + '</div></div>' +
      '<div class="metric"><div class="label">СТРУМ</div><div class="value">' + unitValue(current, currentState ? currentState.unit || 'A' : 'A', 2) + '</div></div>' +
      '</div><div class="power"><div class="label">ПОТОЧНА ПОТУЖНІСТЬ</div><div class="value">' +
      unitValue(power, powerState ? powerState.unit || 'W' : 'W', 0) +
      '</div></div>' +
      (capacityState ? '<div class="capacity">ЗАЛИШКОВА ЄМНІСТЬ: <strong>' + unitValue(capacityState.value, capacityState.unit || 'Ah', 1) + '</strong></div>' : '') +
      '</ha-card>';
  }

  static getConfigElement() {
    return document.createElement('rosty-battery-card-editor');
  }

  static getStubConfig() {
    return {
      name: 'Акумулятор 280 Ah',
      soc: 'sensor.battery_280_soc',
      voltage: 'sensor.battery_280_voltage',
      current: 'sensor.battery_280_current',
      power: 'sensor.battery_280_power',
      capacity: 'sensor.battery_280_remaining_capacity',
      low_color: '#f05b70',
      normal_color: '#f5c542',
      full_color: '#55c98a',
      background_color: '#171719',
      panel_color: '#25252a',
      track_color: '#34343c',
      text_color: '#ffffff',
      muted_color: '#a8a8b0',
      needle_color: '#ffffff',
      tick_color: '#c7c7ce',
      neon_glow: 8,
      tick_interval: 5,
      label_interval: 10,
      show_ticks: true,
      show_labels: true,
    };
  }
}

class RostyBatteryCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = {
      low_color: '#f05b70',
      normal_color: '#f5c542',
      full_color: '#55c98a',
      background_color: '#171719',
      panel_color: '#25252a',
      track_color: '#34343c',
      text_color: '#ffffff',
      muted_color: '#a8a8b0',
      needle_color: '#ffffff',
      tick_color: '#c7c7ce',
      neon_glow_enabled: true,
      neon_glow: 8,
      tick_interval: 5,
      label_interval: 10,
      show_ticks: true,
      show_labels: true,
      ...config,
    };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _escape(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  _render() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    if (!this._config || !this._hass) return;
    const fields = [
      ['name', 'Назва картки', 'text'],
      ['soc', 'SOC — заряд, %', 'text'],
      ['voltage', 'Напруга', 'text'],
      ['current', 'Струм', 'text'],
      ['power', 'Потужність (необов’язково)', 'text'],
      ['capacity', 'Залишкова ємність (необов’язково)', 'text'],
      ['low_color', 'Колір червоної зони (0–30%)', 'color'],
      ['normal_color', 'Колір жовтої зони (30–70%)', 'color'],
      ['full_color', 'Колір зеленої зони (70–100%)', 'color'],
      ['background_color', 'Колір фону картки', 'color'],
      ['panel_color', 'Колір блоків показників', 'color'],
      ['track_color', 'Колір незаповненої дуги', 'color'],
      ['text_color', 'Колір основного тексту', 'color'],
      ['muted_color', 'Колір підписів', 'color'],
      ['needle_color', 'Колір стрілки', 'color'],
      ['tick_color', 'Колір поділок шкали', 'color'],
      ['neon_glow_enabled', 'Увімкнути неонову підсвітку', 'checkbox'],
      ['neon_glow', 'Інтенсивність неонової підсвітки (px)', 'number'],
      ['tick_interval', 'Крок поділок (%)', 'number'],
      ['label_interval', 'Крок цифр на шкалі (%)', 'number'],
      ['show_ticks', 'Показувати поділки', 'checkbox'],
      ['show_labels', 'Показувати цифри', 'checkbox'],
    ];
    this.shadowRoot.innerHTML =
      '<style>' +
      '.fields{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}' +
      'label{display:flex;flex-direction:column;justify-content:center;gap:5px;min-width:0;color:var(--primary-text-color);font-size:13px}' +
      'input{box-sizing:border-box;width:100%;min-width:0;padding:9px;border:1px solid var(--divider-color);border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color)}' +
      'input[type=color]{height:42px;padding:4px;cursor:pointer}' +
      'input[type=checkbox]{width:18px;height:18px;padding:0;align-self:flex-start;accent-color:#f5c542;cursor:pointer}' +
      '.section{grid-column:1/-1;margin-top:5px;padding-top:9px;border-top:1px solid var(--divider-color);font-weight:600;color:var(--primary-text-color)}' +
      'small{grid-column:1/-1;color:var(--secondary-text-color);line-height:1.4}' +
      '@media(max-width:560px){.fields{grid-template-columns:1fr}}' +
      '</style><div class="fields">' +
      fields.map(([key, label, type], index) => {
        const heading = index === 6 ? '<div class="section">Налаштування кольорів</div>' :
          (index === 16 ? '<div class="section">Неонова підсвітка</div>' :
          (index === 18 ? '<div class="section">Налаштування шкали</div>' : ''));
        const rawValue = this._config[key];
        const value = rawValue === undefined || rawValue === null ? '' : rawValue;
        const inputAttrs = type === 'checkbox'
          ? (value !== false ? ' checked' : '')
          : ' value="' + this._escape(type === 'color' && !value ? '#ffffff' : value) + '"' +
            (type === 'number' ? ' min="' + (key === 'neon_glow' ? '0' : (key === 'label_interval' ? '5' : '1')) + '" max="' + (key === 'neon_glow' ? '20' : '50') + '" step="1"' : '');
        return heading + '<label>' + label + '<input data-key="' + key + '" type="' + type + '"' + inputAttrs + '></label>';
      }).join('') +
      '<small>Неонову підсвітку можна повністю вмикати та вимикати. Інтенсивність задається окремо від перемикача: 0–20 px. Крок поділок і цифр задається у відсотках.</small></div>';
    this.shadowRoot.querySelectorAll('input').forEach(input => {
      input.addEventListener('change', event => {
        const key = event.target.dataset.key;
        const type = event.target.type;
        this._config[key] = type === 'checkbox' ? event.target.checked :
          (type === 'number' ? Math.max(key === 'neon_glow' ? 0 : (key === 'label_interval' ? 5 : 1), Math.min(key === 'neon_glow' ? 20 : 50, Math.round(Number(event.target.value) || 0))) : event.target.value);
        this.dispatchEvent(new CustomEvent('config-changed', {
          detail: { config: this._config },
          bubbles: true,
          composed: true,
        }));
      });
    });
  }
}
if (!customElements.get('rosty-battery-card')) {
  customElements.define('rosty-battery-card', RostyBatteryCard);
}
if (!customElements.get('rosty-battery-card-editor')) {
  customElements.define('rosty-battery-card-editor', RostyBatteryCardEditor);
}
window.customCards = window.customCards || [];
if (!window.customCards.some(card => card.type === 'rosty-battery-card')) {
  window.customCards.push({
    type: 'rosty-battery-card',
    name: 'Rosty Battery Card',
    description: 'Dark semicircle battery gauge with SOC, voltage, current, power and remaining capacity.',
    preview: true,
  });
}
console.info('%c ROSTY-BATTERY-CARD %c v' + VERSION,
  'color:white;background:#bd78a8;font-weight:bold;',
  'color:#bd78a8;background:transparent;');
