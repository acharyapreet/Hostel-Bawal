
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

  // Subtle arena lighting strip
  const floorGlow = ctx.createLinearGradient(
    0, ARENA.GROUND_Y, 0, ARENA.GROUND_Y + 70
  );
  floorGlow.addColorStop(0, "rgba(255,255,255,0.10)");
  floorGlow.addColorStop(1, "rgba(20,25,35,0.08)");
  ctx.fillStyle = floorGlow;
  ctx.fillRect(0, ARENA.GROUND_Y, WIDTH, HEIGHT - ARENA.GROUND_Y);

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

const animationTime = Date.now() / 1000;

// Smooth walking cycle
const walkCycle = Math.sin(animationTime * 11);
const oppositeWalkCycle = Math.sin(animationTime * 11 + Math.PI);

// Gentle idle breathing
const idleBreathing = Math.sin(animationTime * 3);

// Body movement
const bob = moving && !jumping
  ? Math.abs(walkCycle) * 2.5
  : jumping
    ? 0
    : idleBreathing * 1.2;

// Leg movement
const leftLegSwing = moving && !jumping
  ? walkCycle * 4
  : 0;

const rightLegSwing = moving && !jumping
  ? oppositeWalkCycle * 4
  : 0;

  // Shadow remains aligned with the actual fighter position
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(x - 5, y + height - 2, width + 10, 7);

  // Draw special effects behind the fighter
  drawSpecialEffect(ctx, fighter);

  ctx.save();

// Hit reaction intensity
const hitProgress = fighter.hitReactionTimer > 0
  ? fighter.hitReactionTimer / 0.2
  : 0;

// Small visual knockback
const reactionOffset =
  fighter.hitDirection * 5 * hitProgress;

// Move character slightly away from the attack
ctx.translate(
  x + width / 2 + reactionOffset,
  y + height + bob
);

ctx.scale(facing || 1, 1);
ctx.scale(1.45, 1.45);
if (fighter.isCrouching) ctx.translate(0, 12);

// Slight body shake during impact
if (hitProgress > 0) {
  ctx.rotate(-fighter.hitDirection * 0.08 * hitProgress);
}

  const halfBody = style.bodyWidth / 2;
  const bodyX = -halfBody;
  const bodyY = style.bodyTop;
  const headX = -style.headWidth / 2;
  const headY = style.headTop;

  // Animated legs
ctx.fillStyle = "#252a34";

const leftLegX = -style.legWidth - 2;
const rightLegX = 2;

ctx.fillRect(
  leftLegX + leftLegSwing * 0.5,
  -style.legHeight + Math.max(0, leftLegSwing),
  style.legWidth,
  style.legHeight
);

ctx.fillRect(
  rightLegX + rightLegSwing * 0.5,
  -style.legHeight + Math.max(0, rightLegSwing),
  style.legWidth,
  style.legHeight
);

// Shoes
ctx.fillStyle = "#111820";

ctx.fillRect(
  leftLegX - 3 + leftLegSwing * 0.5,
  -4 + Math.max(0, leftLegSwing),
  style.legWidth + 5,
  5
);

ctx.fillRect(
  rightLegX + rightLegSwing * 0.5,
  -4 + Math.max(0, rightLegSwing),
  style.legWidth + 5,
  5
);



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
  } else if (attacking && fighter.attackType === "kick") {
    const kickLength = fighter.attackPhase === "active" ? 39 : 27;
    ctx.fillRect(halfBody - 2, -style.legHeight + 3, kickLength, 10);
    ctx.fillStyle = "#111820";
    ctx.fillRect(halfBody - 2 + kickLength - 3, -style.legHeight + 1, 13, 12);
  } else if (attacking) {
    // Lamboo gets a visibly longer punch
    const punchLength = id === "lamboo"
      ? fighter.attackMoveName?.includes("HEAVY") ? 43 : 34
      : fighter.attackMoveName?.includes("HEAVY") ? 29 : 20;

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
    const armSwing = moving && !jumping
    ? walkCycle * 5
    : jumping
      ? -5
      : idleBreathing * 1.5;

  ctx.fillRect(
    -halfBody - 5,
    bodyY + 5 + armSwing,
    8,
    18
  );

  ctx.fillRect(
    halfBody - 3,
    bodyY + 5 - armSwing,
    8,
    18
  );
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
  // Impact sparks
if (fighter.impactTimer > 0) {
  const progress = fighter.impactTimer / 0.18;

  const centerX = x + width / 2;
  const centerY = y + height / 2;

  ctx.save();

  ctx.globalAlpha = progress;
  ctx.fillStyle = "#ffdd55";

  const sparkPositions = [
    [-12, -8],
    [10, -12],
    [15, 4],
    [-8, 12],
    [0, -18],
  ];

  sparkPositions.forEach(([offsetX, offsetY], index) => {
    const spread = (1 - progress) * 12;

    ctx.fillRect(
      centerX + offsetX + spread * (index % 2 === 0 ? -1 : 1),
      centerY + offsetY,
      5,
      5
    );
  });

  ctx.restore();
}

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

  // Attack indicator: visible slash arc for normal and heavy attacks
  if (attacking) {
    const heavy = fighter.attackMoveName?.includes("HEAVY") || false;
    const attackX = x + width / 2 + facing * (width * 0.42);
    const attackY = y + height * 0.43;

    ctx.save();
    ctx.globalAlpha = Math.min(1, fighter.attackTimer / (heavy ? 0.32 : 0.18) + 0.2);
    ctx.strokeStyle = heavy ? "#ffcc33" : "#f4fbff";
    ctx.lineWidth = heavy ? 6 : 3;
    ctx.beginPath();
    ctx.arc(
      attackX,
      attackY,
      heavy ? 29 : 21,
      facing === 1 ? -1.05 : Math.PI - 1.05,
      facing === 1 ? 1.05 : Math.PI + 1.05
    );
    ctx.stroke();

    ctx.fillStyle = heavy ? "#ffcc33" : "#ffffff";
    ctx.fillRect(
      facing === 1 ? x + width : x - 13,
      attackY - 4,
      13,
      8
    );
    ctx.restore();
  }

  // Bunty shield: pulsing protective aura
  if (fighter.shieldTimer > 0) {
    const pulse = 2 + Math.sin(Date.now() / 90) * 2;
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = "#66d9ef";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(
      x + width / 2,
      y + height / 2,
      width / 2 + 11 + pulse,
      height / 2 + 10 + pulse,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#66d9ef";
    ctx.fill();
    ctx.restore();
  }

  // Pappu rapid mode: energized aura and orbiting sparks
  if (fighter.rapidTimer > 0) {
    const pulse = Math.sin(Date.now() / 75) * 4;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = "#ffcc33";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      x + width / 2,
      y + height / 2,
      width / 2 + 9 + pulse,
      height / 2 + 8 + pulse,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    ctx.fillStyle = "#ffec8a";
    const sparkY = y + 8 + Math.sin(Date.now() / 55) * 5;
    ctx.fillRect(x - 5, sparkY, 5, 5);
    ctx.fillRect(x + width + 2, y + 24 - Math.sin(Date.now() / 65) * 5, 5, 5);
    ctx.restore();
  }
}





function drawSpecialEffect(ctx, fighter) {
  const { x, y, width, height, facing = 1 } = fighter;
  const timer = fighter.specialEffectTimer ?? 0;
  const type = fighter.specialEffectType;

  if (timer <= 0 || !type) return;

  const duration =
    type === "golu" ? 0.45 :
    type === "lamboo" ? 0.38 :
    type === "chhotu" ? 0.28 : 0.4;

  const progress = Math.max(0, Math.min(1, timer / duration));
  const centerX = x + width / 2;
  const centerY = y + height / 2;

  ctx.save();

  if (type === "golu") {
    // Expanding ground shockwave
    const radius = 18 + (1 - progress) * 78;
    ctx.globalAlpha = progress;
    ctx.strokeStyle = "#ffb52e";
    ctx.lineWidth = 5 * progress + 1;
    ctx.beginPath();
    ctx.ellipse(centerX, y + height - 5, radius, radius * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#fff0a6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX, y + height - 5, radius * 0.68, radius * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (type === "lamboo") {
    // Long forward slap arc
    ctx.translate(centerX + facing * 24, centerY - 8);
    ctx.scale(facing, 1);
    ctx.globalAlpha = progress;
    ctx.strokeStyle = "#fff0a6";
    ctx.lineWidth = 7 * progress + 1;
    ctx.beginPath();
    ctx.arc(0, 0, 48 + (1 - progress) * 12, -1.05, 1.05);
    ctx.stroke();

    ctx.strokeStyle = "#ffb52e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 61 + (1 - progress) * 10, -0.8, 0.8);
    ctx.stroke();
  }

  if (type === "chhotu") {
    // Three fading after-images behind the dash direction
    for (let i = 3; i >= 1; i--) {
      const alpha = progress * (0.12 + (4 - i) * 0.09);
      const trailX = centerX - facing * i * 17;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#62e7ff";
      ctx.fillRect(trailX - width * 0.35, y + 13, width * 0.7, height * 0.72);
      ctx.fillStyle = "#c4f8ff";
      ctx.fillRect(trailX - width * 0.2, y + 5, width * 0.4, 9);
    }
  }

  ctx.restore();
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
  ctx.fillStyle = "rgba(8, 13, 22, 0.82)";
  ctx.fillRect(x - 5, y - 5, barWidth + 10, barHeight + 10);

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

  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(x, y, barWidth * percentage, 4);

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

  // Clear in screen space so camera shake/zoom never leaves old-frame trails.
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();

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
  for (const fighter of [player, bot]) {
    if ((fighter.comboCount || 0) >= 2 && fighter.comboTimer > 0) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "bold 17px monospace";
      ctx.fillStyle = "#ffe17d";
      ctx.shadowColor = "rgba(0,0,0,0.8)";
      ctx.shadowBlur = 5;
      ctx.fillText(`${fighter.comboCount} HIT COMBO`, fighter.x + fighter.width / 2, fighter.y - 26);
      ctx.restore();
    }
  }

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


