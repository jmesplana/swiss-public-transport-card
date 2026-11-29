# Showing intermediate stops

The [Swiss Public Transport integration](https://www.home-assistant.io/integrations/swiss_public_transport)
does not expose the stations a train calls at. Its sensors carry only scalar
values (`departure`, `line`, `platform`, `delay`, ...) and define no extra state
attributes, so the stop sequence has to come from somewhere else.

`transport.opendata.ch` returns it as `passList`. A `rest` sensor fetches that
directly and parks it in an attribute the card can read.

## 1. Find your station IDs

Use the [station lookup](https://transport.opendata.ch/examples/stationboard.html)
or query the API:

```
http://transport.opendata.ch/v1/locations?query=Villaz-St-Pierre
```

Take the numeric `id` of the exact station you want — names are ambiguous
(`Villaz-St-Pierre` the station vs. `Villaz-St-Pierre, gare` the bus stop).

## 2. Add the REST sensor

In `configuration.yaml`, substituting your own `from` and `to` IDs:

```yaml
rest:
  - resource: http://transport.opendata.ch/v1/connections
    scan_interval: 180
    params:
      from: '8504024' # Villaz-St-Pierre
      to: '8504100' # Fribourg/Freiburg
      limit: '3'
      'fields[]':
        - connections/sections/journey/category
        - connections/sections/journey/number
        - connections/sections/journey/passList/station/name
        - connections/sections/journey/passList/arrival
        - connections/sections/journey/passList/departure
        - connections/sections/journey/passList/platform
    sensor:
      - name: Swiss transport stops
        unique_id: swiss_transport_stops
        value_template: '{{ value_json.connections | count }}'
        json_attributes_path: '$'
        json_attributes:
          - connections
        attributes:
          - name: stops
            template: >-
              {%- set ns = namespace(out=[]) -%}
              {%- for c in value_json.connections -%}
                {%- set ns.legs = [] -%}
                {%- for s in c.sections if s.journey -%}
                  {%- set pl = s.journey.passList | default([], true) -%}
                  {%- set ns.legs = ns.legs + [{
                    "line": (s.journey.category | default('', true)) ~ (s.journey.number | default('', true)),
                    "stops": pl | map(attribute='station.name') | list,
                    "times": pl | map(attribute='arrival') | list,
                    "deps":  pl | map(attribute='departure') | list,
                    "plats": pl | map(attribute='platform') | list
                  }] -%}
                {%- endfor -%}
                {%- set ns.out = ns.out + [ns.legs] -%}
              {%- endfor -%}
              {{ ns.out | tojson }}
```

The `fields[]` filter keeps the response near 4 KB; without it the API returns
far more than the attribute needs.

Restart Home Assistant, then confirm in **Developer Tools → States** that
`sensor.swiss_transport_stops` has a `stops` attribute holding a list of legs.

## 3. Point the card at it

```yaml
type: custom:swiss-public-transport-card
title: Villaz-St-Pierre
language: en
devices:
  - <device_id>
stops_entity: sensor.swiss_transport_stops
```

The next departure then renders its stop sequence beneath it, with arrival
times and platforms. Later departures stay as compact rows.

Omit `stops_entity` and the card behaves exactly as before.

### Long routes

A bus route can call at fifty request stops. By default the card keeps twelve
rows: both endpoints, every change of train and the stop before it, and a spread
of the rest. Elided runs show as a dotted rail.

```yaml
max_stops: 20 # default 12; 0 shows every stop
```

Changes and endpoints are always kept, so a very low `max_stops` on a route with
several transfers can still exceed it.

### Transfers

The change stations come from this sensor, so they need it configured. The
transfer _count_ next to the duration ("19 min · direct", "45 min · 1 change")
comes from the integration and needs no setup.

## Notes

- One REST sensor covers one route. Add another `- resource:` block per route.
- The card matches a leg by line number and falls back to the first leg, so a
  route with changes shows the first train's stops.
- `scan_interval: 180` is a courtesy to a free public API; it needs no key, and
  its [fair-use terms](https://transport.opendata.ch) ask for restraint.
