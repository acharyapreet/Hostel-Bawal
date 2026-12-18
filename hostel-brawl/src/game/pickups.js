
import { GAME_CONFIG } from "./config.js";

const PICKUP_TYPES = [
  { id: "energy", label: "ENERGY DRINK", color: "#36d1dc", symbol: "E" },
  { id: "paratha", label: "MESS PARATHA", color: "#f4b942", symbol: "P" },
  { id: "chappal", label: "CHAPPAL DASH", color: "#e76f51", symbol: "C" },
  { id: "maggi", label: "MAGGI POWER", color: "#ffcc33", symbol: "M" },
];

export function createPickupManager() {
  return {
    active: null,
    spawnTimer: 4,
    message: "",
    messageTimer: 0,
  };
}

function spawnPickup() {
  const { ARENA } = GAME_CONFIG;
  const type = PICKUP_TYPES[
    Math.floor(Math.random() * PICKUP_TYPES.length)
  ];

  const minX = ARENA.LEFT + 55;
  const maxX = ARENA.RIGHT - 55;

  return {
    ...type,
    x: minX + Math.random() * (maxX - minX),
    y: ARENA.GROUND_Y - 30,
  };
}

function givePickup(fighter, pickup, manager) {
  switch (pickup.id) {
    case "energy":
      fighter.speedBoostTimer = 5;
      manager.message = `${fighter.name}: ENERGY BOOST!`;
      break;

    case "paratha":
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + 25);
      manager.message = `${fighter.name}: +25 HP!`;
      break;

    case "chappal":
      fighter.x += fighter.facing * 95;
      fighter.x = Math.max(
        GAME_CONFIG.ARENA.LEFT,
        Math.min(
          fighter.x,
          GAME_CONFIG.ARENA.RIGHT - fighter.width
        )
      );
      manager.message = `${fighter.name}: CHAPPAL DASH!`;
      break;

    case "maggi":
      fighter.attackBoostTimer = 6;
      manager.message = `${fighter.name}: MAGGI POWER!`;
      break;

    default:
      break;
  }

  manager.messageTimer = 1.8;
}

function checkCollection(fighter, pickup, manager) {
  if (!pickup) return false;

  const fighterCenter = fighter.x + fighter.width / 2;
  const horizontalDistance = Math.abs(fighterCenter - pickup.x);
  const verticalDistance = Math.abs(
    fighter.y + fighter.height - GAME_CONFIG.ARENA.GROUND_Y
  );

  if (horizontalDistance < 38 && verticalDistance < 45) {
    givePickup(fighter, pickup, manager);
    return true;
  }

  return false;
}

export function updatePickups(manager, player, bot, deltaTime) {
  // Temporary effects expire automatically.
  for (const fighter of [player, bot]) {
    fighter.speedBoostTimer = Math.max(
      0,
      (fighter.speedBoostTimer || 0) - deltaTime
    );

    fighter.attackBoostTimer = Math.max(
      0,
      (fighter.attackBoostTimer || 0) - deltaTime
    );
  }

  manager.messageTimer = Math.max(
    0,
    manager.messageTimer - deltaTime
  );

  if (manager.messageTimer <= 0) {
    manager.message = "";
  }

  // Spawn a new pickup when none is active.
  if (!manager.active) {
    manager.spawnTimer -= deltaTime;

    if (manager.spawnTimer <= 0) {
      manager.active = spawnPickup();
    }

    return;
  }

  // Either fighter can collect it.
  const playerCollected = checkCollection(
    player,
    manager.active,
    manager
  );

  if (playerCollected) {
    manager.active = null;
    manager.spawnTimer = 7 + Math.random() * 4;
    return;
  }

  const botCollected = checkCollection(
    bot,
    manager.active,
    manager
  );

  if (botCollected) {
    manager.active = null;
    manager.spawnTimer = 7 + Math.random() * 4;
  }
}

export function drawPickup(ctx, pickup) {
  if (!pickup) return;

  const x = pickup.x;
  const y = pickup.y;

  // Small floating collectible.
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  ctx.fillRect(x - 13, y + 22, 26, 5);

  ctx.fillStyle = pickup.color;
  ctx.fillRect(x - 13, y - 13, 26, 26);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 13, y - 13, 26, 26);

  ctx.fillStyle = "#17202c";
  ctx.font = "bold 16px monospace";
  ctx.textAlign = "center";
  ctx.fillText(pickup.symbol, x, y + 5);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 10px monospace";
  ctx.fillText(pickup.label, x, y - 20);

  ctx.textAlign = "left";
}
