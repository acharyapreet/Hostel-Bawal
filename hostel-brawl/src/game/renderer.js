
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
    x, y, width, height, color, facing, name, id,
  } = fighter;

  // Character-specific proportions
  const styles = {
    golu: {
      visualHeight: 64,
      bodyWidth: 54,
      bodyHeight: 32,
      bodyTop: -43,
      headWidth: 29,
      headHeight: 23,
      headTop: -65,
      headColor: "#e8b58b",
      legWidth: 17,
      legHeight: 18,
      armLength: 13,
      accessory: "moustache",
    },

    lamboo: {
      visualHeight: 82,
      bodyWidth: 29,
      bodyHeight: 39,
      bodyTop: -58,
      headWidth: 23,
      headHeight: 22,
      headTop: -80,
      headColor: "#e8b58b",
      legWidth: 9,
      legHeight: 23,
      armLength: 17,
      accessory: "none",
    },

    chhotu: {
      visualHeight: 49,
      bodyWidth: 32,
      bodyHeight: 22,
      bodyTop: -34,
      headWidth: 25,
      headHeight: 19,
      headTop: -52,
      headColor: "#e8b58b",
      legWidth: 11,
      legHeight: 13,
      armLength: 11,
      accessory: "glasses",
    },

    pappu: {
      visualHeight: 64,
      bodyWidth: 34,
      bodyHeight: 29,
      bodyTop: -46,
      headWidth: 25,
      headHeight: 22,
      headTop: -67,
      headColor: "#e8b58b",
      legWidth: 11,
      legHeight: 18,
      armLength: 13,
      accessory: "spikes",
    },

    bunty: {
      visualHeight: 64,
      bodyWidth: 34,
      bodyHeight: 29,
      bodyTop: -46,
      headWidth: 25,
      headHeight: 22,
      headTop: -67,
      headColor: "#e8b58b",
      legWidth: 11,
      legHeight: 18,
      armLength: 13,
      accessory: "glasses",
    },
  };

  const style = styles[id] || styles.bunty;

  const moving = Math.abs(fighter.vx) > 5;
  const attacking = fighter.attackTimer > 0;
  const blocking = fighter.isBlocking;
  const jumping = !fighter.onGround;

  const walkFrame = moving
    ? Math.floor(Date.now() / 110) % 2
    : 0;

  const bob = moving && !jumping
    ? (walkFrame === 0 ? 1 : -1)
    : Math.sin(Date.now() / 350) * 1.2;

  // Shadow remains aligned with the actual fighter position
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(x - 5, y + height - 2, width + 10, 7);

  ctx.save();

  // Character is drawn relative to its feet
  ctx.translate(x + width / 2, y + height + bob);
  ctx.scale(facing || 1, 1);

  const halfBody = style.bodyWidth / 2;
  const bodyX = -halfBody;
  const bodyY = style.bodyTop;
  const headX = -style.headWidth / 2;
  const headY = style.headTop;

  const legOffset = moving && walkFrame === 1 ? 4 : 0;

  // Legs
  ctx.fillStyle = "#252a34";

  ctx.fillRect(
    -style.legWidth - 2,
    -style.legHeight + legOffset,
    style.legWidth,
    style.legHeight
  );

  ctx.fillRect(
    2,
    -style.legHeight - legOffset,
    style.legWidth,
    style.legHeight
  );

  // Shoes
  ctx.fillStyle = "#111820";
  ctx.fillRect(-style.legWidth - 5, -4 + legOffset, style.legWidth + 5, 5);
  ctx.fillRect(0, -4 - legOffset, style.legWidth + 5, 5);

  // Body
  ctx.fillStyle = fighter.hitFlash > 0 ? "#ffffff" : color;

  if (id === "golu") {
    // Broad shoulders + round belly
    ctx.fillRect(bodyX - 3, bodyY, style.bodyWidth + 6, 12);

    ctx.beginPath();
    ctx.ellipse(
      0,
      bodyY + 21,
      style.bodyWidth / 2,
      17,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else {
    ctx.fillRect(
      bodyX,
      bodyY,
      style.bodyWidth,
      style.bodyHeight
    );
  }

  // Shirt detail
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.fillRect(bodyX + 5, bodyY + 5, 5, style.bodyHeight - 10);

  // Belt
  ctx.fillStyle = "#292929";
  ctx.fillRect(bodyX, bodyY + style.bodyHeight - 4, style.bodyWidth, 4);

  // Arms
  ctx.fillStyle = "#e8b58b";

  if (blocking) {
    ctx.fillRect(halfBody - 8, bodyY - 4, 9, 22);
    ctx.fillRect(-halfBody + 1, bodyY - 4, 9, 22);
  } else if (attacking) {
    // Lamboo gets a visibly longer punch
    const punchLength = id === "lamboo"
      ? fighter.attackType === "heavy" ? 43 : 34
      : fighter.attackType === "heavy" ? 29 : 20;

    ctx.fillRect(
      halfBody - 5,
      bodyY + 4,
      punchLength,
      9
    );

    // Fist
    ctx.fillStyle = "#f1c49b";
    ctx.fillRect(
      halfBody - 5 + punchLength - 2,
      bodyY + 3,
      9,
      11
    );
  } else {
    ctx.fillRect(-halfBody - 5, bodyY + 5, 8, 18);
    ctx.fillRect(halfBody - 3, bodyY + 5, 8, 18);
  }

  // Head
  ctx.fillStyle = style.headColor;
  ctx.fillRect(headX, headY, style.headWidth, style.headHeight);

  // Hair
  ctx.fillStyle = id === "golu" || id === "bunty"
    ? "#30221b"
    : "#171717";

  ctx.fillRect(headX - 1, headY, style.headWidth + 2, 6);

  // Character accessories
  if (style.accessory === "moustache") {
    ctx.fillStyle = "#30221b";
    ctx.fillRect(-8, headY + 14, 8, 4);
    ctx.fillRect(0, headY + 14, 8, 4);
  }

  if (style.accessory === "glasses") {
    ctx.strokeStyle = "#171717";
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, headY + 8, 8, 7);
    ctx.strokeRect(2, headY + 8, 8, 7);

    ctx.beginPath();
    ctx.moveTo(-2, headY + 11);
    ctx.lineTo(2, headY + 11);
    ctx.stroke();
  }

  if (style.accessory === "spikes") {
    ctx.fillStyle = "#171717";
    ctx.fillRect(-10, headY - 4, 5, 7);
    ctx.fillRect(-2, headY - 7, 5, 10);
    ctx.fillRect(7, headY - 4, 5, 7);
  }

  // Eye
  ctx.fillStyle = "#171717";
  ctx.fillRect(7, headY + 9, 3, 4);

  ctx.restore();

  // Name
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px monospace";
  ctx.textAlign = "center";
  ctx.fillText(name, x + width / 2, y - 12);
  ctx.textAlign = "left";

  // Blocking effect
  if (blocking) {
    ctx.strokeStyle = "#66d9ef";
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 5, y - 5, width + 10, height + 8);
  }

  // Attack indicator
  if (attacking) {
    ctx.fillStyle = fighter.attackType === "heavy"
      ? "#ffcc33"
      : "#ffffff";

    const attackX = facing === 1 ? x + width : x - 18;
    ctx.fillRect(attackX, y + 25, 18, 12);
  }

  // Bunty shield
  if (fighter.shieldTimer > 0) {
    ctx.strokeStyle = "#66d9ef";
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 9, y - 9, width + 18, height + 18);
  }

  // Pappu rapid mode
  if (fighter.rapidTimer > 0) {
    ctx.fillStyle = "#ffcc33";
    ctx.fillRect(x + 10, y - 8, 22, 5);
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


