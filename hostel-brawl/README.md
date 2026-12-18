# HOSTEL BAWAL

A React + Vite arcade fighting game built with Canvas 2D.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build:

```bash
npm run build
npm run preview
```

## Keyboard controls

| Key | Action |
|---|---|
| A / D | Move left / right |
| W | Jump |
| S | Crouch |
| U / I / O | Light / medium / heavy punch |
| J / K / L | Light / medium / heavy kick |
| Q | Character special |
| Space | Hold to block |
| E | Pick up a nearby weapon / throw an equipped chappal |
| Esc | Pause / unpause |
| Enter | Confirm menu flow / resume while paused |

Nearby floor pickups and weapons can still be collected automatically when the fighter walks close to them.

## Combat update

- Six distinct punch and kick moves with startup, active and recovery windows.
- Ground, crouching and aerial move variants.
- One confirmed hit per move, except Patakha Pappu's timed three-hit rapid mode.
- Block mitigation, block stun, hit stun, knockback and a short combo-chain counter.
- Fighter-specific specials and AI move selection.
- Easy, Medium and Hard AI with reaction delay.
- Fighter body scale increased by 45%, with corresponding per-character collision dimensions.
- Pause freezes the round simulation.

## Character identities

- Golu Pehelwan — powerful, slower ground-stomp specialist.
- Lamboo Lal — long-reach fighter.
- Chhotu Don — quick dash and speed.
- Patakha Pappu — rapid multi-hit mode.
- Bunty Ustaad — defensive shield specialist.

## Asset note

The five PNG files in `src/assets/characters/` are portrait illustrations, not animation sprite sheets. In-game fighters are drawn procedurally on Canvas and use pose changes, scale, hit reactions and effects. Dedicated frame-by-frame sprite sheets would be a separate art-asset addition.
