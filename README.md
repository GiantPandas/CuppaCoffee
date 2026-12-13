# Cuppa ☕

**Play it:** https://giantpandas.github.io/CuppaCoffee/

A tiny café survival game built on the **draum** engine (three.js, Godot-shaped nodes).
You are Cuppa, a mug of living coffee working the morning shift:

- The coffee inside you is your health — and it is also every cup you serve.
- Fill each customer's cup to the green line and let go. Overpour past the rim and the
  shift ends with you.
- Brew refills at the brass urn: press to start the pot, press again while the pressure
  is in the green — or it boils over.
- Survive the 2:00 shift and an engraved trophy carries your cups-poured count.

## Controls

| Action                  | Keyboard / mouse      | Gamepad            |
| ----------------------- | --------------------- | ------------------ |
| Move along the bar      | `A` `D` `W` `S` / arrows | left stick / d-pad |
| Sprint                  | hold `Shift`            | hold right trigger |
| Pour (hold) · brew start & catch | `Space` / left mouse | `A`          |
| Clock in · retry        | `Enter` / `E` / `R`   | `Start` / `B`      |

## Running from source

With the `draum` CLI installed, in this folder:

```
draum check      # validate everything
draum playtest   # the rules tests
draum dev        # the studio, live-editing
draum build      # bundle a static playable copy into dist/
```

The playable bundle published at the link above is built from `main` with
`draum build --out .draum/pages` and pushed to the `gh-pages` branch.