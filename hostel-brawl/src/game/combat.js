import { WEAPON_DATA, throwChappal, getWeaponPose } from "./weapons";

const ATTACKS = {
  punchLight: { family: "punch", tier: "light", duration: 0.28, cooldown: 0.32, damage: 6, range: 66, active: [0.30, 0.68] },
  punchMedium:{ family: "punch", tier: "medium",duration: 0.38, cooldown: 0.48, damage: 10,range: 82, active: [0.34, 0.72] },
  punchHeavy: { family: "punch", tier: "heavy", duration: 0.55, cooldown: 0.78, damage: 16,range: 94, active: [0.42, 0.72] },
  kickLight:  { family: "kick", tier: "light", duration: 0.32, cooldown: 0.38, damage: 7, range: 78, active: [0.28, 0.68] },
  kickMedium: { family: "kick", tier: "medium",duration: 0.43, cooldown: 0.56, damage: 12,range: 98, active: [0.34, 0.72] },
  kickHeavy:  { family: "kick", tier: "heavy", duration: 0.60, cooldown: 0.86, damage: 18,range: 112,active: [0.42, 0.76] },
};

function startAttack(fighter, type = "punchMedium") {
  if (fighter.attackCooldown > 0 || fighter.isBlocking || fighter.hitReactionTimer > 0) return;
  const def = ATTACKS[type] || ATTACKS.punchMedium;
  fighter.attackType = type;
  fighter.attackFamily = def.family;
  fighter.attackPose = !fighter.onGround ? "air" : fighter.isCrouching ? "crouch" : "stand";
  fighter.attackDuration = def.duration;
  fighter.attackElapsed = 0;
  fighter.attackTimer = def.duration;
  const weapon = fighter.weaponId ? WEAPON_DATA[fighter.weaponId] : null;
  fighter.attackCooldown = (weapon ? weapon.cooldown : def.cooldown) * (fighter.rapidTimer > 0 ? 0.55 : 1);
  fighter.hasHit = false;
  fighter.attackHitActive = false;
}

function applyDamage(attacker, target, damage, knockback = 180, weaponHit = false) {
  const blocked = target.isBlocking;
  if (blocked) damage *= 0.3;
  if (target.shieldTimer > 0) damage *= 0.2;
  target.hp = Math.max(0, target.hp - damage);
  target.hitFlash = 0.15;
  target.hitReactionTimer = blocked ? 0.12 : weaponHit ? 0.28 : 0.2;
  target.hitDirection = attacker.facing;
  target.impactTimer = 0.18;
  target.lastHitKind = blocked ? "block" : weaponHit ? "weapon" : "normal";
  target.lastWeaponId = weaponHit ? attacker.weaponId : null;
  target.damageNumber = Math.round(damage);
  target.damageNumberTimer = 0.75;
  target.vx = attacker.facing * (blocked ? 75 : knockback);
  if (!blocked) { target.vy = weaponHit ? -125 : -90; target.onGround = false; }
}

function targetNearPoint(target, px, py, radius = 24) {
  const left = target.x - radius, right = target.x + target.width + radius;
  const top = target.y - radius, bottom = target.y + target.height + radius;
  return px >= left && px <= right && py >= top && py <= bottom;
}

function targetNearWeaponSegment(target, pose, radius = 18) {
  // Sample along the visible weapon shaft so the collision follows the whole
  // bat/stick/belt rather than relying on a detached distance-only range.
  for (let step = 0; step <= 6; step++) {
    const t = step / 6;
    const px = pose.x + (pose.tipX - pose.x) * t;
    const py = pose.y + (pose.tipY - pose.y) * t;
    if (targetNearPoint(target, px, py, radius)) return true;
  }
  return false;
}

function applyAttack(attacker, target) {
  if (attacker.attackTimer <= 0 || attacker.hasHit) return;
  const progress = attacker.attackElapsed / Math.max(0.001, attacker.attackDuration);
  const weapon = attacker.weaponId ? WEAPON_DATA[attacker.weaponId] : null;
  if (weapon) {
    const pose = getWeaponPose(attacker);
    const attackDef = ATTACKS[attacker.attackType] || ATTACKS.punchMedium;
    const active = progress >= attackDef.active[0] && progress <= attackDef.active[1];
    attacker.attackHitActive = active;
    if (!active || !targetNearWeaponSegment(target, pose, weapon.hitRadius || 24)) return;
    let damage = (ATTACKS[attacker.attackType]?.damage || 10) * weapon.damage;
    if (attacker.attackBoostTimer > 0) damage *= 1.5;
    if (attacker.rapidTimer > 0) damage *= 1.2;
    applyDamage(attacker, target, damage, weapon.knockback || 225, true);
    attacker.hasHit = true;
    attacker.weaponDurability = Math.max(0, attacker.weaponDurability - 1);
    if (attacker.weaponDurability <= 0) {
      attacker.weaponId = null;
      attacker.weaponDurability = 0;
      attacker.weaponBrokenTimer = 0.8;
    }
    return;
  }
  const def = ATTACKS[attacker.attackType] || ATTACKS.punchMedium;
  if (progress < def.active[0] || progress > def.active[1]) return;
  const dx = (target.x + target.width / 2 - (attacker.x + attacker.width / 2)) * attacker.facing;
  const vertical = Math.abs((target.y + target.height * 0.55) - (attacker.y + attacker.height * 0.55));
  if (dx <= 0 || dx > def.range || vertical > 62) return;
  let damage = def.damage + attacker.strength * 0.18;
  if (attacker.attackBoostTimer > 0) damage *= 1.5;
  if (attacker.rapidTimer > 0) damage *= 1.25;
  applyDamage(attacker, target, damage, def.tier === "heavy" ? 225 : 165, false);
  attacker.hasHit = true;
}

function triggerSpecialEffect(player, duration) {
  player.specialEffectType = player.id;
  player.specialEffectTimer = duration;
}

function activateSpecial(player, bot) {
  if (player.specialCooldown > 0 || player.isBlocking) return;
  const distance = Math.abs(player.x + player.width / 2 - (bot.x + bot.width / 2));
  const verticalDistance = Math.abs(player.y - bot.y);
  switch (player.id) {
    case "golu":
      triggerSpecialEffect(player, 0.45);
      if (distance <= 170 && verticalDistance < 100) { applyDamage(player, bot, 22, 250); bot.vx = player.facing * 250; }
      break;
    case "lamboo":
      triggerSpecialEffect(player, 0.38);
      if (distance <= 180 && verticalDistance < 75) applyDamage(player, bot, 20, 205);
      break;
    case "chhotu":
      triggerSpecialEffect(player, 0.28); player.dashTimer = 0.25;
      if (distance <= 145 && verticalDistance < 60) applyDamage(player, bot, 16, 190);
      break;
    case "pappu": player.rapidTimer = 3; break;
    case "bunty": player.shieldTimer = 3; break;
    default: break;
  }
  player.specialCooldown = 6;
}

export function updateCombat(player, bot, input, deltaTime, weaponManager = null, difficulty = "medium") {
  const difficultyTuning = { easy: { block: 0.58, special: 0.62 }, medium: { block: 1, special: 1 }, hard: { block: 1.28, special: 1.35 } }[difficulty] || { block: 1, special: 1 };
  if (player.hp <= 0 || bot.hp <= 0) return;
  for (const fighter of [player, bot]) {
    fighter.hitReactionTimer = Math.max(0, (fighter.hitReactionTimer ?? 0) - deltaTime);
    fighter.attackCooldown = Math.max(0, fighter.attackCooldown - deltaTime);
    if (fighter.attackTimer > 0) { fighter.attackTimer = Math.max(0, fighter.attackTimer - deltaTime); fighter.attackElapsed += deltaTime; }
    fighter.hitFlash = Math.max(0, fighter.hitFlash - deltaTime);
    fighter.specialCooldown = Math.max(0, fighter.specialCooldown - deltaTime);
    fighter.impactTimer = Math.max(0, (fighter.impactTimer ?? 0) - deltaTime);
    fighter.specialEffectTimer = Math.max(0, (fighter.specialEffectTimer ?? 0) - deltaTime);
    fighter.weaponThrowCooldown = Math.max(0, (fighter.weaponThrowCooldown ?? 0) - deltaTime);
    fighter.damageNumberTimer = Math.max(0, (fighter.damageNumberTimer ?? 0) - deltaTime);
    fighter.weaponBrokenTimer = Math.max(0, (fighter.weaponBrokenTimer ?? 0) - deltaTime);
    if (fighter.specialEffectTimer === 0) fighter.specialEffectType = null;
    fighter.rapidTimer = Math.max(0, fighter.rapidTimer - deltaTime);
    fighter.shieldTimer = Math.max(0, fighter.shieldTimer - deltaTime);
    if (fighter.attackTimer === 0) { fighter.attackType = null; fighter.attackFamily = null; fighter.attackHitActive = false; }
  }

  player.isBlocking = input.isDown("block");
  player.isCrouching = input.isDown("crouch") && player.onGround && !player.isBlocking;
  const attackTypes = ["punchLight","punchMedium","punchHeavy","kickLight","kickMedium","kickHeavy"];
  for (const type of attackTypes) {
    const pressed = input.isDown(type);
    if (pressed && !player.previousButtons[type]) {
      startAttack(player, type);
      if (type === "punchHeavy" && player.weaponId === "chappal") {
        if (throwChappal(weaponManager, player)) player.hasHit = true;
      }
    }
    player.previousButtons[type] = pressed;
  }
  const specialPressed = input.isDown("special") && !player.previousSpecial;
  const pickupPressed = input.isDown("interact") && !player.previousInteract;
  if (specialPressed) activateSpecial(player, bot);
  if (pickupPressed && weaponManager) weaponManager.interactRequested = true;
  player.previousSpecial = input.isDown("special");
  player.previousInteract = input.isDown("interact");

  const distance = Math.abs(player.x + player.width / 2 - (bot.x + bot.width / 2));
  bot.blockReactionCooldown = Math.max(0, (bot.blockReactionCooldown ?? 0) - deltaTime);
  bot.blockTimer = Math.max(0, (bot.blockTimer ?? 0) - deltaTime);
  const blockChance = (bot.id === "bunty" ? 0.72 : bot.id === "golu" ? 0.22 : 0.4) * difficultyTuning.block;
  if (player.attackTimer > 0 && distance < 165 && bot.blockReactionCooldown <= 0 && Math.random() < blockChance) {
    bot.blockTimer = bot.id === "bunty" ? 0.48 : 0.35;
    bot.blockReactionCooldown = bot.id === "bunty" ? 0.85 : 1.2;
  }
  bot.isBlocking = bot.blockTimer > 0;
  if (bot.weaponId === "chappal" && distance > 125 && distance < 270) throwChappal(weaponManager, bot, player);
  const preferredRange = bot.id === "lamboo" ? 145 : bot.id === "golu" ? 125 : 115;
  if (distance < preferredRange && bot.attackCooldown <= 0 && !bot.isBlocking && Math.random() < (difficulty === "easy" ? 0.72 : difficulty === "hard" ? 1 : 0.88)) {
    const type = bot.id === "pappu" ? "punchLight" : bot.id === "golu" ? "kickHeavy" : "punchMedium";
    startAttack(bot, type);
  }
  if (bot.specialCooldown <= 0 && !bot.isBlocking) {
    const useSpecial = (bot.id === "golu" && distance < 155 && Math.random() < 0.018 * difficultyTuning.special) ||
      (bot.id === "lamboo" && distance < 190 && distance > 90 && Math.random() < 0.022 * difficultyTuning.special) ||
      (bot.id === "chhotu" && distance < 150 && Math.random() < 0.026 * difficultyTuning.special) ||
      (bot.id === "pappu" && distance < 220 && Math.random() < 0.018 * difficultyTuning.special) ||
      (bot.id === "bunty" && bot.hp / bot.maxHp < 0.62 && Math.random() < 0.02 * difficultyTuning.special);
    if (useSpecial) activateSpecial(bot, player);
  }
  applyAttack(player, bot);
  applyAttack(bot, player);
}
