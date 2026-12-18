
import { GAME_CONFIG } from "./config";


export function createFighter(character, x, facing) {
  const height = 64;

  return {

    id: character.id,
    name: character.name,
    color: character.color,

    x,
    y: GAME_CONFIG.ARENA.GROUND_Y - height,

    width: 42,
    height,

    vx: 0,
    vy: 0,
    impactTimer: 0,
    speed: character.speed,
    jumpForce: character.jump,
    strength: character.strength,

    maxHp: character.hp,
    hp: character.hp,

    facing,
    onGround: true,

    // Combat state
    isBlocking: false,
    attackType: null,
    attackTimer: 0,
    attackCooldown: 0,
    hasHit: false,
    specialCooldown: 0,
previousU: false,

// Special ability timers
rapidTimer: 0,
shieldTimer: 0,
dashTimer: 0,

    // Input state
    previousJ: false,
    previousK: false,

    // AI defence state
    blockTimer: 0,
    blockReactionCooldown: 0,

    // Hit effect
    hitFlash: 0,
hitReactionTimer: 0,
hitDirection: 1,
  };
}



export function updatePlayer(player, input, deltaTime) {
  let direction = 0;

  if (input.isDown("a")) direction -= 1;
  if (input.isDown("d")) direction += 1;

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(
      0,
      player.dashTimer - deltaTime
    );

    player.vx = player.facing * player.speed * 2.5;
  } else {
    const speedMultiplier =
    player.speedBoostTimer > 0 ? 1.4 : 1;

    player.vx = direction * player.speed * speedMultiplier;
  }

  if (direction !== 0 && player.dashTimer <= 0) {
    player.facing = direction;
  }

  const jumpPressed = input.isDown("w");

  if (
    jumpPressed &&
    !player.jumpKeyWasDown &&
    player.onGround
  ) {
    player.vy = -player.jumpForce;
    player.onGround = false;
  }

  player.jumpKeyWasDown = jumpPressed;

  applyPhysics(player, deltaTime);
}


export function updateBot(bot, target, deltaTime) {
  const distance = target.x - bot.x;
  const absoluteDistance = Math.abs(distance);

  let direction = 0;

  // Bot target se door hai to uski taraf move karega.
  if (absoluteDistance > 75) {
    direction = distance > 0 ? 1 : -1;
  }

  const speedMultiplier =
  bot.speedBoostTimer > 0 ? 1.4 : 1;

bot.vx = direction * bot.speed * 0.72 * speedMultiplier;

  if (direction !== 0) {
    bot.facing = direction;
  }

  // Bot kabhi-kabhi jump bhi karega.
  if (
    bot.onGround &&
    absoluteDistance > 140 &&
    Math.random() < 0.012
  ) {
    bot.vy = -bot.jumpForce * 0.85;
    bot.onGround = false;
  }

  applyPhysics(bot, deltaTime);
}

function applyPhysics(fighter, deltaTime) {
  const { ARENA, PHYSICS } = GAME_CONFIG;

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
  } else {
    fighter.onGround = false;
  }
}
