import { GAME_CONFIG } from "./config";

export function createFighter(character, x, facing) {
  const dimensions = {
    golu: { width: 78, height: 94 },
    lamboo: { width: 54, height: 116 },
    chhotu: { width: 52, height: 75 },
    pappu: { width: 56, height: 97 },
    bunty: { width: 56, height: 97 },
  };
  const { width, height } = dimensions[character.id] || { width: 56, height: 97 };
  return {
    id: character.id, name: character.name, color: character.color,
    x, y: GAME_CONFIG.ARENA.GROUND_Y - height, width, height,
    standingHeight: height, crouchHeight: 64,
    vx: 0, vy: 0, impactTimer: 0, speed: character.speed,
    jumpForce: character.jump, strength: character.strength,
    maxHp: character.hp, hp: character.hp, facing, onGround: true,
    isBlocking: false, isCrouching: false,
    attackType: null, attackTimer: 0, attackCooldown: 0, attackElapsed: 0,
    attackData: null, hitTargets: [], hitCount: 0, attackPhase: "idle",
    hasHit: false, specialCooldown: 0, previousSpecial: false,
    rapidTimer: 0, shieldTimer: 0, dashTimer: 0,
    previousAttack: false, previousThrow: false,
    blockTimer: 0, blockReactionCooldown: 0,
    hitFlash: 0, hitReactionTimer: 0, hitDirection: 1, knockbackTimer: 0,
    speedBoostTimer: 0, attackBoostTimer: 0, weaponThrowCooldown: 0,
    specialEffectTimer: 0, specialEffectType: null,
    comboCount: 0, comboTimer: 0, comboDamage: 0, blockStunTimer: 0,
    aiAttackReactionTimer: 0.35, aiBlockReactionTimer: 0, aiBlockPending: false,
    jumpKeyWasDown: false, aiDecisionTimer: 0, aiJumpCooldown: 0,
    aiRepositionTimer: 0, aiDashCooldown: 0,
  };
}

export function updatePlayer(player, input, deltaTime) {
  const crouching = input.isDown("crouch") && player.onGround && player.attackTimer <= 0;
  player.isCrouching = crouching;
  const targetHeight = crouching ? player.crouchHeight : player.standingHeight;
  if (player.onGround) {
    player.height = targetHeight;
    player.y = GAME_CONFIG.ARENA.GROUND_Y - targetHeight;
  }
  let direction = player.hitReactionTimer > 0 || player.blockStunTimer > 0
    ? 0
    : (input.isDown("right") ? 1 : 0) - (input.isDown("left") ? 1 : 0);
  player.knockbackTimer = Math.max(0, (player.knockbackTimer || 0) - deltaTime);
  if (player.hitReactionTimer > 0 || player.blockStunTimer > 0) {
    if (player.knockbackTimer > 0) player.vx *= Math.pow(0.035, deltaTime);
    else player.vx = 0;
  } else if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - deltaTime);
    player.vx = player.facing * player.speed * 2.5;
  } else {
    const boost = player.speedBoostTimer > 0 ? 1.4 : 1;
    player.vx = direction * player.speed * (crouching ? 0.28 : 1) * boost;
  }
  if (direction && player.dashTimer <= 0) player.facing = direction;
  const jumpPressed = input.isDown("jump") && !crouching && player.hitReactionTimer <= 0 && player.blockStunTimer <= 0;
  if (jumpPressed && !player.jumpKeyWasDown && player.onGround) {
    player.vy = -player.jumpForce; player.onGround = false;
    player.isCrouching = false; player.height = player.standingHeight;
    player.y = GAME_CONFIG.ARENA.GROUND_Y - player.height;
  }
  player.jumpKeyWasDown = jumpPressed;
  applyPhysics(player, deltaTime);
}

export function updateBot(bot, target, deltaTime, pickup = null, weaponPickup = null, difficulty = "medium") {
  const tuning = {
    easy: { speed: 0.78, decision: 1.35, jump: 0.55, evade: 0.55 },
    medium: { speed: 1, decision: 1, jump: 1, evade: 1 },
    hard: { speed: 1.12, decision: 0.76, jump: 1.25, evade: 1.25 },
  }[difficulty] || { speed: 1, decision: 1, jump: 1, evade: 1 };
  const bc = bot.x + bot.width / 2, tc = target.x + target.width / 2;
  const dx = tc - bc, distance = Math.abs(dx), toward = dx >= 0 ? 1 : -1;
  const hpRatio = bot.hp / Math.max(1, bot.maxHp);
  bot.aiDecisionTimer = Math.max(0, (bot.aiDecisionTimer || 0) - deltaTime);
  bot.aiJumpCooldown = Math.max(0, (bot.aiJumpCooldown || 0) - deltaTime);
  bot.aiRepositionTimer = Math.max(0, (bot.aiRepositionTimer || 0) - deltaTime);
  bot.aiDashCooldown = Math.max(0, (bot.aiDashCooldown || 0) - deltaTime);
  if (bot.aiDecisionTimer <= 0) {
    bot.aiDecisionTimer = (0.8 + Math.random() * 0.5) * tuning.decision;
    bot.aiJumpIntent = Math.random() < (bot.id === "pappu" ? 0.22 : 0.12) * tuning.jump;
    bot.aiEvadeIntent = Math.random() < 0.18 * tuning.evade;
  }
  let desiredPickup = null, urgency = 0;
  if (pickup) {
    if (pickup.id === "paratha" && bot.maxHp - bot.hp >= 13) urgency = hpRatio < 0.55 ? 3 : 1.35;
    if (pickup.id === "energy" && !(bot.speedBoostTimer > 1)) urgency = 1.25;
    if (pickup.id === "maggi" && !(bot.attackBoostTimer > 1)) urgency = 1.4;
    if (pickup.id === "chappal" && distance > 155 && !(bot.dashTimer > 0)) urgency = 1.1;
    if (urgency) desiredPickup = pickup;
  }
  if (weaponPickup && (!bot.weaponId || (bot.weaponDurability || 0) <= 2) && urgency < 2) {
    desiredPickup = weaponPickup; urgency = 2;
  }
  let direction = 0, seeking = false;
  if (desiredPickup && urgency > 0) {
    const pd = Math.abs(desiredPickup.x - bc);
    if (pd < 420 && (distance > 115 || hpRatio < 0.38 || pd < 90)) {
      seeking = true; if (pd > 24) direction = desiredPickup.x > bc ? 1 : -1;
    }
  }
  if (!seeking) {
    if (hpRatio < 0.32 && distance < 190 && bot.aiRepositionTimer <= 0) {
      bot.aiRepositionTimer = 0.9; bot.aiRetreatDirection = -toward;
    }
    const retreat = bot.aiRepositionTimer > 0 && hpRatio < 0.42;
    const preferred = bot.id === "lamboo" ? 142 : bot.id === "golu" ? 105 : bot.id === "bunty" ? 118 : 100;
    if (retreat) direction = bot.aiRetreatDirection || -toward;
    else if (distance > preferred + 35) direction = toward;
    else if (distance < preferred - 36 && bot.id === "lamboo") direction = -toward;
  }
  const personality = bot.id === "chhotu" ? 0.98 : bot.id === "golu" ? 0.74 : bot.id === "pappu" ? 0.9 : bot.id === "lamboo" ? 0.84 : 0.78;
  bot.dashTimer = Math.max(0, (bot.dashTimer || 0) - deltaTime);
  bot.knockbackTimer = Math.max(0, (bot.knockbackTimer || 0) - deltaTime);
  if (bot.hitReactionTimer > 0 || bot.blockStunTimer > 0) {
    bot.dashTimer = 0;
    if (bot.knockbackTimer > 0) bot.vx *= Math.pow(0.035, deltaTime);
    else bot.vx = 0;
  } else {
    bot.vx = bot.dashTimer > 0 ? toward * bot.speed * 2.1 : direction * bot.speed * personality * (bot.speedBoostTimer > 0 ? 1.4 : 1) * tuning.speed;
  }
  if (bot.id === "chhotu" && !seeking && distance > 155 && distance < 285 && bot.onGround && bot.aiDashCooldown <= 0) {
    bot.dashTimer = 0.2; bot.aiDashCooldown = 3.2;
  }
  bot.facing = seeking && desiredPickup ? (desiredPickup.x >= bc ? 1 : -1) : toward;
  const evade = distance < 175 && target.attackTimer > 0 && bot.aiEvadeIntent;
  const hop = bot.aiJumpIntent && distance > 110 && distance < 300;
  if (bot.onGround && bot.hitReactionTimer <= 0 && bot.blockStunTimer <= 0 && bot.aiJumpCooldown <= 0 && (evade || hop)) {
    bot.vy = -bot.jumpForce * 0.78; bot.onGround = false;
    bot.aiJumpCooldown = evade ? 1.1 : 1.55; bot.aiJumpIntent = false; bot.aiEvadeIntent = false;
  }
  applyPhysics(bot, deltaTime);
}

function applyPhysics(fighter, deltaTime) {
  const { ARENA, PHYSICS } = GAME_CONFIG;
  fighter.vy += PHYSICS.GRAVITY * deltaTime;
  fighter.x += fighter.vx * deltaTime;
  fighter.y += fighter.vy * deltaTime;
  if (fighter.x < ARENA.LEFT) { fighter.x = ARENA.LEFT; fighter.vx = 0; }
  if (fighter.x + fighter.width > ARENA.RIGHT) { fighter.x = ARENA.RIGHT - fighter.width; fighter.vx = 0; }
  const groundTop = ARENA.GROUND_Y - fighter.height;
  if (fighter.y >= groundTop) { fighter.y = groundTop; fighter.vy = 0; fighter.onGround = true; }
  else fighter.onGround = false;
}
