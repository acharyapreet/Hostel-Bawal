import test from "node:test";
import assert from "node:assert/strict";

import { CHARACTERS, CHARACTER_LIST } from "../src/game/characters.js";
import { GAME_CONFIG } from "../src/game/config.js";
import { createFighter, updatePlayer, updateBot, resolveFighterCollisions } from "../src/game/physics.js";
import { updateCombat, getHurtbox, getAttackHitbox, boxesOverlap, ATTACKS } from "../src/game/combat.js";
import { createPickupManager, updatePickups } from "../src/game/pickups.js";
import { createWeaponManager, updateWeapons, throwChappal, WEAPON_DATA } from "../src/game/weapons.js";

function makeMockInput(initial = {}) {
  const state = { ...initial };
  const buffered = new Set();
  return {
    set(action, val) {
      state[action] = val;
      if (val) buffered.add(action);
    },
    isDown(action) {
      return Boolean(state[action]);
    },
    hasBuffered(action) {
      return buffered.has(action);
    },
    consumeBuffered(action) {
      if (buffered.has(action)) {
        buffered.delete(action);
        return true;
      }
      return false;
    },
  };
}

const DT = 1 / 60;

test("All 5 characters initialize with valid stats and bounds", () => {
  assert.equal(CHARACTER_LIST.length, 5);
  for (const char of CHARACTER_LIST) {
    const f = createFighter(char, 220, 1);
    assert.equal(f.id, char.id);
    assert.equal(f.hp, char.hp);
    assert.equal(f.displayHp, char.hp);
    assert.equal(f.onGround, true);
    assert.ok(f.x >= GAME_CONFIG.ARENA.LEFT);
    assert.ok(f.x + f.width <= GAME_CONFIG.ARENA.RIGHT);
  }
});

test("Movement stops cleanly without sliding, respects bounds, and prevents infinite jump", () => {
  const player = createFighter(CHARACTERS.bunty, 220, 1);
  const input = makeMockInput({ right: true });

  for (let i = 0; i < 20; i++) updatePlayer(player, input, DT);
  assert.ok(player.vx > 0);

  input.set("right", false);
  for (let i = 0; i < 15; i++) updatePlayer(player, input, DT);
  assert.equal(player.vx, 0, "Fighter should come to a clean stop after releasing movement key");

  // Hold jump key continuously: should only jump once until released and landed
  input.set("jump", true);
  updatePlayer(player, input, DT);
  assert.equal(player.onGround, false);
  assert.ok(player.vy < 0);

  // Simulate full jump arc while still holding jump
  let landed = false;
  for (let i = 0; i < 180; i++) {
    updatePlayer(player, input, DT);
    if (player.onGround) {
      landed = true;
      break;
    }
  }
  assert.equal(landed, true);
  // On next frame while still holding jump, fighter must NOT jump again
  updatePlayer(player, input, DT);
  assert.equal(player.onGround, true, "Holding jump key must not trigger infinite jumps");

  // Boundary clamp check
  input.set("jump", false);
  input.set("left", true);
  for (let i = 0; i < 300; i++) updatePlayer(player, input, DT);
  assert.equal(player.x, GAME_CONFIG.ARENA.LEFT);
});

test("Fighter-vs-fighter collision prevents passing through each other", () => {
  const p = createFighter(CHARACTERS.golu, 400, 1);
  const b = createFighter(CHARACTERS.bunty, 410, -1);
  resolveFighterCollisions(p, b);
  const separation = Math.abs((p.x + p.width / 2) - (b.x + b.width / 2));
  assert.ok(separation >= (p.width + b.width) * 0.45);
});

test("Crouch shrinks hurtbox and out-of-range attacks do not hit", () => {
  const p = createFighter(CHARACTERS.bunty, 200, 1);
  const standingHurtbox = getHurtbox(p);
  p.isCrouching = true;
  const crouchingHurtbox = getHurtbox(p);
  assert.ok(crouchingHurtbox.height < standingHurtbox.height);
  assert.ok(crouchingHurtbox.y > standingHurtbox.y);

  // Out of range check
  const farBot = createFighter(CHARACTERS.chhotu, 700, -1);
  const input = makeMockInput({ punchMedium: true });
  for (let i = 0; i < 30; i++) {
    updateCombat(p, farBot, input, DT, null, "medium");
    input.set("punchMedium", false);
  }
  assert.equal(farBot.hp, farBot.maxHp, "Far opponent must not take melee damage");
});

test("Hitboxes only hit once per attack, respect blocking, preserve knockback, and build combos", () => {
  const p = createFighter(CHARACTERS.bunty, 300, 1);
  const b = createFighter(CHARACTERS.chhotu, 355, -1);
  b.attackCooldown = 10;
  b.blockReactionCooldown = 10;
  const input = makeMockInput();
  const emptyInput = makeMockInput();

  // Trigger a light punch in range
  input.set("punchLight", true);
  updateCombat(p, b, input, DT, null, "easy");
  input.set("punchLight", false);

  // Step through entire attack duration
  for (let i = 0; i < 25; i++) {
    updateCombat(p, b, input, DT, null, "easy");
    updatePlayer(b, emptyInput, DT);
  }
  const hpAfterFirstHit = b.hp;
  assert.ok(hpAfterFirstHit < b.maxHp, "Attack in range should deal damage");
  assert.equal(p.comboCount, 1);

  // Knockback should persist over multiple frames while in hit stun
  assert.ok(b.x > 355, "Knockback should move opponent away");

  // 2nd and 3rd hit to trigger Combo Finisher
  for (let hit = 2; hit <= 3; hit++) {
    b.x = p.x + 55;
    b.y = GAME_CONFIG.ARENA.GROUND_Y - b.height;
    b.onGround = true;
    b.blockTimer = 0;
    b.isBlocking = false;
    b.blockReactionCooldown = 10;
    b.attackCooldown = 10;
    p.attackCooldown = 0;
    input.set("punchLight", true);
    updateCombat(p, b, input, DT, null, "easy");
    input.set("punchLight", false);
    for (let i = 0; i < 20; i++) updateCombat(p, b, input, DT, null, "easy");
  }
  assert.equal(p.comboCount, 3);
  assert.ok(p.score > 0);

  // Blocking reduces incoming damage
  const unblockedDamage = b.maxHp - hpAfterFirstHit;
  const b2 = createFighter(CHARACTERS.chhotu, 355, -1);
  b2.blockTimer = 5;
  b2.attackCooldown = 10;
  p.attackCooldown = 0;
  input.set("punchLight", true);
  updateCombat(p, b2, input, DT, null, "easy");
  input.set("punchLight", false);
  for (let i = 0; i < 20; i++) updateCombat(p, b2, input, DT, null, "easy");
  const blockedDamage = b2.maxHp - b2.hp;
  assert.ok(blockedDamage > 0 && blockedDamage < unblockedDamage * 0.5, "Blocking should significantly reduce damage");
});

test("All 5 character specials activate and set cooldown", () => {
  for (const char of CHARACTER_LIST) {
    const p = createFighter(char, 300, 1);
    const b = createFighter(CHARACTERS.bunty, 370, -1);
    const input = makeMockInput({ special: true });
    updateCombat(p, b, input, DT, null, "medium");
    assert.equal(p.specialCooldown, 6, `${char.id} special should trigger and set cooldown`);
  }
});

test("Weapons, chappal throw, and pickups work without errors", () => {
  const p = createFighter(CHARACTERS.bunty, 300, 1);
  const b = createFighter(CHARACTERS.golu, 420, -1);
  const wm = createWeaponManager();
  const pm = createPickupManager();

  // Equip chappal and throw it
  p.weaponId = "chappal";
  p.weaponDurability = WEAPON_DATA.chappal.durability;
  const thrown = throwChappal(wm, p);
  assert.equal(thrown, true);
  assert.equal(wm.projectiles.length, 1);
  assert.equal(p.weaponId, null);

  for (let i = 0; i < 40; i++) {
    updateWeapons(wm, p, b, DT);
    updatePickups(pm, p, b, DT);
  }
  assert.ok(b.hp < b.maxHp, "Thrown chappal should hit opponent");
});

test("Stress test all characters and difficulties with simultaneous random inputs", () => {
  const difficulties = ["easy", "medium", "hard"];
  const actions = ["left", "right", "jump", "crouch", "block", "punchLight", "punchHeavy", "kickMedium", "special"];

  for (const diff of difficulties) {
    for (let i = 0; i < CHARACTER_LIST.length; i++) {
      const pChar = CHARACTER_LIST[i];
      const bChar = CHARACTER_LIST[(i + 1) % CHARACTER_LIST.length];
      const p = createFighter(pChar, 220, 1);
      const b = createFighter(bChar, 690, -1);
      const input = makeMockInput();
      const wm = createWeaponManager();
      const pm = createPickupManager();

      for (let frame = 0; frame < 600; frame++) {
        if (frame % 7 === 0) {
          for (const a of actions) input.set(a, Math.random() < 0.35);
        }
        updatePlayer(p, input, DT);
        updateBot(b, p, DT, pm.active, null, diff);
        resolveFighterCollisions(p, b);
        updateCombat(p, b, input, DT, wm, diff);
        updatePickups(pm, p, b, DT);
        updateWeapons(wm, p, b, DT);

        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.hp));
        assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.hp));
        assert.ok(p.x >= GAME_CONFIG.ARENA.LEFT && p.x + p.width <= GAME_CONFIG.ARENA.RIGHT);
        assert.ok(b.x >= GAME_CONFIG.ARENA.LEFT && b.x + b.width <= GAME_CONFIG.ARENA.RIGHT);
        if (p.hp <= 0 || b.hp <= 0) break;
      }
    }
  }
});
