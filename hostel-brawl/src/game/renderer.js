
import { GAME_CONFIG } from "./config";
import { drawPickup } from "./pickups";

function drawBackground(ctx) {
  const { WIDTH, HEIGHT, ARENA } = GAME_CONFIG;

  // Wall
  ctx.fillStyle = "#263447";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Wall tiles
  ctx.strokeStyle = "#34465d";
  ctx.lineWidth = 2;

  for (let x = 0; x < WIDTH; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA.GROUND_Y);
    ctx.stroke();
  }

  for (let y = 0; y < ARENA.GROUND_Y; y += 65) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  // Hostel room doors
  for (let i = 0; i < 4; i++) {
    const x = 90 + i * 220;

    ctx.fillStyle = "#704d3b";
    ctx.fillRect(x, 125, 125, 245);

    ctx.fillStyle = "#93684c";
    ctx.fillRect(x + 8, 133, 109, 229);

    ctx.fillStyle = "#f4d35e";
    ctx.fillRect(x + 98, 245, 8, 8);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px monospace";
    ctx.fillText(`ROOM ${101 + i}`, x + 27, 160);
  }

  // Notice board
  ctx.fillStyle = "#b88952";
  ctx.fillRect(385, 35, 190, 65);

  ctx.fillStyle = "#18212d";
  ctx.font = "bold 13px monospace";
  ctx.fillText("HOSTEL NOTICE", 405, 58);

  ctx.font = "11px monospace";
  ctx.fillText("NOISE = FINE!", 415, 80);

  // Water cooler
  ctx.fillStyle = "#75b9d8";
  ctx.fillRect(820, 285, 55, 95);

  ctx.fillStyle = "#d9f0f7";
  ctx.fillRect(828, 295, 39, 20);

  // Floor
  ctx.fillStyle = "#777c86";
  ctx.fillRect(
    0,
    ARENA.GROUND_Y,
    WIDTH,
    HEIGHT - ARENA.GROUND_Y
  );

  ctx.strokeStyle = "#555b65";
  ctx.lineWidth = 2;

  for (let x = 0; x < WIDTH; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.GROUND_Y);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  for (
    let y = ARENA.GROUND_Y;
    y < HEIGHT;
    y += 35
  ) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }
}

function drawFighter(ctx, fighter) {
  const {
    x,
    y,
    width,
    height,
    color,
    facing,
    name
  } = fighter;

  // Shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  ctx.fillRect(x + 2, y + height - 2, width + 5, 7);

  // Legs
  ctx.fillStyle = "#252a34";
  ctx.fillRect(x + 5, y + 46, 12, 18);
  ctx.fillRect(x + 25, y + 46, 12, 18);

  // Shoes
  ctx.fillStyle = "#111820";
  ctx.fillRect(x + 2, y + 59, 17, 5);
  ctx.fillRect(x + 23, y + 59, 17, 5);

  // Body
  ctx.fillStyle =
    fighter.hitFlash > 0 ? "#ffffff" : color;

  ctx.fillRect(x + 3, y + 20, width - 6, 29);

  // Arms
  ctx.fillStyle = "#e8b58b";
  ctx.fillRect(x - 3, y + 24, 8, 22);
  ctx.fillRect(x + width - 5, y + 24, 8, 22);

  // Head
  ctx.fillStyle = "#e8b58b";
  ctx.fillRect(x + 8, y, 26, 24);

  // Hair
  ctx.fillStyle = "#25212a";
  ctx.fillRect(x + 7, y - 3, 28, 8);

  // Eye
  ctx.fillStyle = "#171717";

  const eyeX = facing === 1 ? x + 27 : x + 12;

  ctx.fillRect(eyeX, y + 10, 4, 4);

  // Fighter name
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px monospace";
  ctx.textAlign = "center";

  ctx.fillText(name, x + width / 2, y - 12);

  ctx.textAlign = "left";

  // Blocking indicator
  if (fighter.isBlocking) {
    ctx.strokeStyle = "#66d9ef";
    ctx.lineWidth = 3;
    ctx.strokeRect(
      x - 5,
      y - 5,
      width + 10,
      height + 8
    );
  }

  // Attack indicator
  if (fighter.attackTimer > 0) {
    ctx.fillStyle =
      fighter.attackType === "heavy"
        ? "#ffcc33"
        : "#ffffff";

    const attackX =
      facing === 1 ? x + width : x - 18;

    ctx.fillRect(attackX, y + 25, 18, 12);
  }
  // Special ability visual effects

// Professor Bunty shield
if (fighter.shieldTimer > 0) {
  ctx.strokeStyle = "#66d9ef";
  ctx.lineWidth = 4;
  ctx.strokeRect(
    fighter.x - 9,
    fighter.y - 9,
    fighter.width + 18,
    fighter.height + 18
  );
}

// Patakha Pappu rapid mode
if (fighter.rapidTimer > 0) {
  ctx.fillStyle = "#ffcc33";
  ctx.fillRect(
    fighter.x + 10,
    fighter.y - 8,
    22,
    5
  );
}
}


function drawWarden(ctx, x, groundY) {
  const y = groundY - 76;

  // Shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  ctx.fillRect(x - 3, groundY - 3, 50, 7);

  // Legs
  ctx.fillStyle = "#252a34";
  ctx.fillRect(x + 7, y + 53, 12, 20);
  ctx.fillRect(x + 29, y + 53, 12, 20);

  // Shoes
  ctx.fillStyle = "#111820";
  ctx.fillRect(x + 4, y + 69, 17, 5);
  ctx.fillRect(x + 27, y + 69, 17, 5);

  // Uniform
  ctx.fillStyle = "#34495e";
  ctx.fillRect(x + 3, y + 24, 44, 32);

  // Head
  ctx.fillStyle = "#e8b58b";
  ctx.fillRect(x + 11, y, 27, 25);

  // Cap
  ctx.fillStyle = "#202b3b";
  ctx.fillRect(x + 7, y - 5, 35, 9);

  // Eyes
  ctx.fillStyle = "#171717";
  ctx.fillRect(x + 18, y + 10, 4, 4);
  ctx.fillRect(x + 29, y + 10, 4, 4);

  // Whistle
  ctx.fillStyle = "#f4d35e";
  ctx.fillRect(x + 20, y + 29, 9, 5);

  // Name
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "center";
  ctx.fillText("WARDEN", x + 25, y - 12);
  ctx.textAlign = "left";
}

function drawHealthBar(ctx, fighter, x, y, label) {
  const barWidth = 300;
  const barHeight = 20;

  const percentage = Math.max(
    0,
    fighter.hp / fighter.maxHp
  );

  // Label
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px monospace";
  ctx.fillText(label, x, y - 8);

  // Background
  ctx.fillStyle = "#3d2930";
  ctx.fillRect(x, y, barWidth, barHeight);

  // Health
  ctx.fillStyle =
    percentage > 0.5
      ? "#45c46a"
      : percentage > 0.25
      ? "#f4b942"
      : "#e63946";

  ctx.fillRect(
    x,
    y,
    barWidth * percentage,
    barHeight
  );

  // Border
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, barWidth, barHeight);

  // HP text
  ctx.fillStyle = "#ffffff";
  ctx.font = "12px monospace";

  ctx.fillText(
    `${Math.ceil(fighter.hp)} / ${fighter.maxHp}`,
    x + 105,
    y + 15
  );
}



export function renderGame( ctx, player, bot, status = {}, pickupManager = null) {
  const { WIDTH, HEIGHT, ARENA } = GAME_CONFIG;

  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.imageSmoothingEnabled = false;

  drawBackground(ctx);
  // Active pickup
if (pickupManager) {
  drawPickup(ctx, pickupManager.active);

  if (pickupManager.messageTimer > 0) {
    ctx.fillStyle = "#ffcc33";
    ctx.font = "bold 17px monospace";
    ctx.textAlign = "center";

    ctx.fillText(
      pickupManager.message,
      GAME_CONFIG.WIDTH / 2,
      215
    );

    ctx.textAlign = "left";
  }
}

  drawHealthBar(ctx, player, 25, 55, "PLAYER");
  drawHealthBar(ctx, bot, 635, 55, "AI BOT");

  const fighters = [player, bot].sort(
    (a, b) => a.y - b.y
  );

  fighters.forEach((fighter) => {
    drawFighter(ctx, fighter);
  });

  // Warden
  if (status.wardenActive) {
    drawWarden(ctx, status.wardenX, ARENA.GROUND_Y);

    ctx.fillStyle = "#ffcc33";
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      "ATTENTION! WARDEN IS COMING!",
      WIDTH / 2,
      220
    );
  }

  // Scoreboard
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px monospace";
  ctx.textAlign = "center";

  ctx.fillText(
    `ROUND ${status.roundNumber || 1}`,
    WIDTH / 2,
    155
  );

  ctx.font = "bold 14px monospace";

  ctx.fillText(
    `PLAYER ${status.playerWins || 0} - ${status.botWins || 0} AI BOT`,
    WIDTH / 2,
    180
  );

  // Round timer
  const seconds = Math.max(
    0,
    Math.ceil(status.timeRemaining ?? 90)
  );

  ctx.font = "bold 20px monospace";
  ctx.fillStyle = seconds <= 10 ? "#ff5555" : "#ffffff";

  ctx.fillText(
    `TIME: ${seconds}`,
    WIDTH / 2,
    35
  );

  // Round / Match result
  if (status.roundOver) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px monospace";

    ctx.fillText(
      status.matchOver
        ? `${status.roundWinner} WINS THE MATCH!`
        : status.roundWinner === "DRAW"
        ? "ROUND DRAW!"
        : `${status.roundWinner} WINS THE ROUND!`,
      WIDTH / 2,
      HEIGHT / 2 - 10
    );

    ctx.font = "16px monospace";

    ctx.fillText(
      status.matchOver
        ? "BEST OF 3 COMPLETE"
        : "NEXT ROUND STARTING...",
      WIDTH / 2,
      HEIGHT / 2 + 30
    );
  }

  ctx.textAlign = "left";
}


