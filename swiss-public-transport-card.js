import { LitElement, html, css } from 'https://unpkg.com/lit-element@2.0.1/lit-element.js?module';

const TRANSLATIONS = {
  en: {
    line: 'Line',
    time: 'Time',
    destination: 'Destination',
    platform: 'Plat.',
    info: 'Info',
    last_updated: 'last updated',
    just_now: 'just now',
    min_ago: '{min} min ago',
    in: 'in',
    min: 'min',
    sec: 'sec',
    no_departures: 'No departures',
    refresh: 'Refresh',
    stops: 'Stops',
    via: 'via',
    direct: 'direct',
    change: 'change',
    changes: 'changes',
  },
  it: {
    line: 'Linea',
    time: 'Ora',
    destination: 'Destinazione',
    platform: 'Bin.',
    info: 'Info',
    last_updated: 'ultimo aggiornamento',
    just_now: 'proprio ora',
    min_ago: '{min} min fa',
    in: 'tra',
    min: 'min',
    sec: 'sec',
    no_departures: 'Nessuna partenza',
    refresh: 'Aggiorna',
    stops: 'Fermate',
    via: 'via',
    direct: 'diretto',
    change: 'cambio',
    changes: 'cambi',
  },
  fr: {
    line: 'Ligne',
    time: 'Heure',
    destination: 'Destination',
    platform: 'Voie',
    info: 'Remarque',
    last_updated: 'dernière mise à jour',
    just_now: "à l'instant",
    min_ago: 'il y a {min} min',
    in: 'dans',
    min: 'min',
    sec: 'sec',
    no_departures: 'Aucun départ',
    refresh: 'Actualiser',
    stops: 'Arrêts',
    via: 'via',
    direct: 'direct',
    change: 'changement',
    changes: 'changements',
  },
  de: {
    line: 'Linie',
    time: 'Zeit',
    destination: 'Nach',
    platform: 'Gleis',
    info: 'Hinweis',
    last_updated: 'Zuletzt aktualisiert',
    just_now: 'gerade eben',
    min_ago: 'vor {min} Min.',
    in: 'in',
    min: 'Min.',
    sec: 'Sek.',
    no_departures: 'Keine Abfahrten',
    refresh: 'Aktualisieren',
    stops: 'Haltestellen',
    via: 'über',
    direct: 'direkt',
    change: 'Umstieg',
    changes: 'Umstiege',
  },
};

class SwissPublicTransportCard extends LitElement {
  static getConfigForm() {
    return {
      schema: [
        { name: 'title', required: true, selector: { text: {} } },
        {
          name: 'language',
          required: true,
          selector: {
            select: {
              options: [
                { value: 'en', label: 'English' },
                { value: 'de', label: 'Deutsch' },
                { value: 'fr', label: 'Français' },
                { value: 'it', label: 'Italiano' },
              ],
            },
          },
        },
        {
          name: 'devices',
          required: true,
          selector: {
            device: {
              multiple: true,
              filter: { integration: 'swiss_public_transport' },
            },
          },
        },
        {
          name: 'stops_entity',
          required: false,
          selector: { entity: { domain: 'sensor' } },
        },
        {
          name: 'max_stops',
          required: false,
          selector: { number: { min: 0, max: 60, mode: 'box' } },
        },
      ],
    };
  }

  static getStubConfig() {
    return {
      title: 'Departures',
      devices: [],
      language: 'en',
    };
  }
  static get properties() {
    return {
      hass: {},
      config: {},
    };
  }

  static get styles() {
    return css`
      :host {
        --spt-bg: #32347d;
        --spt-fg: #fffffe;
        --spt-accent: #ffcf41;
        --spt-red: #eb0000;
        --spt-rule: rgba(255, 255, 254, 0.22);
      }

      ha-card {
        background: var(--spt-bg);
        color: var(--spt-fg);
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        font-variant-numeric: tabular-nums;
        overflow: hidden;
        position: relative;
      }

      .logo {
        background: var(--spt-fg)
          url('https://brands.home-assistant.io/_/swiss_public_transport/logo.png') no-repeat left
          bottom / auto 95%;
        border-radius: 2px;
        height: 18px;
        position: absolute;
        right: 16px;
        top: 16px;
        width: 158px;
      }

      .title {
        font-size: 1rem;
        font-weight: bold;
        letter-spacing: 0.06em;
        margin: 14px 16px 0;
        max-width: calc(100% - 200px);
        overflow: hidden;
        text-overflow: ellipsis;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .board {
        padding: 0 16px 14px;
      }

      table {
        border-collapse: collapse;
        font-weight: bold;
        width: 100%;
      }

      th {
        color: rgba(255, 255, 254, 0.75);
        font-size: 0.7rem;
        font-weight: normal;
        letter-spacing: 0.08em;
        padding: 14px 8px 6px;
        text-align: left;
        text-transform: uppercase;
        white-space: nowrap;
      }

      tr.clickable {
        cursor: pointer;
        transition: background 0.15s ease-in-out;
      }

      tr.clickable:hover,
      tr.clickable:focus-visible {
        background: rgba(255, 255, 255, 0.12);
        outline: none;
      }

      td {
        border-top: 1px solid var(--spt-rule);
        padding: 9px 8px;
        vertical-align: middle;
        white-space: nowrap;
      }

      /* Destination column absorbs the leftover width and ellipsises. */
      th:nth-child(3),
      td:nth-child(3) {
        max-width: 0;
        overflow: hidden;
        width: 100%;
      }

      th:nth-child(4),
      td:nth-child(4) {
        text-align: right;
      }

      th:last-child,
      td:last-child {
        padding-right: 0;
        text-align: right;
      }

      .delay {
        color: var(--spt-accent);
        font-size: 0.75em;
        padding-left: 5px;
        vertical-align: super;
      }

      .name {
        font-size: 0.95rem;
        font-weight: bold;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .details {
        color: rgba(255, 255, 254, 0.7);
        font-size: 0.7rem;
        font-weight: normal;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .time {
        font-size: 1rem;
      }

      .platform {
        font-size: 1.15rem;
        font-weight: bold;
      }

      .line {
        background: var(--spt-fg);
        border-radius: 2px;
        box-sizing: border-box;
        color: #000;
        display: inline-block;
        font-size: 0.8rem;
        font-weight: bold;
        line-height: 1.25;
        min-width: 2.1em;
        padding: 2px 5px;
        text-align: center;
        vertical-align: middle;
        white-space: nowrap;
      }

      .B {
        color: #000;
      }

      .R {
        border: #000 1px solid;
        color: #000;
      }

      .RE {
        border: var(--spt-red) 1px solid;
        color: var(--spt-red);
      }

      .IC,
      .IR,
      .EC,
      .ICE,
      .TGV {
        background: var(--spt-red);
        color: var(--spt-fg);
      }

      .S,
      .SN {
        background: #0079c7;
        color: var(--spt-fg);
      }

      .info {
        font-size: 0.85rem;
        font-weight: normal;
      }

      .countdown-urgent {
        color: var(--spt-accent);
        font-weight: bold;
      }

      /* Stop sequence shown under the next departure. */
      tr.stops > td {
        border-top: none;
        padding: 0 8px 12px;
      }

      .journey {
        display: flex;
        flex-direction: column;
        gap: 0;
        margin-top: 2px;
      }

      .stop {
        align-items: baseline;
        display: grid;
        gap: 10px;
        grid-template-columns: 3.1em 14px 1fr auto;
        line-height: 1.5;
      }

      .stop-time {
        color: rgba(255, 255, 254, 0.85);
        font-size: 0.8rem;
        font-weight: bold;
        text-align: right;
      }

      /* The rail: a dot per stop, joined by a continuous vertical line. */
      .stop-rail {
        align-self: stretch;
        justify-self: center;
        position: relative;
        width: 14px;
      }

      .stop-rail::before {
        background: rgba(255, 255, 254, 0.45);
        content: '';
        inset: 0 auto 0 50%;
        position: absolute;
        transform: translateX(-50%);
        width: 2px;
      }

      .stop:first-child .stop-rail::before {
        top: 50%;
      }

      .stop:last-child .stop-rail::before {
        bottom: 50%;
      }

      .stop-dot {
        background: var(--spt-bg);
        border: 2px solid rgba(255, 255, 254, 0.75);
        border-radius: 50%;
        height: 7px;
        left: 50%;
        position: absolute;
        top: 0.55em;
        transform: translate(-50%, -50%);
        width: 7px;
      }

      .stop.terminus .stop-dot {
        background: var(--spt-fg);
        border-color: var(--spt-fg);
        height: 9px;
        width: 9px;
      }

      .stop-name {
        font-size: 0.82rem;
        font-weight: normal;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .stop.terminus .stop-name {
        font-weight: bold;
      }

      /* An elided run of stops: dash the rail above this dot. */
      .stop.gap .stop-rail::before {
        background: none;
        border-left: 2px dotted rgba(255, 255, 254, 0.45);
        width: 0;
      }

      /* A change of train: hollow accent dot and the new line beside the name. */
      .stop.change .stop-dot {
        background: var(--spt-bg);
        border-color: var(--spt-accent);
        height: 9px;
        width: 9px;
      }

      .stop.change .stop-name {
        font-weight: bold;
      }

      .stop-line {
        background: var(--spt-accent);
        border-radius: 2px;
        color: #000;
        font-size: 0.68rem;
        font-weight: bold;
        margin-left: 6px;
        padding: 1px 4px;
        vertical-align: 1px;
        white-space: nowrap;
      }

      .stop-platform {
        color: rgba(255, 255, 254, 0.7);
        font-size: 0.7rem;
        font-weight: normal;
      }

      .empty {
        color: rgba(255, 255, 254, 0.7);
        font-size: 0.85rem;
        padding: 18px 0 6px;
        text-align: center;
      }

      .footer {
        align-items: center;
        color: rgba(255, 255, 254, 0.75);
        display: flex;
        font-size: 0.7rem;
        justify-content: flex-end;
        padding-top: 10px;
      }

      .refresh-button {
        background: none;
        border: none;
        border-radius: 50%;
        color: var(--spt-fg);
        cursor: pointer;
        display: inline-flex;
        opacity: 0.7;
        padding: 2px 4px;
        transition: opacity 0.15s ease-in-out;
        vertical-align: middle;
      }

      .refresh-button:hover,
      .refresh-button:focus-visible {
        opacity: 1;
        outline: none;
      }

      @media (max-width: 420px) {
        .logo {
          display: none;
        }

        .title {
          max-width: calc(100% - 16px);
        }
      }
    `;
  }

  connectedCallback() {
    super.connectedCallback();
    // Tick once a second only while a countdown is on screen; otherwise the
    // board is static between integration updates and needs no re-render.
    this._interval = setInterval(() => {
      if (this._hasLiveCountdown()) this.requestUpdate();
    }, 1000);
  }

  _hasLiveCountdown() {
    if (!this._trips?.length) return false;
    const now = Date.now();
    return this._trips.some((trip) => {
      const diff = trip.time.getTime() - now;
      return diff > -60000 && diff < 3600000;
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this._interval);
  }

  _t(key, value) {
    const text = TRANSLATIONS[this.config.language]?.[key] || TRANSLATIONS.en[key] || key;
    return value !== undefined ? text.replace('{min}', value) : text;
  }

  update(changedProperties) {
    if (!this.hass?.entities || !this.hass?.devices) {
      super.update(changedProperties);
      return;
    }

    if (changedProperties.has('config') || !this._entitiesByDevice) {
      this._entitiesIds = Object.entries(this.hass.entities)
        .filter(([_, entity]) => this.config.devices.includes(entity.device_id))
        .map(([entityId, _]) => entityId);

      this._entitiesByDevice = Object.entries(this.hass.entities)
        .filter(([entityId, _]) => this._entitiesIds.includes(entityId))
        .reduce((acc, [entityId, { device_id, translation_key }]) => {
          if (!acc[device_id]) {
            acc[device_id] = {
              entities: {},
              link: this._sbbLink(this.hass.devices[device_id].name),
              name: this._destination(this.hass.devices[device_id].name),
            };
          }
          acc[device_id].entities[translation_key] = entityId;
          return acc;
        }, {});
    }

    if (changedProperties.has('hass')) {
      this._trips = Object.entries(this._entitiesByDevice)
        .flatMap(([_, { entities, link, name }]) => this._toTrip(entities, link, name))
        .sort((a, b) => a.time - b.time);

      const updateTimes = this._entitiesIds
        .map((entityId) => this.hass.states[entityId]?.last_updated)
        .filter(Boolean)
        .map((lastUpdated) => new Date(lastUpdated).getTime());
      this._lastUpdated = updateTimes.length ? Math.max(...updateTimes) : null;
    }
    super.update(changedProperties);
  }

  _countdown(time) {
    const diffSec = Math.floor((time - Date.now()) / 1000);
    if (diffSec < 0) return '';
    if (diffSec <= 60)
      return html`<span class="countdown-urgent"
        >${this._t('in')} ${diffSec} ${this._t('sec')}</span
      >`;
    return html`<span>${this._t('in')} ${Math.floor(diffSec / 60)} ${this._t('min')}</span>`;
  }

  _clock(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    return Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  _state(entityId) {
    const state = this.hass.states[entityId]?.state;
    return state === undefined || state === 'unknown' || state === 'unavailable' ? '' : state;
  }

  _time(entityId) {
    const state = this._state(entityId);
    return state ? new Date(state) : null;
  }

  _destination(deviceName) {
    // Device names are "<start> <destination>", but either station may be
    // multi-word, so prefer the integration's " - " / " > " separators and
    // fall back to dropping only the first word.
    const separated = deviceName.split(/\s+[-–>]\s+/);
    if (separated.length > 1) return separated[separated.length - 1].trim();
    const words = deviceName.trim().split(/\s+/);
    return words.length > 1 ? words.slice(1).join(' ') : deviceName.trim();
  }

  _sbbLink(deviceName) {
    const stops = deviceName
      .split(/\s+[-–>]\s+/)
      .map((part) => part.trim())
      .filter(Boolean);
    const query = (stops.length > 1 ? stops : deviceName.trim().split(/\s+/)).join('~');
    return `https://www.sbb.ch/${this.config.language}?stops=${encodeURIComponent(query)}&moment=dep`;
  }

  // The integration does not expose intermediate stops, so they come from an
  // optional REST sensor whose `stops` attribute holds the API's passList.
  // Flatten the REST sensor's legs into one stop list, marking where the train
  // changes. Each leg carries its own line, so a transfer is the boundary
  // between two consecutive legs.
  _stopsForLine(line) {
    const entityId = this.config.stops_entity;
    if (!entityId) return [];

    const connections = this.hass.states[entityId]?.attributes?.stops;
    if (!Array.isArray(connections)) return [];

    // Pick the connection whose first leg matches this departure's line.
    const candidates = connections
      .map((legs) => (Array.isArray(legs) ? legs.filter((l) => l?.stops?.length > 1) : []))
      .filter((legs) => legs.length);
    if (!candidates.length) return [];

    const connection =
      candidates.find((legs) => line && legs[0].line && legs[0].line.startsWith(line)) ||
      candidates[0];

    const stops = connection.flatMap((leg, legIndex) =>
      leg.stops.map((station, i) => ({
        station,
        platform: leg.plats?.[i] || '',
        time: leg.times?.[i] || leg.deps?.[i] || '',
        // The first stop of a later leg is where you change trains.
        change: legIndex > 0 && i === 0,
        line: legIndex > 0 && i === 0 ? this._lineLabel(leg.line) : '',
      }))
    );

    return this._collapse(stops);
  }

  // A bus route can call at fifty request stops, which no board should list.
  // Keep the endpoints and every change, and elide the rest.
  _collapse(stops) {
    const max = this.config.max_stops ?? 12;
    if (max === 0 || stops.length <= max) return stops;

    const keep = new Set([0, stops.length - 1]);
    stops.forEach((stop, i) => {
      if (stop.change) {
        keep.add(i);
        if (i > 0) keep.add(i - 1);
      }
    });

    // Spread any remaining budget evenly over the untouched stops.
    const remaining = max - keep.size;
    if (remaining > 0) {
      const free = stops.map((_, i) => i).filter((i) => !keep.has(i));
      const step = free.length / (remaining + 1);
      for (let n = 1; n <= remaining; n++) {
        const pick = free[Math.round(n * step) - 1];
        if (pick !== undefined) keep.add(pick);
      }
    }

    const sorted = [...keep].sort((a, b) => a - b);
    return sorted.map((index, n) => ({
      ...stops[index],
      // Mark a gap so the rail can show the omission.
      gapBefore: n > 0 && index - sorted[n - 1] > 1,
    }));
  }

  // The integration reports category + number, e.g. "SN013841" for a train whose
  // number is an internal 013841, or "BN12" for night bus line N12. SBB shows the
  // category alone in the first case and the line in the second, so drop a long
  // zero-padded number and keep a short designation.
  _details(trip) {
    const parts = [];
    if (trip.duration) parts.push(`${trip.duration} ${this._t('min')}`);
    const transfers = this._transfersLabel(trip.transfers);
    if (transfers) parts.push(transfers);
    return parts.join(' · ');
  }

  _transfersLabel(transfers) {
    const count = parseInt(transfers, 10);
    if (Number.isNaN(count)) return '';
    if (count === 0) return this._t('direct');
    return `${count} ${count === 1 ? this._t('change') : this._t('changes')}`;
  }

  _lineLabel(line) {
    if (!line) return '';
    const match = line.match(/^([A-Za-z]+)(.*)$/);
    if (!match) return line;
    const [, category, number] = match;
    if (!number) return category;
    return /^0\d+$/.test(number) || number.length > 3 ? category : category + number;
  }

  _toTrip(entities, link, name) {
    const line = this._state(entities.line);
    const delay = parseInt(this._state(entities.delay), 10);
    const durationMin = parseFloat(this._state(entities.trip_duration));

    return [
      {
        delay: Number.isNaN(delay) || delay === 0 ? '' : delay,
        duration: Number.isNaN(durationMin) ? '' : (60 * durationMin).toFixed(0),
        line: this._lineLabel(line),
        lineType: line.replace(/[0-9]/g, ''),
        link,
        name,
        platform: this._state(entities.platform),
        stops: this._stopsForLine(line),
        time: this._time(entities.departure0),
        transfers: this._state(entities.transfers),
      },
      { link, name, time: this._time(entities.departure1) },
      { link, name, time: this._time(entities.departure2) },
    ].filter((trip) => trip.time instanceof Date && !Number.isNaN(trip.time.getTime()));
  }

  _handleRefresh() {
    this._entitiesIds.forEach((entityId) => {
      this.hass.callService('homeassistant', 'update_entity', {
        entity_id: entityId,
      });
    });
  }

  render() {
    const rows = (this._trips || []).flatMap((trip, index) => {
      const open = () => window.open(trip.link, '_blank', 'noopener');
      const row = html`
        <tr
          class="clickable"
          tabindex="0"
          role="link"
          @click="${open}"
          @keydown="${(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              open();
            }
          }}"
        >
          <td>${trip.line ? html`<span class="line ${trip.lineType}">${trip.line}</span>` : ''}</td>
          <td class="time">
            ${trip.time.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}
          </td>
          <td>
            <div class="name">
              ${trip.name}${trip.delay ? html`<span class="delay">+${trip.delay}'</span>` : ''}
            </div>
            <div class="details">${this._details(trip)}</div>
          </td>
          <td class="platform">${trip.platform}</td>
          <td class="info">${this._countdown(trip.time)}</td>
        </tr>
      `;

      // Only the next departure carries the stop sequence.
      if (index !== 0 || !trip.stops?.length) return [row];

      return [
        row,
        html`
          <tr class="stops">
            <td colspan="5">
              <div class="journey">
                ${trip.stops.map((stop, i) => {
                  const terminus = i === 0 || i === trip.stops.length - 1;
                  const classes = [
                    'stop',
                    terminus ? 'terminus' : '',
                    stop.change ? 'change' : '',
                    stop.gapBefore ? 'gap' : '',
                  ].join(' ');
                  return html`
                    <div class="${classes}">
                      <span class="stop-time">${this._clock(stop.time)}</span>
                      <span class="stop-rail"><span class="stop-dot"></span></span>
                      <span class="stop-name">
                        ${stop.station}
                        ${stop.change && stop.line
                          ? html`<span class="stop-line">${stop.line}</span>`
                          : ''}
                      </span>
                      <span class="stop-platform">
                        ${stop.platform ? `${this._t('platform')} ${stop.platform}` : ''}
                      </span>
                    </div>
                  `;
                })}
              </div>
            </td>
          </tr>
        `,
      ];
    });

    const diffMin =
      this._lastUpdated === null || this._lastUpdated === undefined
        ? null
        : Math.floor((Date.now() - this._lastUpdated) / 60000);
    const lastUpdatedStr =
      diffMin === null ? '—' : diffMin === 0 ? this._t('just_now') : this._t('min_ago', diffMin);

    return html`
      <ha-card>
        <div class="logo"></div>
        <div class="title">${this.config.title}</div>
        <div class="board">
          ${rows.length
            ? html`
                <table>
                  <thead>
                    <tr>
                      <th>${this._t('line')}</th>
                      <th>${this._t('time')}</th>
                      <th>${this._t('destination')}</th>
                      <th>${this._t('platform')}</th>
                      <th>${this._t('info')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows}
                  </tbody>
                </table>
              `
            : html`<div class="empty">${this._t('no_departures')}</div>`}
          <div class="footer">
            <span>${this._t('last_updated')} ${lastUpdatedStr}</span>
            <button
              class="refresh-button"
              title="${this._t('refresh')}"
              aria-label="${this._t('refresh')}"
              @click="${this._handleRefresh}"
            >
              <ha-icon icon="mdi:refresh"></ha-icon>
            </button>
          </div>
        </div>
      </ha-card>
    `;
  }

  getCardSize() {
    return 1 + Math.ceil((this._trips?.length || 3) / 2);
  }

  setConfig(config) {
    if (!config.devices) {
      throw new Error('Please define devices');
    }
    this.config = config;
  }
}

customElements.define('swiss-public-transport-card', SwissPublicTransportCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'swiss-public-transport-card',
  name: 'Swiss Public Transport',
  description: 'SBB-style board for the Swiss Public Transport integration',
  preview: true,
});

console.info('🇨🇭 Swiss Public Transport Card v1.0.0');
