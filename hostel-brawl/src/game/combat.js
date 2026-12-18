import { WEAPON_DATA, throwChappal, getWeaponPose } from "./weapons.js";

export const ATTACKS = {
  punchLight:  { family: "punch", tier: "light",  duration: 0.26, cooldown: 0.30, damage: 7,  range: 68,  active: [0.28, 0.68], knockback: 135 },
  punchMedium: { family: "punch", tier: "medium", duration: 0.36, cooldown: 0.46, damage: 11, range: 84,  active: [0.32, 0.72], knockback: 170 },
  punchHeavy:  { family: "punch", tier: "heavy",  duration: 0.54, cooldown: 0.78, damage: 18, range: 96,  active: [0.40, 0.72], knockback: 235 },
  kickLight:   { family: "kick",  tier: "light",  duration: 0.30, cooldown: 0.36, damage: 8,  range: 80,  active: [0.26, 0.68], knockback: 145 },
  kickMedium:  { family: "kick",  tier: "medium", duration: 0.42, cooldown: 0.54, damage: 13, range: 100, active: [0.32, 0.72], knockback: 185 },
  kickHeavy:   { family: "kick",  tier: "heavy",  duration: 0.58, cooldown: 0.84, damage: 20, range: 114, active: [0.40, 0.76], knockback: 250 },
};

export function getHurtbox(fighter) {
  const crouchShrink = fighter.isCrouching ? fighter.height * 0.32 : 0;
  return {
    x: fighter.x,
    y: fighter.y + crouchShrink,
    width: fighter.width,
    height: fighter.height - crouchShrink,
  };
}

export function getAttackHitbox(fighter) {
  const def = ATTACKS[fighter.attackType] || ATTACKS.punchMedium;
  const reachBonus = fighter.id === "lamboo" ? 16 : fighter.id === "chhotu" ? -4 : 0;
  const reach = def.range + reachBonus;
  const centerX = fighter.x + fighter.width / 2;
  const boxHeight = fighter.attackPose === "crouch" ? 28 : fighter.attackPose === "air" ? 38 : 34;
  const boxY = fighter.attackPose === "crouch"
    ? fighter.y + fighter.height - 30
    : fighter.attackPose === "air"
    ? fighter.y + fighter.height * 0.35
    : fighter.y + fighter.height * 0.24;

  return {
    x: fighter.facing >= 0 ? centerX : centerX - reach,
    y: boxY,
    width: reach,
    height: boxHeight,
  };
}

export function boxesOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function startAttack(fighter, type = "punchMedium") {
  if (fighter.attackCooldown > 0 || fighter.isBlocking || fighter.hitReactionTimer > 0) return false;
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
  return true;
}

function applyDamage(attacker, target, baseDamage, knockback = 180, weaponHit = false, isSpecial = false) {
  const blocked = target.isBlocking;
  let damage = baseDamage;
  let isCrit = false;
  let isFinisher = false;

  if (!blocked && !isSpecial) {
    const isCounter = target.attackTimer > 0;
    const critChance = isCounter ? 0.28 : 0.12;
    if (Math.random() < critChance) {
      damage *= 1.35;
      isCrit = true;
    }
  }

  if (!blocked) {
    attacker.comboCount = (attacker.comboTimer > 0 ? attacker.comboCount : 0) + 1;
    attacker.comboTimer = attacker.comboMaxTimer || 1.6;
    if (attacker.comboCount >= 3 && attacker.comboCount % 3 === 0) {
      damage *= 1.25;
      knockback += 45;
      isFinisher = true;
    }
    attacker.score = (attacker.score || 0) + Math.round(damage * 10 + attacker.comboCount * 25);
    target.comboCount = 0;
    target.comboTimer = 0;
  }

  if (blocked) damage *= 0.3;
  if (target.shieldTimer > 0) damage *= 0.25;

  target.hp = Math.max(0, target.hp - damage);
  target.hitFlash = 0.15;
  target.hitReactionTimer = blocked ? 0.10 : (weaponHit || isFinisher || isSpecial) ? 0.28 : 0.20;
  target.hitDirection = attacker.facing;
  target.impactTimer = (isFinisher || isCrit || isSpecial) ? 0.24 : 0.18;
  target.lastHitKind = blocked ? "block" : weaponHit ? "weapon" : isSpecial ? "special" : "normal";
  target.lastWeaponId = weaponHit ? attacker.weaponId : null;
  target.lastHitCrit = isCrit;
  target.lastHitFinisher = isFinisher;
  attacker.lastHitCrit = isCrit;
  attacker.lastHitFinisher = isFinisher;
  target.damageNumber = Math.max(1, Math.round(damage));
  target.damageNumberTimer = 0.75;
  target.vx = attacker.facing * (blocked ? 75 : knockback);
  if (!blocked) {
    target.vy = (weaponHit || isFinisher || isSpecial) ? -125 : -90;
    target.onGround = false;
  }
}

function targetNearPoint(hurtbox, px, py, radius = 20) {
  const left = hurtbox.x - radius, right = hurtbox.x + hurtbox.width + radius;
  const top = hurtbox.y - radius, bottom = hurtbox.y + hurtbox.height + radius;
  return px >= left && px <= right && py >= top && py <= bottom;
}

function targetNearWeaponSegment(target, pose, radius = 18) {
  const hurtbox = getHurtbox(target);
  for (let step = 0; step <= 6; step++) {
    const t = step / 6;
    const px = pose.x + (pose.tipX - pose.x) * t;
    const py = pose.y + (pose.tipY - pose.y) * t;
    if (targetNearPoint(hurtbox, px, py, radius)) return true;
  }
  return false;
}

function applyAttack(attacker, target) {
  if (attacker.attackTimer <= 0 || attacker.hasHit) return;
  const progress = attacker.attackElapsed / Math.max(0.001, attacker.attackDuration);
  const def = ATTACKS[attacker.attackType] || ATTACKS.punchMedium;
  const active = progress >= def.active[0] && progress <= def.active[1];
  attacker.attackHitActive = active;
  if (!active) return;

  const weapon = attacker.weaponId ? WEAPON_DATA[attacker.weaponId] : null;
  if (weapon) {
    const pose = getWeaponPose(attacker);
    if (!targetNearWeaponSegment(target, pose, weapon.hitRadius || 22)) return;
    let damage = def.damage * weapon.damage;
    if (attacker.attackBoostTimer > 0) damage *= 1.45;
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

  const hitbox = getAttackHitbox(attacker);
  const hurtbox = getHurtbox(target);
  if (!boxesOverlap(hitbox, hurtbox)) return;

  let damage = def.damage + attacker.strength * 0.18;
  if (attacker.attackPose === "air") damage *= 1.15;
  if (attacker.attackBoostTimer > 0) damage *= 1.45;
  if (attacker.rapidTimer > 0) damage *= 1.25;
  applyDamage(attacker, target, damage, def.knockback, false);
  attacker.hasHit = true;
}

function triggerSpecialEffect(player, duration) {
  player.specialEffectType = player.id;
  player.specialEffectTimer = duration;
}

function activateSpecial(player, bot) {
  if (player.specialCooldown > 0 || player.isBlocking || player.hitReactionTimer > 0) return false;
  const distance = Math.abs(player.x + player.width / 2 - (bot.x + bot.width / 2));
  const verticalDistance = Math.abs(player.y - bot.y);
  switch (player.id) {
    case "golu":
      triggerSpecialEffect(player, 0.45);
      if (distance <= 170 && verticalDistance < 100) {
        applyDamage(player, bot, 24, 250, false, true);
        bot.vx = player.facing * 250;
      }
      break;
    case "lamboo":
      triggerSpecialEffect(player, 0.38);
      if (distance <= 185 && verticalDistance < 75) {
        applyDamage(player, bot, 22, 205, false, true);
      }
      break;
    case "chhotu":
      triggerSpecialEffect(player, 0.28);
      player.dashTimer = 0.25;
      if (distance <= 150 && verticalDistance < 60) {
        applyDamage(player, bot, 18, 195, false, true);
      }
      break;
    case "pappu":
      player.rapidTimer = 3.2;
      break;
    case "bunty":
      player.shieldTimer = 3.2;
      break;
    default:
      break;
  }
  player.specialCooldown = 6;
  return true;
}

export function updateCombat(player, bot, input, deltaTime, weaponManager = null, difficulty = "medium") {
  const difficultyTuning = {
    easy:   { block: 0.55, special: 0.55, attack: 0.68 },
    medium: { block: 1.00, special: 1.00, attack: 0.88 },
    hard:   { block: 1.28, special: 1.35, attack: 0.96 },
  }[difficulty] || { block: 1, special: 1, attack: 0.88 };

  for (const fighter of [player, bot]) {
    fighter.hitReactionTimer = Math.max(0, (fighter.hitReactionTimer ?? 0) - deltaTime);
    fighter.attackCooldown = Math.max(0, fighter.attackCooldown - deltaTime);
    if (fighter.attackTimer > 0) {
      fighter.attackTimer = Math.max(0, fighter.attackTimer - deltaTime);
      fighter.attackElapsed += deltaTime;
    }
    fighter.hitFlash = Math.max(0, fighter.hitFlash - deltaTime);
    fighter.specialCooldown = Math.max(0, fighter.specialCooldown - deltaTime);
    fighter.impactTimer = Math.max(0, (fighter.impactTimer ?? 0) - deltaTime);
    fighter.specialEffectTimer = Math.max(0, (fighter.specialEffectTimer ?? 0) - deltaTime);
    fighter.weaponThrowCooldown = Math.max(0, (fighter.weaponThrowCooldown ?? 0) - deltaTime);
    fighter.damageNumberTimer = Math.max(0, (fighter.damageNumberTimer ?? 0) - deltaTime);
    fighter.weaponBrokenTimer = Math.max(0, (fighter.weaponBrokenTimer ?? 0) - deltaTime);
    fighter.comboTimer = Math.max(0, (fighter.comboTimer ?? 0) - deltaTime);
    if (fighter.comboTimer === 0) fighter.comboCount = 0;
    if (fighter.specialEffectTimer === 0) fighter.specialEffectType = null;
    fighter.rapidTimer = Math.max(0, fighter.rapidTimer - deltaTime);
    fighter.shieldTimer = Math.max(0, fighter.shieldTimer - deltaTime);
    if (fighter.attackTimer === 0) {
      fighter.attackType = null;
      fighter.attackFamily = null;
      fighter.attackHitActive = false;
    }
  }

  if (player.hp <= 0 || bot.hp <= 0) return;

  player.isBlocking = input.isDown("block") && player.hitReactionTimer <= 0;
  player.isCrouching = input.isDown("crouch") && player.onGround && !player.isBlocking;

  const attackTypes = ["punchLight", "punchMedium", "punchHeavy", "kickLight", "kickMedium", "kickHeavy"];
  for (const type of attackTypes) {
    const pressed = input.isDown(type);
    const buffered = typeof input.hasBuffered === "function" && input.hasBuffered(type);
    const newlyPressed = pressed && !player.previousButtons[type];
    if (newlyPressed || (buffered && player.attackCooldown <= 0)) {
      if (startAttack(player, type)) {
        if (typeof input.consumeBuffered === "function") input.consumeBuffered(type);
        if (type === "punchHeavy" && player.weaponId === "chappal") {
          if (throwChappal(weaponManager, player)) player.hasHit = true;
        }
      }
    }
    player.previousButtons[type] = pressed;
  }

  const specialPressed = input.isDown("special") && !player.previousSpecial;
  const specialBuffered = typeof input.hasBuffered === "function" && input.hasBuffered("special");
  if (specialPressed || (specialBuffered && player.specialCooldown <= 0)) {
    if (activateSpecial(player, bot)) {
      if (typeof input.consumeBuffered === "function") input.consumeBuffered("special");
    }
  }
  player.previousSpecial = input.isDown("special");

  const distance = Math.abs(player.x + player.width / 2 - (bot.x + bot.width / 2));
  bot.blockReactionCooldown = Math.max(0, (bot.blockReactionCooldown ?? 0) - deltaTime);
  bot.blockTimer = Math.max(0, (bot.blockTimer ?? 0) - deltaTime);
  const blockChance = (bot.id === "bunty" ? 0.72 : bot.id === "golu" ? 0.22 : 0.4) * difficultyTuning.block;
  if (player.attackTimer > 0 && distance < 165 && bot.blockReactionCooldown <= 0 && Math.random() < blockChance) {
    bot.blockTimer = bot.id === "bunty" ? 0.48 : 0.35;
    bot.blockReactionCooldown = bot.id === "bunty" ? 0.85 : 1.2;
  }
  bot.isBlocking = bot.blockTimer > 0 && bot.hitReactionTimer <= 0;

  if (bot.weaponId === "chappal" && distance > 125 && distance < 270) {
    throwChappal(weaponManager, bot);
  }

  const preferredRange = bot.id === "lamboo" ? 145 : bot.id === "golu" ? 125 : 115;
  if (distance < preferredRange && bot.attackCooldown <= 0 && !bot.isBlocking && Math.random() < difficultyTuning.attack) {
    const type = bot.id === "pappu"
      ? (Math.random() < 0.65 ? "punchLight" : "kickLight")
      : bot.id === "golu"
      ? (Math.random() < 0.55 ? "kickHeavy" : "punchHeavy")
      : (Math.random() < 0.5 ? "punchMedium" : "kickMedium");
    startAttack(bot, type);
  }

  if (bot.specialCooldown <= 0 && !bot.isBlocking) {
    const useSpecial =
      (bot.id === "golu" && distance < 155 && Math.random() < 0.018 * difficultyTuning.special) ||
      (bot.id === "lamboo" && distance < 190 && distance > 90 && Math.random() < 0.022 * difficultyTuning.special) ||
      (bot.id === "chhotu" && distance < 150 && Math.random() < 0.026 * difficultyTuning.special) ||
      (bot.id === "pappu" && distance < 220 && Math.random() < 0.018 * difficultyTuning.special) ||
      (bot.id === "bunty" && bot.hp / bot.maxHp < 0.62 && Math.random() < 0.02 * difficultyTuning.special);
    if (useSpecial) activateSpecial(bot, player);
  }

  applyAttack(player, bot);
  applyAttack(bot, player);
}
