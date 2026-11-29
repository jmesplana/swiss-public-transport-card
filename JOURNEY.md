# Showing a journey's legs

The [Swiss Public Transport integration](https://www.home-assistant.io/integrations/swiss_public_transport)
reports a transfer _count_ but not the journey itself. Where you change trains,
what you catch, and how long you wait all come from the API's `sections`, which
the integration discards.

A `rest` sensor fetches them and parks them in an attribute the card reads.

## 1. Find your station IDs

Use the [station lookup](https://transport.opendata.ch/examples/stationboard.html)
or query the API:

```
http://transport.opendata.ch/v1/locations?query=Villaz-St-Pierre
```

Take the numeric `id` of the exact station — names are ambiguous
(`Villaz-St-Pierre` the station vs. `Villaz-St-Pierre, gare` the bus stop).

Some IDs: Villaz-St-Pierre `8504024`, Fribourg/Freiburg `8504100`,
Lausanne `8501120`, Genève `8501008`, Romont FR `8504200`.

## 2. Add the REST sensor

In `configuration.yaml`, with your own `from` and `to`:

```yaml
rest:
  - resource: http://transport.opendata.ch/v1/connections
    scan_interval: 180
    params:
      from: '8504024' # Villaz-St-Pierre
      to: '8501008' # Genève
      limit: '4'
      'fields[]':
        - connections/sections/journey/category
        - connections/sections/journey/number
        - connections/sections/departure/station/name
        - connections/sections/departure/departure
        - connections/sections/departure/platform
        - connections/sections/arrival/station/name
        - connections/sections/arrival/arrival
    sensor:
      - name: Geneva journey
        unique_id: geneva_journey
        value_template: '{{ value_json.connections | count }}'
        attributes:
          - name: legs
            template: >-
              {%- set ns = namespace(out=[]) -%}
              {%- for c in value_json.connections -%}
                {%- set ns.legs = [] -%}
                {%- for s in c.sections if s.journey -%}
                  {%- set ns.legs = ns.legs + [{
                    "line": (s.journey.category | default('', true)) ~ (s.journey.number | default('', true)),
                    "from": s.departure.station.name,
                    "to": s.arrival.station.name,
                    "dep": s.departure.departure,
                    "arr": s.arrival.arrival,
                    "plat": s.departure.platform | default('', true)
                  }] -%}
                {%- endfor -%}
                {%- set ns.out = ns.out + [ns.legs] -%}
              {%- endfor -%}
              {{ ns.out | tojson }}
```

The `fields[]` filter keeps the response near 2 KB and the attribute near 1 KB.

Restart Home Assistant, then check in **Developer Tools → States** that the
sensor has a `legs` attribute holding a list of connections.

## 3. Point the card at it

```yaml
type: custom:swiss-public-transport-card
title: Genève
language: en
devices:
  - <device_id>
stops_entity: sensor.geneva_journey
```

The next departure then breaks out beneath it:

```
05:58 → 06:39  S40  Villaz-St-Pierre → Lausanne   Plat. 2
       ⋮ 7 min wait
06:46 → 07:35  IC1  Lausanne → Genève             Plat. 4
```

Direct connections show no breakdown — there is nothing to change. Omit
`stops_entity` and the card behaves as before.

## Notes

- One sensor per route. Add another `- resource:` block for each.
- The card matches a connection by comparing its first leg's departure with the
  integration's `departure` sensor, allowing a minute of drift since the two
  poll independently. A connection it cannot match shows no breakdown.
- The transfer _count_ beside the duration ("1h37 · 1 change") comes from the
  integration and needs none of this.
- `scan_interval: 180` is a courtesy to a free public API; it needs no key, and
  its [fair-use terms](https://transport.opendata.ch) ask for restraint.
