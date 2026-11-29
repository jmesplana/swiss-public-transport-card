# 🇨🇭 Swiss Public Transport Card

A minimalistic, SBB-style departure board for [Home Assistant](https://github.com/home-assistant/core), specifically designed for the [Swiss Public Transport](https://www.home-assistant.io/integrations/swiss_public_transport) integration.

> This is a fork of [a-p-z/swiss-public-transport-card](https://github.com/a-p-z/swiss-public-transport-card)
> with fixes to entity-state handling, the update lifecycle, station-name parsing,
> and the card's styling.

![Preview](https://raw.githubusercontent.com/a-p-z/swiss-public-transport-card/main/images/preview.png)

## Features

- 🕒 **Real-time Departures**: Live countdowns and delay information (+2m).
- 🚆 **SBB Look & Feel**: Minimalist design matching the Swiss rail experience.
- 🛠️ **Visual Editor**: Full support for the Home Assistant card editor.
- 🌐 **Multilingual**: Supports English, German, French, and Italian.
- 🔄 **Manual Refresh**: Built-in button to trigger entity updates.
- 🔀 **Transfers**: Change count beside the duration, and an optional leg-by-leg
  breakdown showing where you change, what you catch, and how long you wait.

## Installation

### HACS (Recommended)

[![hacs_badge](https://img.shields.io/badge/HACS-Default-41BDF5.svg?style=for-the-badge)](https://github.com/hacs/integration)

1. Open **HACS** in your Home Assistant.
2. Open the **⋮** menu and choose **Custom repositories**.
3. Add `https://github.com/jmesplana/swiss-public-transport-card` with category **Dashboard** (older HACS: **Lovelace**).
4. Search for `Swiss Public Transport Card`, download it, then reload your dashboard.

### Manual Installation

1. Download [swiss-public-transport-card.js](https://github.com/jmesplana/swiss-public-transport-card/blob/main/swiss-public-transport-card.js) from this repository.
2. Upload it to your `config/www` folder.
3. Add the resource to your dashboard (Settings → Dashboards → ⋮ → Resources):

```yaml
resources:
  - url: /local/swiss-public-transport-card.js
    type: module
```

> **Note**: If you installed via HACS, the file lives at
> `/hacsfiles/swiss-public-transport-card/swiss-public-transport-card.js` instead.
> Load only one copy — both register the same custom element.

## Configuration

The card features a built-in visual editor. Simply add the card to your dashboard and use the UI to configure:

- **Title**: Header text for your board.
- **Language**: Choose between EN, DE, FR, IT using a sleek toggle group.
- **Devices**: A list of `device_id`.
- **Show legs** (optional): Break the next departure into its legs, showing
  where you change trains, which train you catch, and how long you wait.

### YAML Example

If you prefer manual configuration:

```yaml
type: custom:swiss-public-transport-card
title: 'Zürich HB'
language: 'de'
devices:
  - f8823c9172087654a9b1c9e3d8f
  - a1b2c3d4e5f6g7h8i9j0k1l2m3n
show_legs: true # optional
```

> **Note**: To find your `device_id`, go to **Settings > Devices & Services > Swiss Public Transport** and check the URL of the device page or use the Developer Tools.

### Journey legs

The integration reports how many changes a journey needs but not where they
are, and its `fetch_connections` action returns the same scalar fields. With
`show_legs: true` the card fetches the journey from
[transport.opendata.ch](https://transport.opendata.ch) — the same API the
integration uses — taking the stations from the device you already selected, so
a route is never configured twice. Change it in the integration and the card
follows.

```
05:58 → 06:39  S40  Villaz-St-Pierre → Lausanne   Plat. 2
       ⋮ 7 min wait
06:46 → 07:35  IC1  Lausanne → Genève             Plat. 4
```

Direct connections show no breakdown. The request is made from the browser, so
it needs internet access from the device viewing the dashboard, and is cached
for three minutes. It applies to a board showing a single device: a breakdown
of several routes at once would be ambiguous.

## Credits

Originally created by [a-p-z](https://github.com/a-p-z). Based on the official SBB branding.
