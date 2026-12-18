
function startAttack(fighter, type) {
  if (fighter.attackCooldown > 0 || fighter.isBlocking) {
    return;
  }

  fighter.attackType = type;
  fighter.attackTimer = type === "heavy" ? 0.32 : 0.18;
  fighter.attackCooldown = type === "heavy" ? 0.9 : 0.45;
  fighter.hasHit = false;
}

function isTargetInRange(attacker, target, range) {
  const attackerCenter = attacker.x + attacker.width / 2;
  const targetCenter = target.x + target.width / 2;

  const horizontalDistance =
    (targetCenter - attackerCenter) * attacker.facing;

  const verticalDistance = Math.abs(
    (target.y + target.height / 2) -
    (attacker.y + attacker.height / 2)
  );

  return (
    horizontalDistance > 0 &&
    horizontalDistance <= range &&
    verticalDistance < 55
  );
}

function applyAttack(attacker, target) {
  if (attacker.attackTimer <= 0 || attacker.hasHit) {
    return;
  }

  const range = attacker.attackType === "heavy" ? 105 : 75;

  if (!isTargetInRange(attacker, target, range)) {
    return;
  }

  let damage =
    attacker.attackType === "heavy"
      ? 15 + attacker.strength * 0.55
      : 8 + attacker.strength * 0.35;

  // Blocking reduces incoming damage.
  if (target.isBlocking) {
    damage *= 0.3;
  }

  target.hp = Math.max(0, target.hp - damage);

  attacker.hasHit = true;

  // Small hit reaction.
  target.hitFlash = 0.15;
}

export function updateCombat(player, bot, input, deltaTime) {
     // Stop combat if either fighter is knocked out.
  if (player.hp <= 0 || bot.hp <= 0) {
    return;
  }
  // Update cooldowns and animation timers.
  for (const fighter of [player, bot]) {
    fighter.attackCooldown = Math.max(
      0,
      fighter.attackCooldown - deltaTime
    );

    fighter.attackTimer = Math.max(
      0,
      fighter.attackTimer - deltaTime
    );

    fighter.hitFlash = Math.max(
      0,
      fighter.hitFlash - deltaTime
    );

    if (fighter.attackTimer === 0) {
      fighter.attackType = null;
      fighter.hasHit = false;
    }
  }

  // Human player controls.
  player.isBlocking = input.isDown("l");

  const normalPressed =
    input.isDown("j") && !player.previousJ;

  const heavyPressed =
    input.isDown("k") && !player.previousK;

  if (normalPressed) {
    startAttack(player, "normal");
  }

  if (heavyPressed) {
    startAttack(player, "heavy");
  }

  player.previousJ = input.isDown("j");
  player.previousK = input.isDown("k");

  // AI opponent behaviour.
  const distance = Math.abs(
    (player.x + player.width / 2) -
    (bot.x + bot.width / 2)
  );

  bot.blockReactionCooldown = Math.max(
    0,
    bot.blockReactionCooldown - deltaTime
  );

  bot.blockTimer = Math.max(
    0,
    bot.blockTimer - deltaTime
  );

  // Occasionally block an incoming attack.
  if (
    player.attackTimer > 0 &&
    distance < 130 &&
    bot.blockReactionCooldown <= 0
  ) {
    if (Math.random() < 0.4) {
      bot.blockTimer = 0.35;
      bot.blockReactionCooldown = 1.2;
    }
  }

  bot.isBlocking = bot.blockTimer > 0;

  // Attack when close enough.
  if (
    distance < 95 &&
    bot.attackCooldown <= 0 &&
    !bot.isBlocking
  ) {
    const type = Math.random() < 0.25 ? "heavy" : "normal";
    startAttack(bot, type);
  }

  // Resolve attacks.
  applyAttack(player, bot);
  applyAttack(bot, player);
}
