
import { GAME_CONFIG } from "./config.js";


export function createFighter(character, x, facing) {
  // Character-specific hurtboxes follow each enlarged 1.4x silhouette while
  // keeping every fighter's feet aligned to the same arena floor.
  const dimensions = {
    golu: { width: 76, height: 92 },
    lamboo: { width: 46, height: 112 },
    chhotu: { width: 50, height: 74 },
    pappu: { width: 52, height: 94 },
    bunty: { width: 52, height: 94 },
  };
  const { width, height } = dimensions[character.id] || dimensions.bunty;

  return {

    id: character.id,
    name: character.name,
    color: character.color,

    x,
    y: GAME_CONFIG.ARENA.GROUND_Y - height,

    width,
    height,

    vx: 0,
    vy: 0,
    impactTimer: 0,
    speed: character.speed,
    jumpForce: character.jump,
    strength: character.strength,

    maxHp: character.hp,
    hp: character.hp,
    displayHp: character.hp,
    trailHp: character.hp,

    facing,
    onGround: true,
    jumpKeyWasDown: false,

    // Combat state
    isBlocking: false,
    attackType: null,
    attackTimer: 0,
    attackCooldown: 0,
    hasHit: false,
    specialCooldown: 0,

    // Combo & score state
    comboCount: 0,
    comboTimer: 0,
    comboMaxTimer: 1.6,
    score: 0,
    lastHitCrit: false,
    lastHitFinisher: false,

// Special ability timers
rapidTimer: 0,
shieldTimer: 0,
dashTimer: 0,

    // Input state
    previousAttack: false,
    previousSpecial: false,
    previousThrow: false,
    previousButtons: {},
    attackElapsed: 0,
    attackDuration: 0,
    attackFamily: null,
    attackHitActive: false,
    isCrouching: false,
    weaponId: null,
    weaponDurability: 0,
    animTime: 0,
    landingTimer: 0,
    poseState: "neutral",

    // AI defence state
    blockTimer: 0,
    blockReactionCooldown: 0,

    // Hit effect
    hitFlash: 0,
hitReactionTimer: 0,
hitDirection: 1,
  };
}



function moveToward(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

export function updatePlayer(player, input, deltaTime) {
  let direction = 0;

  if (input.isDown("left")) direction -= 1;
  if (input.isDown("right")) direction += 1;

  const inHitStun = (player.hitReactionTimer || 0) > 0;
  const speedMultiplier = player.speedBoostTimer > 0 ? 1.4 : 1;
  const crouchMultiplier = player.isCrouching ? 0.55 : 1;
  const attackMultiplier = player.attackTimer > 0 && player.onGround ? 0.25 : 1;
  const targetVx = direction * player.speed * speedMultiplier * crouchMultiplier * attackMultiplier;

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - deltaTime);
    player.vx = player.facing * player.speed * 2.5;
  } else if (inHitStun) {
    const knockbackFriction = player.onGround ? 900 : 280;
    player.vx = moveToward(player.vx, 0, knockbackFriction * deltaTime);
  } else if (player.isBlocking && player.onGround) {
    player.vx = moveToward(player.vx, 0, 2200 * deltaTime);
  } else {
    const accel = player.onGround ? (direction !== 0 ? 2600 : 3200) : (direction !== 0 ? 1500 : 420);
    player.vx = moveToward(player.vx, targetVx, accel * deltaTime);
  }

  if (direction !== 0 && player.dashTimer <= 0 && !inHitStun && player.attackTimer <= 0) {
    player.facing = direction;
  }
  player.isCrouching = input.isDown("crouch") && player.onGround && !player.isBlocking;

  const jumpPressed = input.isDown("jump");
  const bufferedJump = typeof input.hasBuffered === "function" && input.hasBuffered("jump");
  const wantsJump = (jumpPressed && !player.jumpKeyWasDown) || (bufferedJump && !player.jumpKeyWasDown);

  if (
    wantsJump &&
    player.onGround &&
    !inHitStun &&
    !player.isBlocking
  ) {
    player.vy = -player.jumpForce;
    player.onGround = false;
    player.isCrouching = false;
    if (typeof input.consumeBuffered === "function") input.consumeBuffered("jump");
  }

  player.jumpKeyWasDown = jumpPressed;

  player.animTime = (player.animTime || 0) + deltaTime;
  player.landingTimer = Math.max(0, (player.landingTimer || 0) - deltaTime);
  applyPhysics(player, deltaTime);
}


export function updateBot(bot, target, deltaTime, pickup = null, weaponPickup = null, difficulty = "medium") {
  const difficultyTuning = {
    easy: { speed: 0.78, decision: 1.35, jump: 0.55, evade: 0.55 },
    medium: { speed: 1, decision: 1, jump: 1, evade: 1 },
    hard: { speed: 1.13, decision: 0.72, jump: 1.35, evade: 1.4 },
  }[difficulty] || { speed: 1, decision: 1, jump: 1, evade: 1 };
  const botCenter = bot.x + bot.width / 2;
  const targetCenter = target.x + target.width / 2;
  const distanceX = targetCenter - botCenter;
  const absoluteDistance = Math.abs(distanceX);
  const hpRatio = bot.hp / Math.max(1, bot.maxHp);
  const towardTarget = distanceX >= 0 ? 1 : -1;

  bot.aiDecisionTimer = Math.max(0, (bot.aiDecisionTimer || 0) - deltaTime);
  bot.aiJumpCooldown = Math.max(0, (bot.aiJumpCooldown || 0) - deltaTime);
  bot.aiRepositionTimer = Math.max(0, (bot.aiRepositionTimer || 0) - deltaTime);
  bot.aiDashCooldown = Math.max(0, (bot.aiDashCooldown || 0) - deltaTime);

  // Decisions are deliberately slower and persistent. The old AI changed its
  // strafe direction several times per second, causing visible left/right jitter.
  if (bot.aiDecisionTimer <= 0) {
    bot.aiDecisionTimer = (0.85 + Math.random() * 0.45) * difficultyTuning.decision;
    bot.aiJumpIntent = Math.random() < (bot.id === "pappu" ? 0.22 : 0.13) * difficultyTuning.jump;
    bot.aiEvadeIntent = Math.random() < (bot.id === "chhotu" ? 0.42 : 0.2) * difficultyTuning.evade;
  }

  // Pickups are strategic detours, not frame-by-frame target switches.
  let desiredPickup = null;
  let pickupUrgency = 0;
  if (pickup) {
    if (pickup.id === "paratha" && bot.maxHp - bot.hp >= 13) pickupUrgency = hpRatio < 0.55 ? 3 : 1.35;
    if (pickup.id === "energy" && !(bot.speedBoostTimer > 1)) pickupUrgency = 1.25;
    if (pickup.id === "maggi" && !(bot.attackBoostTimer > 1)) pickupUrgency = 1.4;
    if (pickup.id === "chappal" && absoluteDistance > 155 && !(bot.dashTimer > 0)) pickupUrgency = 1.1;
    if (pickupUrgency > 0) desiredPickup = pickup;
  }
  if (weaponPickup) {
    const needsWeapon = !bot.weaponId || (bot.weaponDurability || 0) <= 2;
    if (needsWeapon && 2.0 > pickupUrgency) {
      desiredPickup = weaponPickup;
      pickupUrgency = 2.0;
    }
  }

  let direction = 0;
  let seekingPickup = false;
  bot.aiSeekingWeapon = Boolean(weaponPickup && desiredPickup === weaponPickup && !bot.weaponId);
  if (desiredPickup && pickupUrgency > 0) {
    const pickupDistance = Math.abs(desiredPickup.x - botCenter);
    const safeToCollect = absoluteDistance > 115 || hpRatio < 0.38 || pickupDistance < 90;
    if (pickupDistance < 420 && safeToCollect) {
      seekingPickup = true;
      if (pickupDistance > 24) direction = desiredPickup.x > botCenter ? 1 : -1;
    }
  }

  if (!seekingPickup) {
    // Retreat is a committed short movement with a cooldown, not a constantly
    // recalculated direction. It ends naturally and the bot re-engages.
    if (hpRatio < 0.32 && absoluteDistance < 190 && bot.aiRepositionTimer <= 0) {
      bot.aiRepositionTimer = 0.95;
      bot.aiRetreatDirection = -towardTarget;
    }

    const retreating = bot.aiRepositionTimer > 0 && hpRatio < 0.42;
    const nearLeft = bot.x <= GAME_CONFIG.ARENA.LEFT + 14;
    const nearRight = bot.x + bot.width >= GAME_CONFIG.ARENA.RIGHT - 14;
    if (retreating) {
      direction = bot.aiRetreatDirection || -towardTarget;
      if ((nearLeft && direction < 0) || (nearRight && direction > 0)) direction *= -1;
    } else {
      // Each fighter has a preferred combat distance. Use a wide dead-zone so
      // tiny position changes never reverse movement direction.
      const preferred = bot.id === "lamboo" ? 132 : bot.id === "golu" ? 82 : bot.id === "bunty" ? 112 : 100;
      const approachThreshold = preferred + 24;
      const retreatThreshold = Math.max(48, preferred - 34);

      if (absoluteDistance > approachThreshold) {
        direction = towardTarget;
      } else if (absoluteDistance < retreatThreshold && bot.id === "lamboo") {
        direction = -towardTarget;
      } else {
        direction = 0;
      }

      // Only move around when there's a real tactical reason (corner pressure),
      // not random idle strafing while already in a useful attack position.
      if (direction === 0 && (nearLeft || nearRight)) {
        if ((nearLeft && targetCenter < botCenter) || (nearRight && targetCenter > botCenter)) direction = towardTarget;
      }
    }
  }

  const personalitySpeed = bot.id === "chhotu" ? 0.96 : bot.id === "golu" ? 0.74 : bot.id === "pappu" ? 0.9 : bot.id === "lamboo" ? 0.82 : 0.76;
  const speedMultiplier = bot.speedBoostTimer > 0 ? 1.4 : 1;
  const retreatMultiplier = !seekingPickup && hpRatio < 0.42 && bot.aiRepositionTimer > 0 ? 1.12 : 1;
  bot.animTime = (bot.animTime || 0) + deltaTime;
  bot.landingTimer = Math.max(0, (bot.landingTimer || 0) - deltaTime);
  bot.dashTimer = Math.max(0, (bot.dashTimer || 0) - deltaTime);
  const inHitStun = (bot.hitReactionTimer || 0) > 0;
  if (bot.dashTimer > 0) {
    bot.vx = towardTarget * bot.speed * 2.15;
  } else if (inHitStun) {
    const knockbackFriction = bot.onGround ? 900 : 280;
    bot.vx = moveToward(bot.vx, 0, knockbackFriction * deltaTime);
  } else if (bot.isBlocking && bot.onGround) {
    bot.vx = moveToward(bot.vx, 0, 2200 * deltaTime);
  } else {
    const attackMultiplier = bot.attackTimer > 0 && bot.onGround ? 0.25 : 1;
    const targetVx = direction * bot.speed * personalitySpeed * speedMultiplier * retreatMultiplier * difficultyTuning.speed * attackMultiplier;
    const accel = bot.onGround ? (direction !== 0 ? 2200 : 2800) : 1400;
    bot.vx = moveToward(bot.vx, targetVx, accel * deltaTime);
  }

  // Chhotu's dash is triggered on a cooldown, never by per-frame randomness.
  if (bot.id === "chhotu" && !seekingPickup && hpRatio > 0.28 && absoluteDistance > 155 && absoluteDistance < 285 && bot.onGround && bot.aiDashCooldown <= 0 && bot.aiDecisionTimer > 0.75) {
    bot.dashTimer = 0.2;
    bot.aiDashCooldown = 3.1;
  }

  // Always face the opponent while fighting; face a pickup only while collecting.
  if (seekingPickup && desiredPickup) bot.facing = desiredPickup.x >= botCenter ? 1 : -1;
  else bot.facing = towardTarget;

  const shouldEvade = absoluteDistance < 170 && target.attackTimer > 0 && bot.aiEvadeIntent;
  const shouldHop = bot.aiJumpIntent && absoluteDistance > 110 && absoluteDistance < 300;
  const shouldEscape = hpRatio < 0.42 && bot.aiRepositionTimer > 0;
  if (bot.onGround && bot.aiJumpCooldown <= 0 && (shouldEvade || shouldHop || shouldEscape)) {
    bot.vy = -bot.jumpForce * (shouldEscape ? 0.9 : 0.8);
    bot.onGround = false;
    bot.aiJumpCooldown = shouldEvade ? 1.05 : 1.55;
    bot.aiJumpIntent = false;
    bot.aiEvadeIntent = false;
  }

  bot.animTime = (bot.animTime || 0) + deltaTime;
  bot.landingTimer = Math.max(0, (bot.landingTimer || 0) - deltaTime);
  applyPhysics(bot, deltaTime);
}

function applyPhysics(fighter, deltaTime) {
  const { ARENA, PHYSICS } = GAME_CONFIG;
  const wasAirborne = !fighter.onGround;

  // Gravity
  fighter.vy += PHYSICS.GRAVITY * deltaTime;

  // Position update
  fighter.x += fighter.vx * deltaTime;
  fighter.y += fighter.vy * deltaTime;

  // Left boundary
  if (fighter.x < ARENA.LEFT) {
    fighter.x = ARENA.LEFT;
    fighter.vx = 0;
  }

  // Right boundary
  if (fighter.x + fighter.width > ARENA.RIGHT) {
    fighter.x = ARENA.RIGHT - fighter.width;
    fighter.vx = 0;
  }

  // Ground collision
  const groundTop = ARENA.GROUND_Y - fighter.height;

  if (fighter.y >= groundTop) {
    fighter.y = groundTop;
    fighter.vy = 0;
    fighter.onGround = true;
    if (wasAirborne) fighter.landingTimer = 0.16;
  } else {
    fighter.onGround = false;
  }
}

export function resolveFighterCollisions(player, bot) {
  if (!player || !bot) return;
  const { ARENA } = GAME_CONFIG;

  const verticalOverlap =
    player.y < bot.y + bot.height - 6 &&
    player.y + player.height - 6 > bot.y;
  if (!verticalOverlap) return;

  const playerCenter = player.x + player.width / 2;
  const botCenter = bot.x + bot.width / 2;
  const minSeparation = (player.width + bot.width) * 0.46;
  const deltaX = playerCenter - botCenter;
  const overlap = minSeparation - Math.abs(deltaX);

  if (overlap > 0) {
    const pushDir = deltaX >= 0 ? 1 : -1;
    player.x += pushDir * (overlap * 0.5);
    bot.x -= pushDir * (overlap * 0.5);
  }

  for (const fighter of [player, bot]) {
    if (fighter.x < ARENA.LEFT) fighter.x = ARENA.LEFT;
    if (fighter.x + fighter.width > ARENA.RIGHT) fighter.x = ARENA.RIGHT - fighter.width;
  }
}
