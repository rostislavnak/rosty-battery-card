/* Rosty Battery Card — Home Assistant dashboard card */
const VERSION = '1.7.4';

class RostyBatteryCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
  }

  setConfig(config) {
    const input = { ...(config || {}) };
    if (!input.soc && Array.isArray(input.entities) && input.entities.length) input.soc = input.entities[0];
    if (!input.soc) throw new Error('Rosty Battery Card: set the SOC entity using soc or entities[0].');
    this._config = {
      name: 'Battery',
      style: 'needle',
      min: 0,
      max: 100,
      soc: '',
      voltage: '',
      current: '',
      power: '',
      flow_animation_enabled: true,
      charging_direction: 'positive',
      current_threshold: 0.5,
      charging_color: '#39ed76',
      discharging_color: '#12b8ff',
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
      ...input,
    };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  get hass() { return this._hass; }
  getCardSize() { return 5; }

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
    const raw = String(value || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
    const named = {
      red: '#ef4444', amber: '#f59e0b', orange: '#f97316', yellow: '#f5c542',
      green: '#22c55e', lime: '#84cc16', blue: '#3b82f6', cyan: '#06b6d4',
      purple: '#a855f7', pink: '#ec4899', white: '#ffffff', grey: '#9ca3af', gray: '#9ca3af'
    };
    return named[raw.toLowerCase()] || fallback;
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const c = this._config;
    const socState = this._state(c.soc);
    const voltageState = this._state(c.voltage);
    const currentState = this._state(c.current);
    const powerState = this._state(c.power);
    const capacityState = this._state(c.capacity);
    const rawSoc = socState ? socState.value : Number(c.min ?? 0);
    const minValue = Number.isFinite(Number(c.min)) ? Number(c.min) : 0;
    const maxValue = Number.isFinite(Number(c.max)) && Number(c.max) > minValue ? Number(c.max) : 100;
    const rangeValue = maxValue - minValue;
    const soc = Math.max(0, Math.min(100, ((rawSoc - minValue) / rangeValue) * 100));
    const voltage = voltageState ? voltageState.value : null;
    const current = currentState ? currentState.value : null;
    const power = powerState ? powerState.value :
      (voltage !== null && current !== null ? voltage * current : null);
    const chargingDirection = String(c.charging_direction || 'positive').toLowerCase() === 'negative' ? -1 : 1;
    const currentThreshold = Math.max(0, Number(c.current_threshold ?? 0.5) || 0);
    const directedCurrent = current === null ? null : current * chargingDirection;
    const flowAnimationEnabled = c.flow_animation_enabled !== false;
    const flowState = !flowAnimationEnabled || directedCurrent === null ? 'idle' :
      (directedCurrent > currentThreshold ? 'charging' : (directedCurrent < -currentThreshold ? 'discharging' : 'idle'));
    const flowColor = flowState === 'charging'
      ? this._validColor(c.charging_color, '#39ed76')
      : this._validColor(c.discharging_color, '#12b8ff');
    const flowLabel = flowState === 'charging' ? 'Заряджання' : (flowState === 'discharging' ? 'Розряджання' : 'Очікування');
    const batteryIconClass = 'battery-symbol ' + flowState;
    const batteryIconColor = flowState === 'charging' ? '#39ed76' : (flowState === 'discharging' ? '#12b8ff' : '#7cff9e');
    const batteryIconStyle = 'color:' + batteryIconColor + ';animation-delay:' + badgePhase.toFixed(3) + 's';
    const clockSeconds = Date.now() / 1000;
    const wavePhase = -(clockSeconds % 1.8);
    const badgePhase = -(clockSeconds % (flowState === 'discharging' ? 2 : 1.8));
    const defaultSeverity = [
      { from: minValue, color: c.low_color || '#f05b70', label: 'Low' },
      { from: minValue + rangeValue * 0.3, color: c.normal_color || '#f5c542', label: 'Normal' },
      { from: minValue + rangeValue * 0.7, color: c.full_color || '#55c98a', label: 'High' },
    ];
    const severitySource = Array.isArray(c.severity) && c.severity.length ? c.severity : defaultSeverity;
    let severityBands = severitySource
      .map(item => ({
        from: Number(item.from),
        color: this._validColor(item.color, '#f5c542'),
        label: typeof item.label === 'string' ? item.label : '',
      }))
      .filter(item => Number.isFinite(item.from) && item.from < maxValue)
      .sort((a, b) => a.from - b.from);
    severityBands = severityBands.filter((item, index, arr) => index === arr.findIndex(other => other.from === item.from));
    if (!severityBands.length) severityBands = [{ from: minValue, color: this._validColor(c.normal_color, '#f5c542'), label: '' }];
    if (severityBands[0].from > minValue) severityBands.unshift({ ...severityBands[0], from: minValue });
    severityBands = severityBands.map((item, index, arr) => ({
      ...item,
      start: Math.max(minValue, item.from),
      end: Math.min(maxValue, index + 1 < arr.length ? arr[index + 1].from : maxValue),
    })).filter(item => item.end > item.start);
    const activeBand = [...severityBands].reverse().find(item => rawSoc >= item.start) || severityBands[0];
    const color = activeBand ? activeBand.color : this._validColor(c.normal_color, '#f5c542');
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
    const status = !socState ? 'Немає даних' : (activeBand && activeBand.label ? activeBand.label : 'У роботі');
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
    const severityPositions = severityBands.map(item => ((item.start - minValue) / rangeValue) * 100);
    severityPositions.forEach(position => tickValues.push(position));
    const uniqueTickValues = [...new Set(tickValues.map(value => Math.round(value * 100) / 100))].sort((a, b) => a - b);
    const isSeverityPosition = p => severityPositions.some(value => Math.abs(value - p) < 0.001);
    const tickMarkup = showTicks ? uniqueTickValues.map(p => {
      const major = p % labelInterval === 0 || isSeverityPosition(p) || p === 100;
      const a = pointAt(p, 115), b = pointAt(p, major ? 126 : 121);
      return '<line x1="' + a.x.toFixed(2) + '" y1="' + a.y.toFixed(2) + '" x2="' + b.x.toFixed(2) + '" y2="' + b.y.toFixed(2) + '" stroke="' + tickColor + '" stroke-width="' + (major ? 1.8 : 1) + '" stroke-linecap="round" opacity="' + (major ? '0.95' : '0.55') + '"/>';
    }).join('') : '';
    const labelValues = new Set([0, 50, 100, ...severityPositions.map(value => Math.round(value * 100) / 100)]);
    for (let p = 0; p <= 100; p += labelInterval) labelValues.add(p);
    const scaleMarkup = showLabels ? Array.from(labelValues).sort((a, b) => a - b).map(p => {
      const pt = pointAt(p, 88);
      const y = (p === 0 || p === 100) ? pt.y + 15 : pt.y - 5;
      const scaleValue = minValue + (p / 100) * rangeValue;
      const digits = Number.isInteger(scaleValue) ? 0 : 1;
      return '<text x="' + pt.x.toFixed(2) + '" y="' + y.toFixed(2) + '" text-anchor="middle" fill="' + mutedColor + '" font-size="9" font-weight="600">' + this._format(scaleValue, digits) + '</text>';
    }).join('') : '';
    const zoneMarkup = severityBands.map(item => {
      const fromPercent = ((item.start - minValue) / rangeValue) * 100;
      const toPercent = ((item.end - minValue) / rangeValue) * 100;
      return '<path class="zone" d="' + arcPath(fromPercent, toPercent, radius) + '" style="stroke:' + item.color + ';' + zoneGlow(item.color) + '"/>';
    }).join('');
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
    const activeFlow = flowState !== 'idle';
    const flowStatusMarkup = activeFlow || c.show_status
      ? '<div class="state-badge ' + flowState + '" style="animation-delay:' + badgePhase.toFixed(3) + 's"><span class="state-icon">' + (flowState === 'charging' ? 'ϟ' : (flowState === 'discharging' ? '↓' : '•')) + '</span>' + flowLabel + '</div>'
      : '';
    const leftEndpointColor = this._validColor(severityBands[0] && severityBands[0].color, lowZoneColor);
    const rightEndpointColor = this._validColor(severityBands[severityBands.length - 1] && severityBands[severityBands.length - 1].color, fullZoneColor);
    const leftEndpoint = pointAt(0, radius);
    const rightEndpoint = pointAt(100, radius);
    const gaugeEndpointMarkup =
      '<circle class="gauge-endpoint" cx="' + leftEndpoint.x.toFixed(2) + '" cy="' + leftEndpoint.y.toFixed(2) + '" r="6" fill="' + leftEndpointColor + '"/>' +
      '<circle class="gauge-endpoint" cx="' + rightEndpoint.x.toFixed(2) + '" cy="' + rightEndpoint.y.toFixed(2) + '" r="6" fill="' + rightEndpointColor + '"/>';
    const waveMarkup = activeFlow
      ? '<div class="energy-wave ' + flowState + '"><svg viewBox="0 0 300 28" preserveAspectRatio="none" aria-hidden="true"><path style="animation-delay:' + wavePhase.toFixed(3) + 's" d="M4 19 C22 18 28 11 45 13 S68 22 86 16 S111 5 130 11 S155 22 174 15 S200 7 218 12 S245 22 262 15 S283 10 296 12"/></svg></div>'
      : '';

    this.shadowRoot.innerHTML =
      '<style>' +
      ':host{display:block;color:' + textColor + '}' +
      'ha-card{box-sizing:border-box;overflow:hidden;position:relative;padding:20px 20px 16px;border-radius:24px;border:1px solid #173449;background:linear-gradient(145deg,#07131d 0%, ' + backgroundColor + ' 55%, #03080d 100%);color:' + textColor + ';box-shadow:0 0 0 1px #0b1e2b,0 12px 34px #0008}' +
      '.head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:54px;margin-bottom:4px}' +
      '.title-wrap{display:flex;align-items:center;gap:13px;min-width:0}' +
      '.battery-symbol{width:42px;height:56px;flex:none;color:#7cff9e;filter:drop-shadow(0 0 4px currentColor) drop-shadow(0 0 9px currentColor)}' +
      '.battery-symbol.charging{animation:batteryChargePulse 1.7s ease-in-out infinite}' +
      '.battery-symbol.discharging{animation:batteryDischargePulse 1.7s ease-in-out infinite}' +
      '@keyframes batteryChargePulse{0%,100%{color:#39ed76;opacity:.78;transform:scale(1);filter:drop-shadow(0 0 4px #39ed76) drop-shadow(0 0 9px #39ed76)}50%{color:#a0ffb8;opacity:1;transform:scale(1.07);filter:drop-shadow(0 0 8px #39ed76) drop-shadow(0 0 18px #39ed76)}}' +
      '@keyframes batteryDischargePulse{0%,100%{color:#12b8ff;opacity:.78;transform:scale(1);filter:drop-shadow(0 0 4px #12b8ff) drop-shadow(0 0 9px #12b8ff)}50%{color:#9beaff;opacity:1;transform:scale(1.07);filter:drop-shadow(0 0 8px #12b8ff) drop-shadow(0 0 18px #12b8ff)}}' +
      '.name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:clamp(20px,4vw,29px);font-weight:650;letter-spacing:.01em;text-transform:none}' +
      '.status{flex:none;border:1px solid ' + color + '66;border-radius:30px;padding:4px 8px;color:' + color + ';font-size:10px;letter-spacing:.06em}' +
      '.state-badge{display:flex;align-items:center;gap:8px;flex:none;border-radius:30px;padding:8px 15px;font-size:clamp(12px,2.2vw,16px);font-weight:750;letter-spacing:.01em;white-space:nowrap}' +
      '.state-badge .state-icon{font-size:21px;line-height:1}' +
      '.state-badge.charging{color:#8dffb6;background:#06351d;border:1px solid #168c49;box-shadow:0 0 12px #16d76566,0 0 24px #16d76522;animation:badgePulse 1.8s ease-in-out infinite}' +
      '.is-charging{border-color:#146b3a;box-shadow:0 0 0 1px #0b1e2b,0 0 22px #20e86b1c,0 12px 34px #0008}' +
      '.state-badge.discharging{color:#8be3ff;background:#062b3d;border:1px solid #087db2;box-shadow:0 0 12px #12b8ff66,0 0 24px #12b8ff22;animation:badgePulse 2s ease-in-out infinite}' +
      '.is-discharging{border-color:#075783;box-shadow:0 0 0 1px #0b1e2b,0 0 22px #12b8ff1c,0 12px 34px #0008}' +
      '.state-badge.idle{color:' + mutedColor + ';background:' + panelColor + ';border:1px solid ' + trackColor + '}' +
      '.gauge{display:block;width:100%;max-width:430px;margin:5px auto -1px;overflow:visible}' +
      '.track{fill:none;stroke:' + trackColor + ';stroke-width:13;stroke-linecap:round}' +
      '.zone{fill:none;stroke-width:13;stroke-linecap:butt}' +
      '.zone{stroke-width:13;stroke-linecap:butt;fill:none}' +
      '.gauge-endpoint{filter:drop-shadow(0 0 5px currentColor) drop-shadow(0 0 12px currentColor)}' +
      '.energy-wave{height:28px;margin:10px 7px 0;opacity:.95}' +
      '.energy-wave svg{width:100%;height:100%;overflow:visible}' +
      '.energy-wave path{fill:none;stroke-width:3;stroke-linecap:round;stroke-dasharray:12 14;animation:waveDash 1.8s linear infinite}' +
      '.energy-wave.charging path{stroke:#39ed76;filter:drop-shadow(0 0 4px #39ed76) drop-shadow(0 0 9px #39ed76)}' +
      '.energy-wave.discharging path{stroke:#12b8ff;filter:drop-shadow(0 0 4px #12b8ff) drop-shadow(0 0 9px #12b8ff)}' +
      '@keyframes badgePulse{0%,100%{filter:brightness(.92)}50%{filter:brightness(1.22)}}' +
      '@keyframes waveDash{from{stroke-dashoffset:0}to{stroke-dashoffset:-40}}' +
      '.percent{fill:' + textColor + ';font-size:43px;font-weight:750;text-anchor:middle;font-variant-numeric:tabular-nums}' +
      '.caption{fill:' + mutedColor + ';font-size:9px;letter-spacing:2.2px;text-anchor:middle}' +
      '.metrics-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;margin-top:9px;container-type:inline-size}' +
      '.metric-tile{box-sizing:border-box;min-width:0;min-height:82px;border-radius:18px;border:1px solid #172f40;background:linear-gradient(145deg,#0a1722 0%, ' + panelColor + ' 100%);padding:9px 10px;display:flex;align-items:center;gap:8px;text-align:left;box-shadow:inset 0 1px 0 #ffffff08}' +
      '.metric-icon{width:28px;height:28px;flex:none;display:grid;place-items:center;color:#69dcff;filter:drop-shadow(0 0 5px #42cfff88)}' +
      '.metric-icon svg{width:26px;height:26px;display:block;fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}' +
      '.metric-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}' +
      '.metric-label{color:#aebdcb;font-size:clamp(10px,1.7vw,13px);letter-spacing:.02em}' +
      '.metric-value{color:' + textColor + ';font-size:clamp(12px,2vw,20px);font-weight:650;letter-spacing:-.025em;white-space:nowrap;overflow:hidden;text-overflow:clip;font-variant-numeric:tabular-nums}' +
      '@supports (font-size:1cqw){.metric-value{font-size:clamp(12px,4.6cqw,20px)}}' +
      '.metric-tile.current.charging .metric-value,.metric-tile.power.charging .metric-value{color:#69f18b;text-shadow:0 0 9px #39ed7666}' +
      '.metric-tile.current.discharging .metric-value,.metric-tile.power.discharging .metric-value{color:#55d7ff;text-shadow:0 0 9px #12b8ff66}' +
      '.metric-tile.current.charging .metric-icon,.metric-tile.power.charging .metric-icon{color:#69f18b;filter:drop-shadow(0 0 6px #39ed76aa)}' +
      '.metric-tile.current.discharging .metric-icon,.metric-tile.power.discharging .metric-icon{color:#55d7ff;filter:drop-shadow(0 0 6px #12b8ffaa)}' +
      '.metric-tile.capacity .metric-icon{color:#70caff}' +
      '@media(max-width:420px){.metric-tile{min-height:74px;padding:8px;gap:6px}.metric-icon{width:24px;height:24px}.metric-icon svg{width:23px;height:23px}.metric-value{font-size:clamp(12px,3.8vw,16px)}}' +
      '@supports (font-size:1cqw){@media(max-width:420px){.metric-value{font-size:clamp(11px,4.2cqw,16px)}}}' +
      '@media(prefers-reduced-motion:reduce){.zone{transition:none}.energy-wave path,.state-badge,.battery-symbol{animation:none!important}.battery-symbol{transform:none!important}}' +
      '</style>' +
      '<ha-card class="' + (activeFlow ? 'is-' + flowState : 'is-idle') + '">' +
      '<div class="head"><div class="title-wrap">' +
      '<svg class="' + batteryIconClass + '" style="' + batteryIconStyle + '" viewBox="0 0 48 64" aria-hidden="true"><rect x="12" y="8" width="24" height="49" rx="5" fill="none" stroke="currentColor" stroke-width="4"/><path d="M19 4h10v5H19z" fill="currentColor"/><path d="M27 17 18 34h8l-3 13 10-19h-8z" fill="currentColor" stroke="none"/></svg>' +
      '<div class="name">' + this._escape(c.name) + '</div></div>' +
      flowStatusMarkup + '</div>' +
      '<svg class="gauge" viewBox="0 0 300 202" role="img" aria-label="Спідометр заряду батареї ' + this._format(soc, 1) + ' відсотків">' +
      '<path class="track" d="' + arcPath(0, 100, radius) + '"/>' +
      zoneMarkup +
      gaugeEndpointMarkup +
      '<g class="ticks">' + tickMarkup + '</g>' +
      '<g class="scale-labels">' + scaleMarkup + '</g>' +
      '<g class="needle">' + needleMarkup + '</g>' +
      '<text class="percent" x="150" y="177">' + (socState ? this._format(rawSoc, 1) + '%' : '—') + '</text>' +
      '<text class="caption" x="150" y="193">STATE OF CHARGE</text></svg>' +
      '<div class="metrics-grid">' +
      '<div class="metric-tile voltage"><div class="metric-icon"><svg viewBox="0 0 32 32"><rect x="9" y="5" width="14" height="23" rx="2"/><path d="M13 3h6M12 10h8M12 15h8M12 20h8"/></svg></div><div class="metric-info"><div class="metric-label">Напруга</div><div class="metric-value">' + unitValue(voltage, voltageState ? voltageState.unit || 'V' : 'V', 2) + '</div></div></div>' +
      '<div class="metric-tile current ' + flowState + '"><div class="metric-icon"><svg viewBox="0 0 32 32"><path d="M5 16h20M19 9l7 7-7 7"/><path d="M8 10H5a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h3"/></svg></div><div class="metric-info"><div class="metric-label">Струм</div><div class="metric-value">' + unitValue(current, currentState ? currentState.unit || 'A' : 'A', 2) + '</div></div></div>' +
      '<div class="metric-tile power ' + flowState + '"><div class="metric-icon"><svg viewBox="0 0 32 32"><path d="M18 2 7 18h8l-1 12 12-18h-8z" fill="currentColor" stroke="none"/></svg></div><div class="metric-info"><div class="metric-label">Потужність</div><div class="metric-value">' + unitValue(power, powerState ? powerState.unit || 'W' : 'W', 0) + '</div></div></div>' +
      '<div class="metric-tile capacity"><div class="metric-icon"><svg viewBox="0 0 32 32"><ellipse cx="16" cy="7" rx="11" ry="4"/><path d="M5 7v8c0 2 5 4 11 4s11-2 11-4V7M5 15v9c0 2 5 4 11 4s11-2 11-4v-9"/></svg></div><div class="metric-info"><div class="metric-label">Ємність</div><div class="metric-value">' + unitValue(capacityState ? capacityState.value : null, capacityState ? capacityState.unit || 'Ah' : 'Ah', 1) + '</div></div></div>' +
      '</div>' +
      waveMarkup +
      '</ha-card>';
  }

  static getConfigElement() {
    return document.createElement('rosty-battery-card-editor');
  }

  static getStubConfig() {
    return {
      name: 'Акумулятор 280 Ah',
      style: 'needle',
      min: 0,
      max: 100,
      soc: 'sensor.battery_280_soc',
      voltage: 'sensor.battery_280_voltage',
      current: 'sensor.battery_280_current',
      power: 'sensor.battery_280_power',
      flow_animation_enabled: true,
      charging_direction: 'positive',
      current_threshold: 0.5,
      charging_color: '#39ed76',
      discharging_color: '#12b8ff',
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
    const incoming = { ...(config || {}) };
    if (!incoming.soc && Array.isArray(incoming.entities) && incoming.entities.length) {
      incoming.soc = incoming.entities[0];
    }
    this._config = {
      style: 'needle',
      min: 0,
      max: 100,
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
      flow_animation_enabled: true,
      charging_direction: 'positive',
      current_threshold: 0.5,
      charging_color: '#39ed76',
      discharging_color: '#12b8ff',
      neon_glow_enabled: true,
      neon_glow: 8,
      tick_interval: 5,
      label_interval: 10,
      show_ticks: true,
      show_labels: true,
      ...incoming,
    };
    if (this._rendered) {
      this._syncControls();
    } else {
      this._render();
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._rendered) {
      this._render();
      return;
    }
    // Home Assistant sends a new hass object on every state change.
    // Update picker references only; never rebuild the editor while a
    // user is typing, choosing a color, or searching for an entity.
    this._updatePickerHass();
  }

  _escape(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  _dispatchConfigChanged() {
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: { ...this._config } },
      bubbles: true,
      composed: true,
    }));
  }

  _updatePickerHass() {
    if (!this.shadowRoot) return;
    this.shadowRoot.querySelectorAll('ha-entity-picker').forEach(picker => {
      picker.hass = this._hass;
    });
  }

  _syncControls() {
    if (!this.shadowRoot) return;
    const active = this.shadowRoot.activeElement;
    this.shadowRoot.querySelectorAll('[data-key]').forEach(control => {
      if (control === active) return;
      const key = control.dataset.key;
      if (key === 'severity_json') {
        control.value = Array.isArray(this._config.severity)
          ? JSON.stringify(this._config.severity, null, 2)
          : '';
        return;
      }
      const value = this._config[key];
      if (control.type === 'checkbox') {
        control.checked = value !== false;
      } else {
        control.value = value === undefined || value === null ? '' : value;
      }
    });
  }

  _render() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    if (!this._config || !this._hass || this._rendered) return;

    const fields = [
      ['name', 'Назва картки', 'text'],
      ['soc', 'SOC — заряд, %', 'entity'],
      ['voltage', 'Напруга', 'entity'],
      ['current', 'Струм', 'entity'],
      ['power', 'Потужність (необов’язково)', 'entity'],
      ['flow_animation_enabled', 'Увімкнути анімацію заряджання/розряджання', 'checkbox'],
      ['charging_direction', 'Заряджання при струмі', 'select'],
      ['current_threshold', 'Поріг визначення струму (A)', 'number'],
      ['charging_color', 'Колір анімації заряджання', 'color'],
      ['discharging_color', 'Колір анімації розряджання', 'color'],
      ['capacity', 'Залишкова ємність (необов’язково)', 'entity'],
      ['style', 'Стиль шкали (needle)', 'text'],
      ['min', 'Мінімум шкали', 'number'],
      ['max', 'Максимум шкали', 'number'],
      ['severity_json', 'Зони кольорів (JSON)', 'textarea'],
      ['low_color', 'Колір червоної зони', 'color'],
      ['normal_color', 'Колір жовтої зони', 'color'],
      ['full_color', 'Колір зеленої зони', 'color'],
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
      'textarea{box-sizing:border-box;width:100%;min-width:0;min-height:118px;padding:9px;border:1px solid var(--divider-color);border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color);font:12px/1.4 monospace;resize:vertical}' +
      '.wide{grid-column:1/-1}' +
      'label{display:flex;flex-direction:column;justify-content:center;gap:5px;min-width:0;color:var(--primary-text-color);font-size:13px}' +
      'input{box-sizing:border-box;width:100%;min-width:0;padding:9px;border:1px solid var(--divider-color);border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color)}' +
      'input[type=color]{height:42px;padding:4px;cursor:pointer}' +
      'input[type=checkbox]{width:18px;height:18px;padding:0;align-self:flex-start;accent-color:#f5c542;cursor:pointer}' +
      'ha-entity-picker{display:block;width:100%;--ha-generic-picker-width:min(420px, 80vw)}' +
      'select{box-sizing:border-box;width:100%;min-width:0;padding:9px;border:1px solid var(--divider-color);border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color)}' +
      '.section{grid-column:1/-1;margin-top:5px;padding-top:9px;border-top:1px solid var(--divider-color);font-weight:600;color:var(--primary-text-color)}' +
      'small{grid-column:1/-1;color:var(--secondary-text-color);line-height:1.4}' +
      '@media(max-width:560px){.fields{grid-template-columns:1fr}}' +
      '</style><div class="fields">' +
      fields.map(([key, label, type]) => {
        const heading = key === 'severity_json' ? '<div class="section">Налаштування зон SOC (severity)</div>' :
          (key === 'flow_animation_enabled' ? '<div class="section">Анімація заряджання / розряджання</div>' :
          (key === 'low_color' ? '<div class="section">Налаштування кольорів</div>' :
          (key === 'neon_glow_enabled' ? '<div class="section">Неонова підсвітка</div>' :
          (key === 'tick_interval' ? '<div class="section">Налаштування шкали</div>' : ''))));
        const rawValue = this._config[key];
        const value = rawValue === undefined || rawValue === null ? '' : rawValue;

        if (type === 'entity') {
          return heading + '<div class="entity-field" data-entity-key="' + key + '"></div>';
        }
        if (type === 'select') {
          const selected = value || 'positive';
          return heading + '<label>' + label + '<select data-key="' + key + '">' +
            '<option value="positive"' + (selected === 'positive' ? ' selected' : '') + '>Позитивний струм (+A)</option>' +
            '<option value="negative"' + (selected === 'negative' ? ' selected' : '') + '>Негативний струм (-A)</option>' +
            '</select></label>';
        }
        if (type === 'textarea') {
          const severityText = Array.isArray(this._config.severity)
            ? JSON.stringify(this._config.severity, null, 2)
            : '';
          return heading +
            '<label class="wide">' + label +
            '<textarea data-key="severity_json" placeholder="[{&quot;from&quot;:0,&quot;color&quot;:&quot;red&quot;,&quot;label&quot;:&quot;Low&quot;},{&quot;from&quot;:20,&quot;color&quot;:&quot;amber&quot;},{&quot;from&quot;:50,&quot;color&quot;:&quot;green&quot;}]">' +
            this._escape(severityText) + '</textarea></label>';
        }

        const inputAttrs = type === 'checkbox'
          ? (value !== false ? ' checked' : '')
          : ' value="' + this._escape(type === 'color' && !value ? '#ffffff' : value) + '"' +
            (type === 'number'
              ? ' min="' + (key === 'neon_glow' ? '0' : (key === 'label_interval' ? '5' : '')) +
                '" max="' + (key === 'neon_glow' ? '20' : '50') + '" step="1"'
              : '');
        return heading + '<label>' + label +
          '<input data-key="' + key + '" type="' + type + '"' + inputAttrs + '></label>';
      }).join('') +
      '<small>Анімація автоматично визначає заряджання та розряджання за знаком струму. За замовчуванням позитивний струм означає заряджання; поріг допомагає уникнути мерехтіння біля нуля.</small>' +
      '</div>';

    // Replace each entity placeholder with Home Assistant's searchable entity picker.
    this.shadowRoot.querySelectorAll('[data-entity-key]').forEach(container => {
      const key = container.dataset.entityKey;
      const label = fields.find(field => field[0] === key)[1];
      const picker = document.createElement('ha-entity-picker');
      picker.setAttribute('label', label);
      picker.setAttribute('include-domains', '["sensor"]');
      picker.setAttribute('allow-custom-entity', '');
      picker.setAttribute('show-entity-id', '');
      picker.setAttribute('placeholder', 'Пошук сенсора...');
      picker.hass = this._hass;
      picker.value = this._config[key] || '';
      picker.dataset.key = key;
      picker.addEventListener('value-changed', event => {
        const value = event.detail && event.detail.value ? event.detail.value : '';
        this._config[key] = value;
        if (key === 'soc' && Array.isArray(this._config.entities)) {
          this._config.entities = [value, ...this._config.entities.slice(1)];
        }
        this._dispatchConfigChanged();
      });
      container.replaceChildren(picker);
    });

    this.shadowRoot.querySelectorAll('input, textarea, select').forEach(input => {
      input.addEventListener('change', event => {
        const key = event.target.dataset.key;
        const type = event.target.type;
        if (key === 'severity_json') {
          const raw = event.target.value.trim();
          if (!raw) {
            delete this._config.severity;
          } else {
            try {
              const parsed = JSON.parse(raw);
              if (!Array.isArray(parsed) || parsed.some(item => !item || !Number.isFinite(Number(item.from)) || typeof item.color !== 'string')) {
                event.target.setCustomValidity('Потрібен JSON-масив об’єктів із from та color.');
                event.target.reportValidity();
                return;
              }
              event.target.setCustomValidity('');
              this._config.severity = parsed;
            } catch (error) {
              event.target.setCustomValidity('Перевір синтаксис JSON.');
              event.target.reportValidity();
              return;
            }
          }
        } else if (type === 'checkbox') {
          this._config[key] = event.target.checked;
        } else if (type === 'number') {
          this._config[key] = Number(event.target.value);
        } else {
          this._config[key] = event.target.value;
        }
        this._dispatchConfigChanged();
      });
    });

    this._rendered = true;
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
