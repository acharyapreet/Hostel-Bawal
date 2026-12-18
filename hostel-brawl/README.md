# HOSTEL BAWAL

**Hostel Bawal** is a fast-paced, Indian hostel-themed 2D arcade fighting game built with **React**, **Vite**, **HTML5 Canvas 2D**, and the **Web Audio API**. Choose from five unique hostel legends, battle through iconic hostel disputes in Best-of-3 matches, pick up hostel weapons automatically, trigger character-specific specials, and watch out when the Warden patrols the corridor.

---

## Features

### 5 Unique Hostel Fighters
| Fighter | Style & Strengths | Special Move (`Q`) |
| --- | --- | --- |
| **Golu Pehelwan** | High strength tank with heavy hits (120 HP, 150 SPD, 30 STR) | **Ground Stomp** — heavy area shockwave |
| **Lamboo Lal** | Tall brawler with extended attack reach (120 HP, 210 SPD, 20 STR) | **Long-Range Slap** — wide-reach strike |
| **Chhotu Don** | Small, agile, and highest jump (120 HP, 310 SPD, 14 STR) | **Quick Dash** — high-speed dash strike |
| **Patakha Pappu** | Fast movement and rapid-fire combos (120 HP, 290 SPD, 18 STR) | **Rapid Attack Mode** — faster attack cooldowns |
| **Bunty Ustaad** | Balanced all-rounder (120 HP, 230 SPD, 22 STR) | **Defensive Shield** — temporary damage reduction |

### Hostel Weapons & Floor Pickups
- **Automatic Weapon Pickup:** Walk close to any weapon on the corridor floor (while grounded and unarmed) to pick it up automatically—no extra pickup key required.
  - **Kada**, **Cricket Bat**, **Belt**, **Hockey Stick**, and **Chappal** (can also be thrown with Heavy Punch `O`).
- **Floor Pickups:**
  - **Mess Paratha** (`+25 HP`)
  - **Energy Drink** (temporary speed boost)
  - **Maggi Power** (temporary attack damage boost)
  - **Chappal Dash** (instant forward burst)

### Combat, Combos & Events
- **6-Button Combat:** Light, Medium, and Heavy Punches & Kicks, plus Crouching (lowers hurtbox), Air Attacks, Blocking, and Special Abilities.
- **Combo & Finisher System:** Chain hits within the combo window to build a combo counter, earn bonus score, and trigger a **3-Hit Finisher** with extra damage and knockback.
- **Hit Feedback:** Fixed-timestep `60 Hz` physics loop, AABB hitbox/hurtbox collision, knockback with hit stun, floating damage numbers (`CRIT!`, `FINISHER!`, `BLOCK`), smooth health-bar decay with trailing damage bar, low-health warning, and camera shake/zoom.
- **Warden Patrol Event:** Mid-round, the Hostel Warden marches across the corridor—hold still until he passes!
- **Story Mode & Endings:** 4 hostel scenarios (*The Last Paratha*, *2 AM Hostel Noise*, *The Bathroom Queue*, *The Missing Cricket Bat*) with dynamic victory and comeback endings.
- **3 AI Difficulty Levels:** `Easy`, `Medium`, and `Hard`, plus Random Opponent and Mirror Match options.
- **Synthesized Web Audio:** Retro chiptune background music and distinct weapon/combat/event SFX with mute and master volume controls.

---

## Controls

| Action | Key(s) |
| --- | --- |
| Move Left / Right | `A` / `D` or `←` / `→` |
| Jump | `W` or `↑` |
| Crouch (lowers hurtbox) | `S` or `↓` |
| Light / Medium / Heavy Punch | `U` / `I` / `O` |
| Light / Medium / Heavy Kick | `J` / `K` / `L` |
| Throw Chappal (when equipped) | `O` (Heavy Punch) |
| Special Ability | `Q` |
| Block / Guard | `Space` |
| Weapon & Item Pickup | **Automatic** (walk near item on ground) |
| Pause / Resume | `Esc` / `Enter` |

---

## Tech Stack

- **Frontend:** React 19, Vite 8
- **Rendering:** HTML5 Canvas 2D (procedural character & weapon animations, camera shake/zoom, particle & floating damage system)
- **Audio:** Web Audio API (zero external audio assets)
- **Testing:** Node.js built-in test runner (`node --test`)

---

## Getting Started

### Prerequisites
- Node.js 18+ (verified on Node.js 22)
- npm

### Installation & Commands
```bash
# 1. Navigate to the project folder
cd hostel-brawl

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev

# 4. Run automated gameplay & physics tests
npm test

# 5. Build for production
npm run build

# 6. Preview the production build locally
npm run preview
```

---

## Project Structure

```text
hostel-brawl/
├── index.html
├── package.json
├── vite.config.js
├── tests/
│   └── game.test.mjs        # Automated physics, combat, combo, weapon & stress tests
└── src/
    ├── App.jsx              # Menus, character/opponent select, story intro/ending, settings & guide
    ├── main.jsx
    ├── styles.css
    ├── assets/characters/   # Fighter portrait artwork
    └── game/
        ├── GameCanvas.jsx   # Fixed-timestep (60 Hz) loop, pause overlay & match lifecycle
        ├── audio.js         # Web Audio API music & SFX synthesizer
        ├── characters.js    # Stats and metadata for all 5 fighters
        ├── combat.js        # Hitboxes/hurtboxes, 6-button attacks, combos, specials & AI combat
        ├── config.js        # Arena dimensions, physics constants & camera settings
        ├── input.js         # Keyboard listener & 140ms input buffering
        ├── physics.js       # Smooth movement, jumping, crouching, fighter collisions & bot AI
        ├── pickups.js       # Floor power-ups (Paratha, Energy Drink, Maggi, Chappal Dash)
        ├── presentation.js  # Screen shake, zoom, particles & floating damage text
        ├── renderer.js      # Canvas 2D arena, fighters, HUD, combo meter & Warden patrol
        └── weapons.js       # Proximity auto-pickup, melee weapon poses, durability & chappal throw
```
