import { GAME_CONFIG } from "./config";

export const WEAPON_DATA = {
  kada: { name: "KADA", damage: 1.32, range: 88, cooldown: 0.52, durability: 7, color: "#d6dce5" },
  bat: { name: "CRICKET BAT", damage: 1.48, range: 132, cooldown: 0.78, durability: 6, color: "#c58a4b" },
  belt: { name: "BELT", damage: 1.18, range: 116, cooldown: 0.62, durability: 8, color: "#29231f" },
  hockey: { name: "HOCKEY STICK", damage: 1.42, range: 145, cooldown: 0.82, durability: 6, color: "#e5c16b" },
  chappal: { name: "CHAPPAL", damage: 1.25, range: 104, cooldown: 0.58, durability: 3, color: "#b87542" },
};

const WEAPON_IDS = Object.keys(WEAPON_DATA);

export function createWeaponManager() {
  return { active: null, spawnTimer: 3.5, message: "", messageTimer: 0, projectiles: [], nextId: 1 };
}

function spawnWeapon(manager) {
  const id = WEAPON_IDS[Math.floor(Math.random() * WEAPON_IDS.length)];
  const min = GAME_CONFIG.ARENA.LEFT + 100;
  const max = GAME_CONFIG.ARENA.RIGHT - 100;
  manager.active = { id, x: min + Math.random() * (max - min), y: GAME_CONFIG.ARENA.GROUND_Y - 10, bob: Math.random() * Math.PI * 2 };
}

function giveWeapon(fighter, weaponId, manager) {
  const data = WEAPON_DATA[weaponId];
  fighter.weaponId = weaponId;
  fighter.weaponDurability = data.durability;
  manager.message = `${fighter.name || "Fighter"} PICKED UP ${data.name}!`;
  manager.messageTimer = 1.5;
}

export function updateWeapons(manager, player, bot, deltaTime) {
  if (!manager) return;
  manager.messageTimer = Math.max(0, manager.messageTimer - deltaTime);
  if (manager.messageTimer <= 0) manager.message = "";

  if (!manager.active) {
    manager.spawnTimer -= deltaTime;
    if (manager.spawnTimer <= 0) {
      spawnWeapon(manager);
      manager.spawnTimer = 7 + Math.random() * 4;
    }
  } else {
    manager.active.bob += deltaTime * 4;
    for (const fighter of [player, bot]) {
      const cx = fighter.x + fighter.width / 2;
      if (Math.abs(cx - manager.active.x) < 42 && fighter.onGround) {
        giveWeapon(fighter, manager.active.id, manager);
        manager.active = null;
        break;
      }
    }
  }

  for (let i = manager.projectiles.length - 1; i >= 0; i--) {
    const p = manager.projectiles[i];
    p.x += p.vx * deltaTime;
    p.y += p.vy * deltaTime;
    p.vy += 380 * deltaTime;
    p.life -= deltaTime;
    const target = p.owner === player ? bot : player;
    const tx = target.x + target.width / 2;
    const ty = target.y + target.height / 2;
    if (!p.hit && Math.abs(p.x - tx) < 27 && Math.abs(p.y - ty) < 34) {
      const blocked = target.isBlocking;
      const damage = blocked ? p.damage * 0.3 : p.damage;
      target.hp = Math.max(0, target.hp - damage);
      target.hitFlash = 0.15;
      target.hitReactionTimer = blocked ? 0.08 : 0.2;
      target.knockbackTimer = blocked ? 0.07 : 0.16;
      target.hitDirection = p.owner.facing;
      target.impactTimer = 0.18;
      target.vx = p.owner.facing * (blocked ? 65 : 180);
      if (!blocked) { target.vy = -90; target.onGround = false; }
      p.hit = true;
      p.life = 0;
    }
    if (p.life <= 0 || p.x < GAME_CONFIG.ARENA.LEFT || p.x > GAME_CONFIG.ARENA.RIGHT || p.y > GAME_CONFIG.HEIGHT) {
      manager.projectiles.splice(i, 1);
    }
  }
}

export function interactWeapon(manager, fighter) {
  if (!manager?.active) return false;
  const center = fighter.x + fighter.width / 2;
  if (Math.abs(center - manager.active.x) > 76 || !fighter.onGround) return false;
  giveWeapon(fighter, manager.active.id, manager);
  manager.active = null;
  return true;
}

export function throwChappal(manager, fighter, target) {
  if (!manager || fighter.weaponId !== "chappal" || fighter.weaponDurability <= 0 || fighter.weaponThrowCooldown > 0) return false;
  const data = WEAPON_DATA.chappal;
  manager.projectiles.push({
    id: manager.nextId++, owner: fighter,
    x: fighter.x + fighter.width / 2 + fighter.facing * 22,
    y: fighter.y + fighter.height * 0.48,
    vx: fighter.facing * 560, vy: -35,
    damage: 13 * data.damage, life: 0.75, hit: false,
  });
  fighter.weaponDurability -= 1;
  fighter.weaponThrowCooldown = 1.1;
  if (fighter.weaponDurability <= 0) fighter.weaponId = null;
  return true;
}

function drawWeaponShape(ctx, id, x, y, angle = 0, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  ctx.lineCap = "round";
  if (id === "kada") {
    ctx.strokeStyle = "#d6dce5"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 10, 0.2, Math.PI * 1.85); ctx.stroke();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 10, 0.35, 1.8); ctx.stroke();
  } else if (id === "bat") {
    ctx.fillStyle = "#8b5a2b"; ctx.fillRect(-3, -22, 6, 18); ctx.fillStyle = "#c58a4b"; ctx.fillRect(-7, -34, 14, 18); ctx.fillStyle = "#e4b777"; ctx.fillRect(-5, -32, 3, 14);
  } else if (id === "belt") {
    ctx.strokeStyle = "#29231f"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-4, -10, 12, 1); ctx.lineTo(21, -3); ctx.stroke();
    ctx.fillStyle = "#d8b56c"; ctx.fillRect(15, -8, 9, 10);
  } else if (id === "hockey") {
    ctx.strokeStyle = "#e5c16b"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-3, -30); ctx.lineTo(-3, 12); ctx.quadraticCurveTo(-3, 23, 12, 23); ctx.stroke();
    ctx.strokeStyle = "#f4e1a7"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, -25); ctx.lineTo(-5, 10); ctx.stroke();
  } else if (id === "chappal") {
    ctx.fillStyle = "#b87542"; ctx.beginPath(); ctx.ellipse(0, 0, 8, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f0d2a6"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-5, -8); ctx.moveTo(0, 2); ctx.lineTo(5, -8); ctx.stroke();
  }
  ctx.restore();
}

export function drawWeapons(ctx, manager, player, bot) {
  if (!manager) return;
  if (manager.active) {
    const w = manager.active;
    const bobY = Math.sin(w.bob) * 4;
    drawWeaponShape(ctx, w.id, w.x, w.y - 12 + bobY, w.id === "kada" ? 0 : -0.18, 0.9);
    ctx.fillStyle = "#fff4c2"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
    ctx.fillText(WEAPON_DATA[w.id].name, w.x, w.y - 36 + bobY); ctx.textAlign = "left";
  }
  for (const fighter of [player, bot]) {
    if (!fighter.weaponId) continue;
    const handX = fighter.x + fighter.width / 2 + fighter.facing * 20;
    const handY = fighter.y + fighter.height * 0.43;
    const angle = fighter.attackTimer > 0 ? fighter.facing * -0.65 : fighter.facing * -0.15;
    drawWeaponShape(ctx, fighter.weaponId, handX, handY, angle, fighter.weaponId === "kada" ? 0.7 : 0.78);
    ctx.fillStyle = "#ffffff"; ctx.font = "10px monospace"; ctx.textAlign = "center";
    ctx.fillText(`${fighter.weaponDurability}`, fighter.x + fighter.width / 2, fighter.y - 24); ctx.textAlign = "left";
  }
  for (const p of manager.projectiles) drawWeaponShape(ctx, "chappal", p.x, p.y, Math.atan2(p.vy, p.vx), 0.85);
  if (manager.messageTimer > 0) {
    ctx.fillStyle = "#ffdd75"; ctx.font = "bold 15px monospace"; ctx.textAlign = "center";
    ctx.fillText(manager.message, GAME_CONFIG.WIDTH / 2, 245); ctx.textAlign = "left";
  }
}
