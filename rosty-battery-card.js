/* Rosty Battery Card — Home Assistant dashboard card */
const VERSION = '1.2.0';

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
      normal_color: '#ec91c2',
      full_color: '#55c98a',
      background_color: '#171719',
      panel_color: '#25252a',
      track_color: '#34343c',
      text_color: '#ffffff',
      muted_color: '#a8a8b0',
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
    const color = soc <= 15
      ? this._validColor(c.low_color, '#f05b70')
      : (soc >= 95 ? this._validColor(c.full_color, '#55c98a') : this._validColor(c.normal_color, '#ec91c2'));
    const backgroundColor = this._validColor(c.background_color, '#171719');
    const panelColor = this._validColor(c.panel_color, '#25252a');
    const trackColor = this._validColor(c.track_color, '#34343c');
    const textColor = this._validColor(c.text_color, '#ffffff');
    const mutedColor = this._validColor(c.muted_color, '#a8a8b0');
    const status = !socState ? 'Немає даних' :
      (soc <= 15 ? 'Низький заряд' : (soc >= 95 ? 'Заряджено' : 'У роботі'));
    const total = 283;
    const filled = total * soc / 100;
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
      '.track{fill:none;stroke:' + trackColor + ';stroke-width:12;stroke-linecap:round}' +
      '.progress{fill:none;stroke:' + color + ';stroke-width:12;stroke-linecap:round;stroke-dasharray:' + filled + ' ' + total + ';transition:stroke-dasharray .45s ease,stroke .25s ease;filter:drop-shadow(0 0 5px ' + color + '55)}' +
      '.percent{fill:' + textColor + ';font-size:43px;font-weight:600;text-anchor:middle}' +
      '.caption{fill:' + mutedColor + ';font-size:9px;letter-spacing:2px;text-anchor:middle}' +
      '.metrics{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:-1px}' +
      '.metric,.power{min-width:0;border-radius:12px;background:' + panelColor + ';text-align:center}' +
      '.metric{padding:10px 7px 9px}.label{margin-bottom:5px;color:' + mutedColor + ';font-size:9px;letter-spacing:1.05px}' +
      '.value{overflow:hidden;color:' + textColor + ';font-size:clamp(16px,5vw,23px);font-weight:550;white-space:nowrap;text-overflow:ellipsis;font-variant-numeric:tabular-nums}' +
      '.power{margin-top:9px;padding:9px}.power .label{margin-bottom:2px}.power .value{font-size:26px}' +
      '.capacity{margin-top:8px;color:' + mutedColor + ';text-align:center;font-size:11px;letter-spacing:.02em}.capacity strong{color:' + textColor + ';font-weight:600;font-variant-numeric:tabular-nums}' +
      '@media(prefers-reduced-motion:reduce){.progress{transition:none}}' +
      '</style>' +
      '<ha-card>' +
      '<div class="head"><div class="name">' + this._escape(c.name) + '</div>' +
      (c.show_status ? '<div class="status">' + status + '</div>' : '') + '</div>' +
      '<svg class="gauge" viewBox="0 0 300 174" role="img" aria-label="Заряд батареї ' + this._format(soc, 1) + ' відсотків">' +
      '<path class="track" d="M 31 145 A 119 119 0 0 1 269 145" pathLength="283"/>' +
      '<path class="progress" d="M 31 145 A 119 119 0 0 1 269 145" pathLength="283"/>' +
      '<text class="percent" x="150" y="101">' + (socState ? this._format(soc, 1) + '%' : '—') + '</text>' +
      '<text class="caption" x="150" y="123">STATE OF CHARGE</text></svg>' +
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
      normal_color: '#ec91c2',
      full_color: '#55c98a',
      background_color: '#171719',
      panel_color: '#25252a',
      track_color: '#34343c',
      text_color: '#ffffff',
      muted_color: '#a8a8b0',
    };
  }
}

class RostyBatteryCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = {
      low_color: '#f05b70',
      normal_color: '#ec91c2',
      full_color: '#55c98a',
      background_color: '#171719',
      panel_color: '#25252a',
      track_color: '#34343c',
      text_color: '#ffffff',
      muted_color: '#a8a8b0',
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
      ['low_color', 'Колір дуги при SOC до 15%', 'color'],
      ['normal_color', 'Колір дуги при SOC 16–94%', 'color'],
      ['full_color', 'Колір дуги при SOC від 95%', 'color'],
      ['background_color', 'Колір фону картки', 'color'],
      ['panel_color', 'Колір блоків показників', 'color'],
      ['track_color', 'Колір незаповненої дуги', 'color'],
      ['text_color', 'Колір основного тексту', 'color'],
      ['muted_color', 'Колір підписів', 'color'],
    ];
    this.shadowRoot.innerHTML =
      '<style>' +
      '.fields{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}' +
      'label{display:flex;flex-direction:column;justify-content:center;gap:5px;min-width:0;color:var(--primary-text-color);font-size:13px}' +
      'input{box-sizing:border-box;width:100%;min-width:0;padding:9px;border:1px solid var(--divider-color);border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color)}' +
      'input[type=color]{height:42px;padding:4px;cursor:pointer}' +
      '.section{grid-column:1/-1;margin-top:5px;padding-top:9px;border-top:1px solid var(--divider-color);font-weight:600;color:var(--primary-text-color)}' +
      'small{grid-column:1/-1;color:var(--secondary-text-color);line-height:1.4}' +
      '@media(max-width:560px){.fields{grid-template-columns:1fr}}' +
      '</style><div class="fields">' +
      fields.map(([key, label, type], index) => {
        const heading = index === 6 ? '<div class="section">Налаштування кольорів</div>' : '';
        const value = this._config[key] || (type === 'color' ? '#ffffff' : '');
        return heading + '<label>' + label + '<input data-key="' + key + '" type="' + type + '" value="' + this._escape(value) + '"></label>';
      }).join('') +
      '<small>Зміни кольори за допомогою палітри. Колір дуги автоматично змінюється залежно від рівня заряду. У YAML також можна вказувати власні значення кольорів.</small></div>';
    this.shadowRoot.querySelectorAll('input').forEach(input => {
      input.addEventListener('change', event => {
        this._config[event.target.dataset.key] = event.target.value;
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
