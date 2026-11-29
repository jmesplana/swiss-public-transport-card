import { LitElement, html, css } from 'https://unpkg.com/lit-element@2.0.1/lit-element.js?module';

const API = 'https://transport.opendata.ch/v1';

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
    wait: 'wait',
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
    wait: 'attesa',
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
    wait: 'attente',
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
    wait: 'Wartezeit',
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
        { name: 'show_legs', required: false, selector: { boolean: {} } },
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

      /* Journey legs shown under the next departure. */
      tr.legs > td {
        border-top: none;
        padding: 2px 8px 12px;
      }

      .journey {
        display: flex;
        flex-direction: column;
      }

      .leg {
        align-items: center;
        display: grid;
        gap: 10px;
        grid-template-columns: 7.4em auto 1fr auto;
        padding: 3px 0;
      }

      .leg-time {
        color: var(--spt-fg);
        font-size: 0.78rem;
        font-weight: bold;
        white-space: nowrap;
      }

      .leg-route {
        font-size: 0.8rem;
        font-weight: normal;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .leg-platform {
        color: rgba(255, 255, 254, 0.7);
        font-size: 0.7rem;
        font-weight: normal;
        white-space: nowrap;
      }

      /* The wait between two legs, with a dotted rail standing in for it. */
      .leg-wait {
        align-items: center;
        color: var(--spt-accent);
        display: flex;
        font-size: 0.7rem;
        font-weight: normal;
        gap: 8px;
        padding: 2px 0 2px 1.2em;
      }

      .leg-wait-rail {
        border-left: 2px dotted var(--spt-accent);
        display: inline-block;
        height: 12px;
        opacity: 0.8;
      }

      @media (max-width: 480px) {
        .leg {
          grid-template-columns: 6.6em auto 1fr;
        }

        .leg-platform {
          display: none;
        }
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
      this._refreshLegs();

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
  // The integration reports a transfer count but not the journey, and its
  // fetch_connections action returns the same scalars. So the legs are fetched
  // from the API the integration itself uses, with the stations taken from the
  // device the user already picked — nothing is configured twice.
  // Fetch at most once every few minutes, and only for a single-device board:
  // the breakdown belongs to one route, and several would be ambiguous.
  _refreshLegs() {
    if (!this.config.show_legs) return;

    const devices = Object.keys(this._entitiesByDevice || {});
    if (devices.length !== 1) return;

    const deviceName = this.hass.devices[devices[0]]?.name;
    if (!deviceName) return;

    const now = Date.now();
    if (this._legsFetchedFor === deviceName && this._legsFetchedAt > now - 180000) return;

    this._legsFetchedFor = deviceName;
    this._legsFetchedAt = now;

    this._fetchLegs(deviceName)
      .then((legs) => {
        this._legs = legs;
        this._legsError = null;
        this.requestUpdate();
      })
      .catch((error) => {
        this._legsError = error.message;
        this.requestUpdate();
      });
  }

  async _fetchLegs(deviceName) {
    const [from, to] = this._route(deviceName);
    if (!from || !to) return [];

    const params = new URLSearchParams({ from, to, limit: '6' });
    for (const field of [
      'connections/sections/journey/category',
      'connections/sections/journey/number',
      'connections/sections/departure/station/name',
      'connections/sections/departure/departure',
      'connections/sections/departure/platform',
      'connections/sections/arrival/station/name',
      'connections/sections/arrival/arrival',
    ]) {
      params.append('fields[]', field);
    }

    const response = await fetch(`${API}/connections?${params}`);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);

    const data = await response.json();
    return (data.connections || []).map((connection) =>
      (connection.sections || [])
        .filter((section) => section.journey)
        .map((section) => ({
          line: (section.journey.category || '') + (section.journey.number || ''),
          from: section.departure?.station?.name || '',
          to: section.arrival?.station?.name || '',
          dep: section.departure?.departure || '',
          arr: section.arrival?.arrival || '',
          plat: section.departure?.platform || '',
        }))
    );
  }

  // Device titles are "<start> <destination>". Either station may contain
  // spaces, but the API resolves partial names, so splitting at the first space
  // is enough: "Zürich HB Bern" resolves as Zürich HB -> Bern either way.
  _route(deviceName) {
    if (!deviceName) return [];
    const separated = deviceName.split(/\s+[-–>]\s+/);
    if (separated.length > 1) {
      return [separated[0].trim(), separated[separated.length - 1].trim()];
    }
    const index = deviceName.indexOf(' ');
    if (index < 0) return [];
    return [deviceName.slice(0, index).trim(), deviceName.slice(index + 1).trim()];
  }

  // Pick the fetched connection leaving at this departure, allowing drift since
  // the card and the integration poll independently.
  _legsForDeparture(departure) {
    if (!this.config.show_legs) return [];

    const connections = this._legs;
    if (!Array.isArray(connections) || !connections.length) return [];

    const target = departure instanceof Date ? departure.getTime() : NaN;
    const candidates = connections.filter((legs) => legs.length && legs[0]?.dep);
    if (!candidates.length) return [];

    const connection = Number.isNaN(target)
      ? candidates[0]
      : candidates.find((legs) => Math.abs(new Date(legs[0].dep).getTime() - target) < 90000);
    if (!connection) return [];

    return connection.map((leg, i) => {
      const previous = connection[i - 1];
      const arrival = previous ? new Date(previous.arr).getTime() : null;
      const boarding = new Date(leg.dep).getTime();
      const waitMin =
        arrival && !Number.isNaN(arrival) && !Number.isNaN(boarding)
          ? Math.round((boarding - arrival) / 60000)
          : null;

      return {
        line: this._lineLabel(leg.line),
        lineType: (leg.line || '').replace(/[0-9]/g, ''),
        from: leg.from || '',
        to: leg.to || '',
        dep: this._clock(leg.dep),
        arr: this._clock(leg.arr),
        platform: leg.plat || '',
        wait: waitMin !== null && waitMin > 0 ? waitMin : null,
      };
    });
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
        legs: this._legsForDeparture(this._time(entities.departure0)),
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

      // Only the next departure carries the leg breakdown.
      if (index !== 0 || !trip.legs?.length || trip.legs.length < 2) return [row];

      return [
        row,
        html`
          <tr class="legs">
            <td colspan="5">
              <div class="journey">
                ${trip.legs.map(
                  (leg) => html`
                    ${leg.wait
                      ? html`
                          <div class="leg-wait">
                            <span class="leg-wait-rail"></span>
                            <span>${leg.wait} ${this._t('min')} ${this._t('wait')}</span>
                          </div>
                        `
                      : ''}
                    <div class="leg">
                      <span class="leg-time">${leg.dep} → ${leg.arr}</span>
                      <span class="line ${leg.lineType}">${leg.line}</span>
                      <span class="leg-route">${leg.from} → ${leg.to}</span>
                      <span class="leg-platform">
                        ${leg.platform ? `${this._t('platform')} ${leg.platform}` : ''}
                      </span>
                    </div>
                  `
                )}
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
