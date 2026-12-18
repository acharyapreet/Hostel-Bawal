import { WEAPON_DATA, throwChappal, interactWeapon } from "./weapons";

const MOVES = {
  lightPunch:  { name: "LIGHT PUNCH", kind: "punch", startup: 0.07, active: 0.10, recovery: 0.17, damage: 6, reach: 82, stun: 0.16, knockback: 105 },
  mediumPunch: { name: "MEDIUM PUNCH", kind: "punch", startup: 0.12, active: 0.11, recovery: 0.25, damage: 10, reach: 94, stun: 0.23, knockback: 155 },
  heavyPunch:  { name: "HEAVY PUNCH", kind: "punch", startup: 0.20, active: 0.12, recovery: 0.39, damage: 16, reach: 104, stun: 0.34, knockback: 235 },
  lightKick:   { name: "LIGHT KICK", kind: "kick", startup: 0.08, active: 0.11, recovery: 0.20, damage: 7, reach: 98, stun: 0.18, knockback: 125 },
  mediumKick:  { name: "MEDIUM KICK", kind: "kick", startup: 0.14, active: 0.12, recovery: 0.29, damage: 12, reach: 116, stun: 0.27, knockback: 185 },
  heavyKick:   { name: "HEAVY KICK", kind: "kick", startup: 0.22, active: 0.13, recovery: 0.42, damage: 18, reach: 128, stun: 0.38, knockback: 260 },
};


function startAttack(fighter, moveKey = "lightPunch") {
  if (fighter.attackTimer > 0 || fighter.attackCooldown > 0 || fighter.isBlocking || fighter.hitReactionTimer > 0 || fighter.blockStunTimer > 0) return false;
  const move = { ...(MOVES[moveKey] || MOVES.lightPunch) };
  if (!fighter.onGround) {
    move.airborne = true;
    move.name = `JUMP ${move.name}`;
    move.damage *= 1.08; move.reach += 12; move.startup *= 0.8;
  } else if (fighter.isCrouching) {
    move.name = `CROUCH ${move.name}`;
    move.reach += move.kind === "kick" ? 8 : 0;
    move.damage *= 1.06;
  }
  if (fighter.id === "lamboo" && move.kind === "punch") move.reach += 24;
  if (fighter.id === "golu") { move.damage *= 1.12; move.recovery *= 1.12; }
  if (fighter.id === "chhotu") { move.startup *= 0.82; move.damage *= 0.86; }
  if (fighter.id === "pappu") move.recovery *= 0.88;
  if (fighter.id === "pappu" && fighter.rapidTimer > 0) {
    move.startup = 0.045; move.active = 0.34; move.recovery = 0.15;
  }
  if (fighter.id === "bunty") move.recovery *= 0.94;
  const weapon = fighter.weaponId ? WEAPON_DATA[fighter.weaponId] : null;
  if (weapon) { move.reach = Math.max(move.reach, weapon.range); move.damage *= weapon.damage; }
  const total = move.startup + move.active + move.recovery;
  fighter.attackType = move.kind;
  fighter.attackMoveName = move.name;
  fighter.attackData = move;
  fighter.attackElapsed = 0;
  fighter.attackTimer = total;
  fighter.attackCooldown = Math.max(0.18, total * (fighter.rapidTimer > 0 ? 0.72 : 1.05));
  fighter.attackPhase = "startup";
  fighter.hitTargets = [];
  fighter.hitCount = 0;
  fighter.lastRapidHitAt = null;
  fighter.hasHit = false;
  return true;
}

function applyDamage(attacker, target, damage, move = {}) {
  const blocked = target.isBlocking;
  const shielded = target.shieldTimer > 0;
  const finalDamage = damage * (blocked ? 0.28 : 1) * (shielded ? 0.2 : 1);
  target.hp = Math.max(0, target.hp - finalDamage);
  if (!blocked) {
    attacker.comboCount = (attacker.comboTimer || 0) > 0 ? Math.min(12, (attacker.comboCount || 0) + 1) : 1;
    attacker.comboTimer = 1.15;
    attacker.comboDamage = (attacker.comboDamage || 0) + finalDamage;
  }
  if (!blocked) {
    target.attackTimer = 0;
    target.attackData = null;
    target.attackType = null;
    target.attackPhase = "idle";
    target.attackCooldown = Math.max(target.attackCooldown || 0, 0.16);
  }
  target.hitFlash = 0.15;
  target.hitReactionTimer = blocked ? 0.07 : (move.stun || 0.22);
  target.knockbackTimer = blocked ? 0.07 : 0.16;
  target.hitDirection = attacker.facing;
  target.impactTimer = 0.18;
  target.vx = attacker.facing * (blocked ? 62 : (move.knockback || 170));
  if (!blocked && !target.isCrouching) {
    target.vy = -Math.min(180, (move.knockback || 150) * 0.48);
    target.onGround = false;
  }
  if (blocked) {
    target.blockStunTimer = Math.max(target.blockStunTimer || 0, 0.12 + (move.damage || 8) * 0.006);
    target.vx = attacker.facing * 48;
  }
  return finalDamage;
}

function targetInMoveRange(attacker, target, move) {
  const ac = attacker.x + attacker.width / 2, tc = target.x + target.width / 2;
  const dx = (tc - ac) * attacker.facing;
  if (dx <= 0 || dx > move.reach + target.width * 0.28) return false;
  const ay = attacker.y + attacker.height * (move.kind === "kick" ? 0.72 : 0.48);
  const ty = target.y + target.height * 0.52;
  const vertical = Math.abs(ty - ay);
  const verticalAllowance = move.kind === "kick" ? 88 : 78;
  if (vertical > verticalAllowance) return false;
  if (move.kind === "kick" && target.isCrouching && attacker.isCrouching) return false;
  return true;
}

function applyAttack(attacker, target) {
  const move = attacker.attackData;
  if (!move || attacker.attackPhase !== "active" || !targetInMoveRange(attacker, target, move)) return;
  if (attacker.hitTargets.includes(target)) return;
  if (attacker.id === "pappu" && attacker.rapidTimer > 0 && attacker.hitCount < 3) {
    // Rapid mode deliberately creates three distinct, timed contact beats.
    const beat = attacker.hitCount;
    const interval = 0.105;
    if (attacker.lastRapidHitAt != null && attacker.attackElapsed - attacker.lastRapidHitAt < interval) return;
    attacker.lastRapidHitAt = attacker.attackElapsed;
    attacker.hitCount++;
    applyDamage(attacker, target, move.damage * 0.42 * (attacker.attackBoostTimer > 0 ? 1.5 : 1), { ...move, stun: 0.08, knockback: 54 });
    if (attacker.hitCount >= 3) attacker.hitTargets.push(target);
  } else {
    applyDamage(attacker, target, move.damage * (attacker.attackBoostTimer > 0 ? 1.5 : 1), move);
    attacker.hitTargets.push(target);
    attacker.hasHit = true;
  }
  if (attacker.weaponId) {
    attacker.weaponDurability = Math.max(0, (attacker.weaponDurability || 0) - 1);
    if (attacker.weaponDurability <= 0) { attacker.weaponId = null; attacker.weaponDurability = 0; }
  }
}

function triggerSpecialEffect(fighter, duration) {
  fighter.specialEffectType = fighter.id;
  fighter.specialEffectTimer = duration;
}

function activateSpecial(fighter, target) {
  if (fighter.specialCooldown > 0 || fighter.isBlocking || fighter.hitReactionTimer > 0) return;
  const distance = Math.abs(fighter.x + fighter.width / 2 - (target.x + target.width / 2));
  const vertical = Math.abs(fighter.y - target.y);
  switch (fighter.id) {
    case "golu":
      triggerSpecialEffect(fighter, 0.55);
      if (fighter.onGround && distance <= 178 && vertical < 115) {
        applyDamage(fighter, target, 23, { stun: 0.38, knockback: 275 });
        target.vy = -145;
      }
      break;
    case "lamboo":
      triggerSpecialEffect(fighter, 0.42);
      if (distance <= 205 && ((target.x + target.width / 2 - fighter.x - fighter.width / 2) * fighter.facing) > 0) {
        applyDamage(fighter, target, 20, { stun: 0.28, knockback: 185 });
      }
      break;
    case "chhotu":
      triggerSpecialEffect(fighter, 0.34); fighter.dashTimer = 0.28;
      if (distance <= 160 && vertical < 90) applyDamage(fighter, target, 16, { stun: 0.18, knockback: 125 });
      break;
    case "pappu":
      fighter.rapidTimer = 3.2; triggerSpecialEffect(fighter, 0.3); break;
    case "bunty":
      fighter.shieldTimer = 3.2; triggerSpecialEffect(fighter, 0.4); break;
    default: break;
  }
  fighter.specialCooldown = 6;
}

function updateAttackState(fighter, dt) {
  if (fighter.attackTimer > 0 && fighter.attackData) {
    fighter.attackElapsed += dt;
    const { startup, active } = fighter.attackData;
    if (fighter.attackElapsed < startup) fighter.attackPhase = "startup";
    else if (fighter.attackElapsed < startup + active) fighter.attackPhase = "active";
    else fighter.attackPhase = "recovery";
    fighter.attackTimer = Math.max(0, startup + active + fighter.attackData.recovery - fighter.attackElapsed);
    if (fighter.attackTimer <= 0) {
      fighter.attackType = null; fighter.attackData = null;
      fighter.attackPhase = "idle"; fighter.hasHit = false; fighter.hitTargets = [];
    }
  }
}

export function updateCombat(player, bot, input, deltaTime, weaponManager = null, difficulty = "medium") {
  const tuning = {
    easy: { block: 0.48, special: 0.7, attack: 0.72 },
    medium: { block: 0.78, special: 1, attack: 0.88 },
    hard: { block: 1, special: 1.25, attack: 1 },
  }[difficulty] || { block: 0.78, special: 1, attack: 0.88 };
  for (const f of [player, bot]) {
    f.hitReactionTimer = Math.max(0, (f.hitReactionTimer || 0) - deltaTime);
    f.attackCooldown = Math.max(0, (f.attackCooldown || 0) - deltaTime);
    f.hitFlash = Math.max(0, (f.hitFlash || 0) - deltaTime);
    f.specialCooldown = Math.max(0, (f.specialCooldown || 0) - deltaTime);
    f.impactTimer = Math.max(0, (f.impactTimer || 0) - deltaTime);
    f.specialEffectTimer = Math.max(0, (f.specialEffectTimer || 0) - deltaTime);
    f.weaponThrowCooldown = Math.max(0, (f.weaponThrowCooldown || 0) - deltaTime);
    f.rapidTimer = Math.max(0, (f.rapidTimer || 0) - deltaTime);
    f.shieldTimer = Math.max(0, (f.shieldTimer || 0) - deltaTime);
    f.blockStunTimer = Math.max(0, (f.blockStunTimer || 0) - deltaTime);
    f.comboTimer = Math.max(0, (f.comboTimer || 0) - deltaTime);
    if (!f.comboTimer) { f.comboCount = 0; f.comboDamage = 0; }
    if (!f.specialEffectTimer) f.specialEffectType = null;
    updateAttackState(f, deltaTime);
  }
  if (player.hp <= 0 || bot.hp <= 0) return;
  player.isBlocking = input.isDown("block") && player.attackTimer <= 0;
  const moveKeys = ["lightPunch", "mediumPunch", "heavyPunch", "lightKick", "mediumKick", "heavyKick"];
  const pressedMove = moveKeys.find((key) => input.wasPressed(key));
  if (pressedMove) startAttack(player, pressedMove);
  if (input.wasPressed("special")) activateSpecial(player, bot);
  if (input.wasPressed("interact") && weaponManager) {
    if (!throwChappal(weaponManager, player, bot)) interactWeapon(weaponManager, player);
  }

  const distance = Math.abs(player.x + player.width / 2 - (bot.x + bot.width / 2));
  bot.blockReactionCooldown = Math.max(0, (bot.blockReactionCooldown || 0) - deltaTime);
  bot.blockTimer = Math.max(0, (bot.blockTimer || 0) - deltaTime);
  bot.aiAttackReactionTimer = Math.max(0, (bot.aiAttackReactionTimer || 0) - deltaTime);
  bot.aiBlockReactionTimer = Math.max(0, (bot.aiBlockReactionTimer || 0) - deltaTime);
  const blockChance = (bot.id === "bunty" ? 0.7 : bot.id === "golu" ? 0.16 : 0.34) * tuning.block;
  if (player.attackPhase === "startup" && distance < 190 && bot.blockReactionCooldown <= 0 && !bot.aiBlockPending) {
    bot.aiBlockPending = true;
    bot.aiBlockReactionTimer = difficulty === "hard" ? 0.045 : difficulty === "medium" ? 0.08 : 0.13;
  }
  if (bot.aiBlockPending && bot.aiBlockReactionTimer <= 0) {
    bot.aiBlockPending = false;
    if (player.attackPhase === "startup" && distance < 190 && Math.random() < blockChance) {
      bot.blockTimer = bot.id === "bunty" ? 0.48 : 0.32;
      bot.blockReactionCooldown = difficulty === "hard" ? 0.82 : 1.25;
    }
  }
  if (player.attackPhase !== "startup") bot.aiBlockPending = false;
  bot.isBlocking = bot.blockTimer > 0 && bot.attackTimer <= 0;
  if (bot.weaponId === "chappal" && distance > 125 && distance < 270) throwChappal(weaponManager, bot, player);
  const preferred = bot.id === "lamboo" ? 165 : bot.id === "golu" ? 142 : 132;
  if (bot.attackCooldown <= 0 && !bot.isBlocking && bot.hitReactionTimer <= 0 && bot.blockStunTimer <= 0 && bot.aiAttackReactionTimer <= 0 && distance < preferred && Math.random() < tuning.attack) {
    const roll = Math.random();
    const move = roll < 0.24 ? "lightPunch" : roll < 0.46 ? "lightKick" : roll < 0.68 ? "mediumPunch" : roll < 0.84 ? "mediumKick" : roll < 0.93 ? "heavyPunch" : "heavyKick";
    if (startAttack(bot, move)) bot.aiAttackReactionTimer = difficulty === "hard" ? 0.24 : difficulty === "medium" ? 0.38 : 0.62;
  }
  if (bot.specialCooldown <= 0 && !bot.isBlocking && Math.random() < 0.012 * tuning.special) {
    const use =
      (bot.id === "golu" && distance < 178) ||
      (bot.id === "lamboo" && distance < 215 && distance > 75) ||
      (bot.id === "chhotu" && distance < 165) ||
      (bot.id === "pappu" && distance < 230) ||
      (bot.id === "bunty" && bot.hp / bot.maxHp < 0.62);
    if (use) activateSpecial(bot, player);
  }
  applyAttack(player, bot);
  applyAttack(bot, player);
}
