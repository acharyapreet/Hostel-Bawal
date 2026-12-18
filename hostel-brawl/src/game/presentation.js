import { GAME_CONFIG } from "./config.js";

export function createPresentation() {
  const particles = [];

  for (let i = 0; i < 18; i++) {
    particles.push({
      x: Math.random() * GAME_CONFIG.WIDTH,
      y: 90 + Math.random() * (GAME_CONFIG.HEIGHT - 130),
      size: 1 + Math.random() * 2,
      speed: 8 + Math.random() * 13,
      alpha: 0.08 + Math.random() * 0.12,
    });
  }

  return {
    particles,
    floatingTexts: [],
    shakeTimer: 0,
    shakeStrength: 0,
    zoomTimer: 0,
    zoomStrength: 0,
    flashTimer: 0,
    flashColor: "#ffffff",
    previousPlayerImpact: 0,
    previousBotImpact: 0,
    previousPlayerSpecial: 0,
    previousBotSpecial: 0,
    previousPlayerRapid: 0,
    previousPlayerShield: 0,
    previousPlayerGrounded: true,
    previousBotGrounded: true,
  };
}

function triggerImpact(presentation, heavy = false) {
  presentation.shakeTimer = heavy ? 0.20 : 0.12;
  presentation.shakeStrength = Math.max(
    presentation.shakeStrength,
    heavy ? 7 : 3.5
  );
  presentation.zoomTimer = heavy ? 0.16 : 0.09;
  presentation.zoomStrength = heavy ? 0.035 : 0.015;
}

function addDust(presentation, x, y, amount = 7, color = "#d9d0bd") {
  for (let i = 0; i < amount; i++) {
    presentation.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 115,
      vy: -25 - Math.random() * 65,
      size: 2 + Math.random() * 3,
      life: 0.28 + Math.random() * 0.22,
      maxLife: 0.5,
      color,
      alpha: 0.65,
    });
  }
}

function addFloatingText(presentation, x, y, text, color = "#ffffff", scale = 1) {
  presentation.floatingTexts.push({
    x,
    y,
    vy: -52,
    text,
    color,
    scale,
    life: 0.78,
    maxLife: 0.78,
  });
}

function spawnHitFeedback(presentation, target) {
  const heavy = target.hitReactionTimer > 0.16 || target.lastHitCrit || target.lastHitFinisher;
  triggerImpact(presentation, heavy);
  addDust(
    presentation,
    target.x + target.width / 2,
    target.y + target.height * 0.45,
    heavy ? 9 : 5,
    target.isBlocking ? "#89d4ff" : target.lastHitCrit ? "#ff6b6b" : "#fff0a6"
  );

  const dmg = target.damageNumber || 0;
  if (dmg > 0) {
    const cx = target.x + target.width / 2 + (Math.random() - 0.5) * 14;
    const cy = target.y - 10;
    if (target.lastHitKind === "block") {
      addFloatingText(presentation, cx, cy, `BLOCK -${dmg}`, "#8deaff", 0.9);
    } else if (target.lastHitFinisher) {
      addFloatingText(presentation, cx, cy - 8, `FINISHER! -${dmg}`, "#ffd447", 1.25);
      presentation.flashTimer = Math.max(presentation.flashTimer, 0.06);
      presentation.flashColor = "#ffd447";
    } else if (target.lastHitCrit) {
      addFloatingText(presentation, cx, cy - 6, `CRIT! -${dmg}`, "#ff5e6c", 1.2);
    } else {
      addFloatingText(presentation, cx, cy, `-${dmg}`, "#ffffff", 1.0);
    }
  }
}

export function updatePresentation(
  presentation,
  player,
  bot,
  status,
  deltaTime
) {
  presentation.shakeTimer = Math.max(0, presentation.shakeTimer - deltaTime);
  presentation.zoomTimer = Math.max(0, presentation.zoomTimer - deltaTime);
  presentation.flashTimer = Math.max(0, presentation.flashTimer - deltaTime);

  presentation.shakeStrength *= Math.max(0, 1 - deltaTime * 9);
  presentation.zoomStrength *= Math.max(0, 1 - deltaTime * 8);

  // Impact reactions: detect the moment the impact timer is refreshed.
  if (player.impactTimer > presentation.previousPlayerImpact + 0.04) {
    spawnHitFeedback(presentation, player);
  }

  if (bot.impactTimer > presentation.previousBotImpact + 0.04) {
    spawnHitFeedback(presentation, bot);
  }

  // Special abilities create a stronger camera response.
  const playerSpecial = player.specialEffectTimer ?? 0;
  const botSpecial = bot.specialEffectTimer ?? 0;

  if (playerSpecial > presentation.previousPlayerSpecial + 0.04) {
    triggerImpact(presentation, true);
    presentation.flashTimer = Math.max(presentation.flashTimer, 0.07);
    presentation.flashColor = player.id === "golu" ? "#ffbf4d" : "#ffffff";
  }

  if (botSpecial > presentation.previousBotSpecial + 0.04) {
    triggerImpact(presentation, true);
  }

  // Pappu and Bunty have timed abilities rather than one-shot effect timers.
  if (player.rapidTimer > presentation.previousPlayerRapid + 0.04) {
    presentation.flashTimer = 0.08;
    presentation.flashColor = "#ffdf70";
  }

  if (player.shieldTimer > presentation.previousPlayerShield + 0.04) {
    presentation.flashTimer = 0.10;
    presentation.flashColor = "#8deaff";
  }

  // Landing dust when a fighter transitions from airborne to grounded.
  if (!presentation.previousPlayerGrounded && player.onGround) {
    addDust(presentation, player.x + player.width / 2, player.y + player.height - 2, 9);
  }

  if (!presentation.previousBotGrounded && bot.onGround) {
    addDust(presentation, bot.x + bot.width / 2, bot.y + bot.height - 2, 9);
  }

  // Warden entrance warning flash.
  if (status.wardenActive && !presentation.previousWardenActive) {
    presentation.flashTimer = 0.18;
    presentation.flashColor = "#ffd45c";
    presentation.shakeTimer = 0.22;
    presentation.shakeStrength = 5;
  }

  presentation.particles = presentation.particles.filter((particle) => {
    if (particle.life !== undefined) {
      particle.life -= deltaTime;
      particle.x += (particle.vx || 0) * deltaTime;
      particle.y += (particle.vy || 0) * deltaTime;
      particle.vy = (particle.vy || 0) + 110 * deltaTime;
      return particle.life > 0;
    }

    particle.y -= particle.speed * deltaTime;
    particle.x += Math.sin((particle.y + particle.x) * 0.015) * 5 * deltaTime;
    if (particle.y < 75) {
      particle.y = GAME_CONFIG.HEIGHT - 25;
      particle.x = Math.random() * GAME_CONFIG.WIDTH;
    }
    return true;
  });

  presentation.floatingTexts = (presentation.floatingTexts || []).filter((item) => {
    item.life -= deltaTime;
    item.y += item.vy * deltaTime;
    item.vy *= Math.max(0, 1 - deltaTime * 3.5);
    return item.life > 0;
  });

  presentation.previousPlayerImpact = player.impactTimer;
  presentation.previousBotImpact = bot.impactTimer;
  presentation.previousPlayerSpecial = playerSpecial;
  presentation.previousBotSpecial = botSpecial;
  presentation.previousPlayerRapid = player.rapidTimer;
  presentation.previousPlayerShield = player.shieldTimer;
  presentation.previousPlayerGrounded = player.onGround;
  presentation.previousBotGrounded = bot.onGround;
  presentation.previousWardenActive = status.wardenActive;
}

export function beginCamera(ctx, presentation) {
  const { WIDTH, HEIGHT } = GAME_CONFIG;
  let shakeX = 0;
  let shakeY = 0;

  if (presentation.shakeTimer > 0) {
    const strength = presentation.shakeStrength *
      Math.min(1, presentation.shakeTimer / 0.12);
    shakeX = (Math.random() - 0.5) * strength * 2;
    shakeY = (Math.random() - 0.5) * strength * 2;
  }

  const zoom = 1 + (
    presentation.zoomTimer > 0 ? presentation.zoomStrength : 0
  );

  ctx.save();
  ctx.translate(WIDTH / 2 + shakeX, HEIGHT / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-WIDTH / 2, -HEIGHT / 2);
}

export function drawPresentationOverlay(ctx, presentation) {
  const { WIDTH, HEIGHT } = GAME_CONFIG;

  // Floating ambient dust and short-lived landing / impact particles.
  for (const particle of presentation.particles) {
    ctx.save();

    if (particle.life !== undefined) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife) * particle.alpha;
      ctx.fillStyle = particle.color || "#e8dfc8";
    } else {
      ctx.globalAlpha = particle.alpha;
      ctx.fillStyle = "#e9e1cf";
    }

    ctx.fillRect(
      particle.x,
      particle.y,
      particle.size,
      particle.size
    );
    ctx.restore();
  }

  // Floating damage numbers & critical/finisher callouts.
  for (const item of presentation.floatingTexts || []) {
    ctx.save();
    const alpha = Math.max(0, Math.min(1, item.life / (item.maxLife * 0.45)));
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${Math.round(14 * item.scale)}px monospace`;
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(10, 14, 22, 0.9)";
    ctx.strokeText(item.text, item.x, item.y);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y);
    ctx.restore();
  }

  // Soft edge vignette adds depth without hiding the arena.
  const vignette = ctx.createRadialGradient(
    WIDTH / 2, HEIGHT / 2, 150,
    WIDTH / 2, HEIGHT / 2, 590
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.25)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Thin arcade-style frame.
  ctx.strokeStyle = "rgba(235, 242, 255, 0.22)";
  ctx.lineWidth = 3;
  ctx.strokeRect(5, 5, WIDTH - 10, HEIGHT - 10);

  // Very brief flash on powerful abilities and Warden entrance.
  if (presentation.flashTimer > 0) {
    const alpha = Math.min(0.18, presentation.flashTimer * 1.1);
    ctx.fillStyle = presentation.flashColor;
    ctx.globalAlpha = alpha;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
  }
}
