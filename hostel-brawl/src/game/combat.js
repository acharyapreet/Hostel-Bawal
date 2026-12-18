import { WEAPON_DATA, throwChappal } from "./weapons";

function startAttack(fighter, type) {
  if (fighter.attackCooldown > 0 || fighter.isBlocking) return;
  const weapon = fighter.weaponId ? WEAPON_DATA[fighter.weaponId] : null;
  fighter.attackType = type;
  fighter.attackTimer = type === "heavy" ? 0.32 : 0.18;
  const baseCooldown = type === "heavy" ? 0.9 : 0.45;
  const weaponCooldown = weapon ? weapon.cooldown * (type === "heavy" ? 1.25 : 1) : baseCooldown;
  fighter.attackCooldown = fighter.rapidTimer > 0 && type === "normal" ? weaponCooldown * 0.45 : weaponCooldown;
  fighter.hasHit = false;
}

function isTargetInRange(attacker, target, range) {
  const attackerCenter = attacker.x + attacker.width / 2;
  const targetCenter = target.x + target.width / 2;
  const horizontalDistance = (targetCenter - attackerCenter) * attacker.facing;
  const verticalDistance = Math.abs((target.y + target.height / 2) - (attacker.y + attacker.height / 2));
  return horizontalDistance > 0 && horizontalDistance <= range && verticalDistance < 55;
}

function applyDamage(attacker, target, damage) {
  const blocked = target.isBlocking;
  if (blocked) damage *= 0.3;
  if (target.shieldTimer > 0) damage *= 0.2;
  target.hp = Math.max(0, target.hp - damage);
  target.hitFlash = 0.15;
  target.hitReactionTimer = blocked ? 0.08 : 0.2;
  target.hitDirection = attacker.facing;
  target.impactTimer = 0.18;
  target.vx = attacker.facing * (blocked ? 65 : 180);
  if (!blocked) { target.vy = -90; target.onGround = false; }
}

function applyAttack(attacker, target) {
  if (attacker.attackTimer <= 0 || attacker.hasHit) return;
  const weapon = attacker.weaponId ? WEAPON_DATA[attacker.weaponId] : null;
  let range = weapon ? weapon.range : attacker.attackType === "heavy" ? 105 : 75;
  if (!weapon && attacker.id === "lamboo") range = attacker.attackType === "heavy" ? 145 : 115;
  if (weapon && attacker.attackType === "heavy") range += 14;
  if (!isTargetInRange(attacker, target, range)) return;

  let damage = attacker.attackType === "heavy"
    ? 15 + attacker.strength * 0.55
    : 8 + attacker.strength * 0.35;
  if (weapon) damage = (attacker.attackType === "heavy" ? 12 : 9) + attacker.strength * 0.22;
  if (weapon) damage *= weapon.damage;
  if (attacker.attackBoostTimer > 0) damage *= 1.5;
  if (attacker.rapidTimer > 0) damage *= 1.25;
  applyDamage(attacker, target, damage);
  attacker.hasHit = true;
  if (weapon) {
    attacker.weaponDurability = Math.max(0, attacker.weaponDurability - (attacker.attackType === "heavy" ? 1.5 : 1));
    if (attacker.weaponDurability <= 0) {
      attacker.weaponId = null;
      attacker.weaponDurability = 0;
    }
  }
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
      if (distance <= 170 && verticalDistance < 100) { applyDamage(player, bot, 22); bot.vx = player.facing * 220; }
      break;
    case "lamboo":
      triggerSpecialEffect(player, 0.38);
      if (isTargetInRange(player, bot, 180)) applyDamage(player, bot, 20);
      break;
    case "chhotu":
      triggerSpecialEffect(player, 0.28); player.dashTimer = 0.25;
      if (distance <= 145 && verticalDistance < 60) applyDamage(player, bot, 16);
      break;
    case "pappu": player.rapidTimer = 3; break;
    case "bunty": player.shieldTimer = 3; break;
    default: break;
  }
  player.specialCooldown = 6;
}

export function updateCombat(player, bot, input, deltaTime, weaponManager = null) {
  if (player.hp <= 0 || bot.hp <= 0) return;
  for (const fighter of [player, bot]) {
    fighter.hitReactionTimer = Math.max(0, (fighter.hitReactionTimer ?? 0) - deltaTime);
    fighter.attackCooldown = Math.max(0, fighter.attackCooldown - deltaTime);
    fighter.attackTimer = Math.max(0, fighter.attackTimer - deltaTime);
    fighter.hitFlash = Math.max(0, fighter.hitFlash - deltaTime);
    fighter.specialCooldown = Math.max(0, fighter.specialCooldown - deltaTime);
    fighter.impactTimer = Math.max(0, (fighter.impactTimer ?? 0) - deltaTime);
    fighter.specialEffectTimer = Math.max(0, (fighter.specialEffectTimer ?? 0) - deltaTime);
    fighter.weaponThrowCooldown = Math.max(0, (fighter.weaponThrowCooldown ?? 0) - deltaTime);
    if (fighter.specialEffectTimer === 0) fighter.specialEffectType = null;
    fighter.rapidTimer = Math.max(0, fighter.rapidTimer - deltaTime);
    fighter.shieldTimer = Math.max(0, fighter.shieldTimer - deltaTime);
    if (fighter.attackTimer === 0) { fighter.attackType = null; fighter.hasHit = false; }
  }

  player.isBlocking = input.isDown("l");
  const normalPressed = input.isDown("j") && !player.previousJ;
  const heavyPressed = input.isDown("k") && !player.previousK;
  const specialPressed = input.isDown("u") && !player.previousU;
  const throwPressed = input.isDown("i") && !player.previousI;
  if (normalPressed) startAttack(player, "normal");
  if (heavyPressed) startAttack(player, "heavy");
  if (specialPressed) activateSpecial(player, bot);
  if (throwPressed) throwChappal(weaponManager, player, bot);
  player.previousJ = input.isDown("j");
  player.previousK = input.isDown("k");
  player.previousU = input.isDown("u");
  player.previousI = input.isDown("i");

  const distance = Math.abs(player.x + player.width / 2 - (bot.x + bot.width / 2));
  bot.blockReactionCooldown = Math.max(0, (bot.blockReactionCooldown ?? 0) - deltaTime);
  bot.blockTimer = Math.max(0, (bot.blockTimer ?? 0) - deltaTime);
  if (player.attackTimer > 0 && distance < 150 && bot.blockReactionCooldown <= 0 && Math.random() < 0.4) {
    bot.blockTimer = 0.35; bot.blockReactionCooldown = 1.2;
  }
  bot.isBlocking = bot.blockTimer > 0;

  if (bot.weaponId === "chappal" && distance > 125 && distance < 270) {
    if (throwChappal(weaponManager, bot, player)) bot.weaponThrowCooldown = 1.1;
  }
  if (distance < 115 && bot.attackCooldown <= 0 && !bot.isBlocking) {
    startAttack(bot, Math.random() < 0.25 ? "heavy" : "normal");
  }
  applyAttack(player, bot);
  applyAttack(bot, player);
}
