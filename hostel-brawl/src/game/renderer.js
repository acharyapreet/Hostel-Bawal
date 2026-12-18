
import { GAME_CONFIG } from "./config";
import { drawPickup } from "./pickups";
import { drawHeldWeapon } from "./weapons";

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
const attackProgress = fighter.attackDuration > 0 ? Math.max(0, Math.min(1, fighter.attackElapsed / fighter.attackDuration)) : 0;
const crouching = Boolean(fighter.isCrouching);

const animationTime = fighter.animTime || Date.now() / 1000;
const victoryPose = fighter.poseState === "victory";
const defeatPose = fighter.poseState === "defeat";

// Smooth walk/run cycle: faster cadence when the fighter is actually sprinting.
const runFactor = Math.abs(fighter.vx) > fighter.speed * 0.78 ? 1.38 : 1;
const walkCycle = Math.sin(animationTime * 10.5 * runFactor);
const oppositeWalkCycle = Math.sin(animationTime * 11 + Math.PI);

// Gentle idle breathing
const idleBreathing = Math.sin(animationTime * 3);

// Body movement
const bob = moving && !jumping
  ? Math.abs(walkCycle) * 2.5
  : jumping
    ? 0
    : idleBreathing * 1.2 - (fighter.landingTimer > 0 ? 3 * (fighter.landingTimer / .16) : 0) + (victoryPose ? Math.abs(Math.sin(animationTime * 6)) * 4 : 0);
const crouchOffset = crouching ? 11 : 0;

// Leg movement
const leftLegSwing = moving && !jumping
  ? walkCycle * 4
  : 0;

const rightLegSwing = moving && !jumping
  ? oppositeWalkCycle * 4
  : 0;

  // Weapon wind-up can pass behind the fighter silhouette before the strike.
  drawHeldWeapon(ctx, fighter, true);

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
  y + height + bob - crouchOffset
);

// Draw the procedural fighter at a larger, crisp vector scale. Collision
// width/height are increased in createFighter to stay close to this silhouette.
ctx.scale((facing || 1) * 1.4, 1.4);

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

const kicking = attacking && fighter.attackFamily === "kick";
const kickReach = kicking ? Math.sin(attackProgress * Math.PI) * (fighter.attackType === "kickHeavy" ? 34 : fighter.attackType === "kickMedium" ? 25 : 17) : 0;
const kickHeight = fighter.attackPose === "air" ? -18 : fighter.attackPose === "crouch" ? 8 : 0;
ctx.fillRect(
  leftLegX + leftLegSwing * 0.5 - (kicking ? kickReach * 0.15 : 0),
  -style.legHeight + Math.max(0, leftLegSwing) + crouchOffset * 0.15 + (kicking ? kickHeight : 0),
  style.legWidth,
  style.legHeight
);
ctx.fillRect(
  rightLegX + rightLegSwing * 0.5 + (kicking ? kickReach : 0),
  -style.legHeight + Math.max(0, rightLegSwing) + crouchOffset * 0.15 + (kicking ? kickHeight : 0),
  style.legWidth + (kicking ? kickReach * 0.55 : 0),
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
ctx.strokeStyle = "rgba(12,16,24,.9)"; ctx.lineWidth = 1.5;
ctx.strokeRect(leftLegX + leftLegSwing * .5, -style.legHeight + Math.max(0,leftLegSwing), style.legWidth, style.legHeight);
ctx.strokeRect(rightLegX + rightLegSwing * .5, -style.legHeight + Math.max(0,rightLegSwing), style.legWidth, style.legHeight);

  // Body: subtle directional shading instead of a flat colour block.
  const bodyGradient = ctx.createLinearGradient(-halfBody, 0, halfBody, 0);
  bodyGradient.addColorStop(0, fighter.hitFlash > 0 ? "#ffffff" : color);
  bodyGradient.addColorStop(0.52, fighter.hitFlash > 0 ? "#ffffff" : color);
  bodyGradient.addColorStop(1, fighter.hitFlash > 0 ? "#d9d9d9" : "#253142");
  ctx.fillStyle = bodyGradient;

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
  // Clean silhouette outline and soft side shading improve readability.
  ctx.strokeStyle = "rgba(18,22,30,0.85)";
  ctx.lineWidth = 2;
  if (id === "golu") {
    ctx.beginPath(); ctx.ellipse(0, bodyY + 21, style.bodyWidth / 2, 17, 0, 0, Math.PI * 2); ctx.stroke();
  } else ctx.strokeRect(bodyX, bodyY, style.bodyWidth, style.bodyHeight);
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.fillRect(bodyX + style.bodyWidth - 5, bodyY + 4, 5, style.bodyHeight - 8);

  // Belt
  ctx.fillStyle = "#292929";
  ctx.fillRect(bodyX, bodyY + style.bodyHeight - 4, style.bodyWidth, 4);
  // Signature costume accents keep each hostel fighter readable at a glance.
  if (id === "golu") {
    ctx.strokeStyle = "#f6d18a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-15, bodyY + 4); ctx.lineTo(13, bodyY + 26); ctx.stroke();
    ctx.fillStyle = "#f4c56b"; ctx.fillRect(-8, bodyY + 14, 16, 5);
  } else if (id === "lamboo") {
    ctx.fillStyle = "rgba(225,245,255,.55)"; ctx.fillRect(-3, bodyY + 4, 6, style.bodyHeight - 10);
    ctx.fillStyle = "#233b58"; ctx.fillRect(-halfBody, bodyY + style.bodyHeight - 9, style.bodyWidth, 5);
  } else if (id === "chhotu") {
    ctx.fillStyle = "#f7d36b"; ctx.fillRect(-halfBody + 3, bodyY + 4, 7, 4);
    ctx.fillStyle = "#263448"; ctx.fillRect(halfBody - 9, bodyY + 5, 7, 12);
  } else if (id === "pappu") {
    ctx.fillStyle = "#f7d34a"; ctx.fillRect(-halfBody, bodyY + 8, style.bodyWidth, 5);
    ctx.fillStyle = "#1c694d"; ctx.fillRect(-5, bodyY + 15, 10, 8);
  } else if (id === "bunty") {
    ctx.strokeStyle = "#e9e2ff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, bodyY + 4); ctx.lineTo(0, bodyY + 14); ctx.lineTo(8, bodyY + 4); ctx.stroke();
    ctx.fillStyle = "#e9e2ff"; ctx.fillRect(-3, bodyY + 16, 6, 7);
  }

  // Arms: individual punch frames with visible elbow extension and fist.
  ctx.fillStyle = "#e8b58b";
  const armY = bodyY + 5;
  if (victoryPose) {
    ctx.save(); ctx.translate(0, -4 - Math.abs(Math.sin(animationTime * 6)) * 4);
    ctx.rotate(-.35); ctx.fillRect(-halfBody - 4, bodyY - 13, 10, 24);
    ctx.rotate(.7); ctx.fillRect(halfBody - 4, bodyY - 13, 10, 24); ctx.restore();
  } else if (defeatPose) {
    ctx.fillStyle = "#b9846d";
    ctx.fillRect(-halfBody - 5, bodyY + 15, 9, 19);
    ctx.fillRect(halfBody - 3, bodyY + 15, 9, 19);
  } else if (blocking) {
    ctx.fillRect(halfBody - 8, bodyY - 8, 10, 23);
    ctx.fillRect(-halfBody + 1, bodyY - 8, 10, 23);
  } else if (attacking && fighter.attackFamily === "punch") {
    const reach = (fighter.attackType === "punchHeavy" ? 37 : fighter.attackType === "punchMedium" ? 29 : 21) * Math.sin(Math.min(1, attackProgress * 1.35) * Math.PI / 2);
    const retract = attackProgress > .72 ? (attackProgress - .72) * 22 : 0;
    const poseY = armY + (fighter.attackPose === "crouch" ? 9 : fighter.attackPose === "air" ? -9 : 0);
    ctx.fillRect(halfBody - 5, poseY, 10, 10);
    ctx.fillRect(halfBody + 1, poseY + 2, Math.max(8, reach - retract), 9);
    ctx.fillStyle = "#f1c49b";
    ctx.beginPath(); ctx.arc(halfBody + reach - retract + 5, poseY + 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e8b58b";
    ctx.fillRect(-halfBody - 5, armY + 5, 9, 17);
  } else if (attacking && fighter.attackFamily === "kick") {
    ctx.fillRect(-halfBody - 5, armY + 3, 9, 18);
    ctx.fillRect(halfBody - 3, armY + 3, 9, 18);
    // Guarding arms remain up while the kicking leg extends.
    ctx.fillRect(halfBody - 8, bodyY - 3, 9, 18);
  } else {
    const armSwing = moving && !jumping ? walkCycle * 5 : jumping ? -5 : idleBreathing * 1.5;
    ctx.fillRect(-halfBody - 5, armY + armSwing, 8, 18);
    ctx.fillRect(halfBody - 3, armY - armSwing, 8, 18);
  }


  // Head
  const skin = ctx.createLinearGradient(headX, headY, headX + style.headWidth, headY);
  skin.addColorStop(0, "#bd805f"); skin.addColorStop(.45, style.headColor); skin.addColorStop(1, "#f2c8a5");
  ctx.fillStyle = skin;
  ctx.fillRect(headX, headY, style.headWidth, style.headHeight);
  ctx.strokeStyle = "#302a2b"; ctx.lineWidth = 1.7;
  ctx.strokeRect(headX, headY, style.headWidth, style.headHeight);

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

  // Eyes, brow and mouth face the opponent (local +X is the forward direction).
  ctx.fillStyle = "#241c1a";
  ctx.fillRect(5, headY + 7, 5, 2);
  ctx.fillRect(6, headY + 10, 3, 4);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(7, headY + 10, 1.5, 1.5);
  ctx.strokeStyle = "#754b3c"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(4, headY + 17); ctx.lineTo(10, headY + 17); ctx.stroke();

  ctx.restore();
  // Strike phase renders the weapon over the torso, anchored to the same hand pose as hit detection.
  drawHeldWeapon(ctx, fighter, false);
  // Impact sparks
if (fighter.impactTimer > 0) {
  const progress = fighter.impactTimer / 0.18;

  const centerX = x + width / 2;
  const centerY = y + height / 2;

  ctx.save();

  ctx.globalAlpha = progress;
  ctx.fillStyle = fighter.lastHitKind === "weapon"
    ? (fighter.lastWeaponId === "bat" ? "#f3c17a" : fighter.lastWeaponId === "hockey" ? "#d9efff" : fighter.lastWeaponId === "kada" ? "#e8f2ff" : "#ffd166")
    : "#ffdd55";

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

  if (fighter.damageNumberTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, fighter.damageNumberTimer / .2);
    ctx.fillStyle = fighter.lastHitKind === "weapon" ? "#ffd166" : "#ffffff";
    ctx.font = "bold 16px monospace"; ctx.textAlign = "center";
    ctx.fillText(`-${fighter.damageNumber}`, x + width / 2, y - 26 - (0.75 - fighter.damageNumberTimer) * 24);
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
    const heavy = Boolean(fighter.attackType && fighter.attackType.endsWith("Heavy"));
    const attackX = x + width / 2 + facing * (width * 0.42);
    const attackY = y + height * 0.43;

    ctx.save();
    ctx.globalAlpha = Math.min(1, fighter.attackTimer / Math.max(0.01, fighter.attackDuration || 0.3) + 0.2);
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

  if (fighter.displayHp === undefined) fighter.displayHp = fighter.hp;
  if (fighter.trailHp === undefined) fighter.trailHp = fighter.hp;
  fighter.displayHp += (fighter.hp - fighter.displayHp) * 0.22;
  fighter.trailHp += (fighter.hp - fighter.trailHp) * 0.07;

  const percentage = Math.max(0, fighter.hp / fighter.maxHp);
  const displayPct = Math.max(0, Math.min(1, fighter.displayHp / fighter.maxHp));
  const trailPct = Math.max(displayPct, Math.min(1, fighter.trailHp / fighter.maxHp));
  const lowHealth = percentage > 0 && percentage <= 0.25;
  const pulse = lowHealth ? 0.5 + 0.5 * Math.sin((fighter.animTime || 0) * 12) : 0;

  // Label & Score
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px monospace";
  ctx.fillText(label, x, y - 8);
  if (fighter.score > 0) {
    ctx.fillStyle = "#ffe29a";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "right";
    ctx.fillText(`SCORE ${fighter.score}`, x + barWidth, y - 8);
    ctx.textAlign = "left";
  }

  // Background
  ctx.fillStyle = "rgba(8, 13, 22, 0.85)";
  ctx.fillRect(x - 5, y - 5, barWidth + 10, barHeight + 10);

  ctx.fillStyle = "#3d2930";
  ctx.fillRect(x, y, barWidth, barHeight);

  // Trailing damage bar
  if (trailPct > displayPct) {
    ctx.fillStyle = "#ffdf80";
    ctx.fillRect(x, y, barWidth * trailPct, barHeight);
  }

  // Health
  ctx.fillStyle =
    percentage > 0.5
      ? "#45c46a"
      : percentage > 0.25
      ? "#f4b942"
      : "#e63946";

  ctx.fillRect(x, y, barWidth * displayPct, barHeight);

  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(x, y, barWidth * displayPct, 4);

  // Border (pulses red on low health)
  ctx.strokeStyle = lowHealth ? `rgba(255, 90, 95, ${0.55 + pulse * 0.45})` : "#ffffff";
  ctx.lineWidth = lowHealth ? 2.5 : 2;
  ctx.strokeRect(x, y, barWidth, barHeight);

  // HP text
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px monospace";
  ctx.fillText(`${Math.ceil(fighter.hp)} / ${fighter.maxHp}`, x + 105, y + 15);

  if (lowHealth) {
    ctx.fillStyle = `rgba(255, 105, 105, ${0.7 + pulse * 0.3})`;
    ctx.font = "bold 10px monospace";
    ctx.fillText("LOW HP!", x + 6, y + 14);
  }

  // Special readiness indicator
  const cd = fighter.specialCooldown || 0;
  ctx.font = "bold 10px monospace";
  ctx.fillStyle = cd <= 0 ? "#8deaff" : "#9ba7b8";
  ctx.fillText(
    cd <= 0 ? "SPECIAL READY [Q]" : `SPECIAL ${cd.toFixed(1)}s`,
    x,
    y + 34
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

  drawHealthBar(ctx, player, 25, 55, `YOU · ${player.name.toUpperCase()}`);
  drawHealthBar(ctx, bot, 635, 55, `AI · ${bot.name.toUpperCase()}`);

  player.poseState = status.roundOver && status.roundWinner === "PLAYER" ? "victory" : status.roundOver && status.roundWinner === "AI BOT" ? "defeat" : "neutral";
  bot.poseState = status.roundOver && status.roundWinner === "AI BOT" ? "victory" : status.roundOver && status.roundWinner === "PLAYER" ? "defeat" : "neutral";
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
      "WARDEN PATROL! FREEZE!",
      WIDTH / 2,
      215
    );
    ctx.font = "bold 13px monospace";
    ctx.fillStyle = "#fff1c7";
    ctx.fillText(
      "HOLD STILL UNTIL THE WARDEN PASSES",
      WIDTH / 2,
      238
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

  if (status.paused) {
    ctx.fillStyle = "rgba(5, 8, 14, 0.78)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#fff"; ctx.font = "bold 36px monospace"; ctx.textAlign = "center";
    ctx.fillText("PAUSED", WIDTH / 2, HEIGHT / 2 - 12);
    ctx.font = "16px monospace"; ctx.fillStyle = "#ffe29a";
    ctx.fillText("PRESS ENTER TO RESUME  ·  ESC TO CONTINUE", WIDTH / 2, HEIGHT / 2 + 28);
    ctx.textAlign = "left";
  }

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

  for (const [fighter, hx, label] of [[player, 25, "P1"], [bot, 635, "AI"]]) {
    if (fighter.weaponId) {
      ctx.fillStyle = "#ffe29a"; ctx.font = "bold 11px monospace";
      ctx.fillText(`${label} WEAPON: ${fighter.weaponId.toUpperCase()}  DUR ${fighter.weaponDurability}`, hx, 108);
    }
    if ((fighter.comboCount || 0) >= 2 && (fighter.comboTimer || 0) > 0) {
      const pct = Math.max(0, Math.min(1, fighter.comboTimer / (fighter.comboMaxTimer || 1.6)));
      ctx.fillStyle = fighter.comboCount >= 3 ? "#ffd447" : "#8deaff";
      ctx.font = "bold 18px monospace";
      ctx.fillText(
        fighter.comboCount >= 3 ? `${fighter.comboCount} HIT FINISHER!` : `${fighter.comboCount} HIT COMBO!`,
        hx,
        132
      );
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(hx, 138, 120, 4);
      ctx.fillStyle = fighter.comboCount >= 3 ? "#ffd447" : "#8deaff";
      ctx.fillRect(hx, 138, 120 * pct, 4);
    }
  }
  ctx.textAlign = "left";
}


