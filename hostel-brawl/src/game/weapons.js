import { GAME_CONFIG } from "./config";

export const WEAPON_DATA = {
  kada: { name:"KADA", damage:1.18, range:64, cooldown:0.38, durability:10, color:"#d9e1ed", hitRadius:25, length:25, knockback:145 },
  bat: { name:"CRICKET BAT", damage:1.55, range:118, cooldown:0.72, durability:7, color:"#c58a4b", hitRadius:30, length:54, knockback:270 },
  belt: { name:"BELT", damage:1.25, range:104, cooldown:0.58, durability:9, color:"#29231f", hitRadius:27, length:47, knockback:185 },
  hockey: { name:"HOCKEY STICK", damage:1.48, range:132, cooldown:0.76, durability:7, color:"#e5c16b", hitRadius:30, length:61, knockback:255 },
  chappal: { name:"CHAPPAL", damage:1.30, range:90, cooldown:0.56, durability:4, color:"#b87542", hitRadius:24, length:34, knockback:190 },
};
const WEAPON_IDS = Object.keys(WEAPON_DATA);
export function createWeaponManager() {
  return { active:null, dropped:[], spawnTimer:3.5, message:"", messageTimer:0, projectiles:[], nextId:1, interactRequested:false };
}
function spawnWeapon(manager) {
  const id = WEAPON_IDS[Math.floor(Math.random()*WEAPON_IDS.length)];
  manager.active = { id, x:GAME_CONFIG.ARENA.LEFT+100+Math.random()*(GAME_CONFIG.ARENA.RIGHT-GAME_CONFIG.ARENA.LEFT-200), y:GAME_CONFIG.ARENA.GROUND_Y-10, bob:Math.random()*Math.PI*2 };
}
function giveWeapon(fighter, id, manager, durability = null) {
  if (fighter.weaponId) return false;
  fighter.weaponId=id; fighter.weaponDurability=durability ?? WEAPON_DATA[id].durability;
  fighter.weaponPickupTimer=0.28;
  manager.message=`${fighter.name} EQUIPPED ${WEAPON_DATA[id].name}!`;
  manager.messageTimer=1.5;
  return true;
}
function dropWeapon(fighter, manager) {
  if (!fighter.weaponId || !manager) return;
  const id=fighter.weaponId;
  const dropped={id,x:fighter.x+fighter.width/2+fighter.facing*22,y:GAME_CONFIG.ARENA.GROUND_Y-10,bob:0};
  if (!manager.active) manager.active=dropped;
  else manager.dropped.push(dropped);
  fighter.weaponId=null; fighter.weaponDurability=0;
}
export function getNearestGroundWeapon(manager, fighter) {
  if (!manager || !fighter) return null;
  const items = [manager.active, ...(manager.dropped || [])].filter(Boolean);
  return items.reduce((nearest, item) => {
    const distance = Math.abs(fighter.x + fighter.width / 2 - item.x);
    return !nearest || distance < nearest.distance ? { item, distance } : nearest;
  }, null)?.item || null;
}

function removeGroundWeapon(manager, item) {
  if (manager.active === item) manager.active = null;
  else {
    const index = (manager.dropped || []).indexOf(item);
    if (index >= 0) manager.dropped.splice(index, 1);
  }
}

export function updateWeapons(manager, player, bot, deltaTime) {
  if (!manager) return;
  manager.messageTimer=Math.max(0,manager.messageTimer-deltaTime);
  if (!manager.messageTimer) manager.message="";
  for (const f of [player,bot]) {
    f.weaponPickupTimer=Math.max(0,(f.weaponPickupTimer||0)-deltaTime);
    if (f.weaponId && f.weaponDurability<=0) dropWeapon(f,manager);
  }
  if (!manager.active) {
    manager.spawnTimer-=deltaTime;
    if (manager.spawnTimer<=0) { spawnWeapon(manager); manager.spawnTimer=7+Math.random()*4; }
  }

  const groundItems=[manager.active,...(manager.dropped||[])].filter(Boolean);
  for (const item of groundItems) item.bob=(item.bob||0)+deltaTime*4;
  const canPickup=(f,item)=>!f.weaponId && f.onGround && Math.abs(f.x+f.width/2-item.x)<48;
  if (manager.interactRequested && !player.weaponId) {
    const candidate=groundItems
      .map(item=>({item,distance:Math.abs(player.x+player.width/2-item.x)}))
      .filter(entry=>entry.distance<48)
      .sort((a,b)=>a.distance-b.distance)[0]?.item;
    if(candidate && canPickup(player,candidate)) {
      giveWeapon(player,candidate.id,manager,candidate.durability);
      removeGroundWeapon(manager,candidate);
      manager.spawnTimer=Math.max(manager.spawnTimer,5);
    }
  }
  if (!bot.weaponId && bot.aiSeekingWeapon) {
    const candidate=getNearestGroundWeapon(manager,bot);
    if(candidate && canPickup(bot,candidate)) {
      giveWeapon(bot,candidate.id,manager,candidate.durability);
      removeGroundWeapon(manager,candidate);
      manager.spawnTimer=Math.max(manager.spawnTimer,5);
    }
  }
  manager.interactRequested=false;

  for(let i=manager.projectiles.length-1;i>=0;i--){
    const p=manager.projectiles[i];
    p.x+=p.vx*deltaTime;p.y+=p.vy*deltaTime;p.vy+=520*deltaTime;p.life-=deltaTime;
    const target=p.owner===player?bot:player;
    const dx=target.x+target.width/2-p.x,dy=target.y+target.height/2-p.y;
    if(!p.hit&&Math.abs(dx)<31&&Math.abs(dy)<38){
      const blocked=target.isBlocking;
      const damage=p.damage*(blocked?0.3:1);
      target.hp=Math.max(0,target.hp-damage);target.hitFlash=0.15;target.hitReactionTimer=blocked?0.12:0.28;
      target.hitDirection=p.owner.facing;target.impactTimer=0.18;target.lastHitKind=blocked?"block":"weapon";target.lastWeaponId="chappal";
      target.damageNumber=Math.round(damage);target.damageNumberTimer=0.75;
      target.vx=p.owner.facing*(blocked?75:205);
      if(!blocked){target.vy=-120;target.onGround=false;}
      p.hit=true;p.life=0;
      const returned={id:"chappal",durability:p.returnDurability,x:p.x,y:GAME_CONFIG.ARENA.GROUND_Y-10,bob:0};
      if(!manager.active)manager.active=returned;else manager.dropped.push(returned);
      manager.spawnTimer=8;
    }
    if(p.life<=0||p.x<GAME_CONFIG.ARENA.LEFT||p.x>GAME_CONFIG.ARENA.RIGHT||p.y>GAME_CONFIG.HEIGHT){
      if(!p.hit){
        const returned={id:"chappal",durability:p.returnDurability,x:Math.max(GAME_CONFIG.ARENA.LEFT+10,Math.min(GAME_CONFIG.ARENA.RIGHT-10,p.x)),y:GAME_CONFIG.ARENA.GROUND_Y-10,bob:0};
        if(!manager.active)manager.active=returned;else manager.dropped.push(returned);
      }
      manager.projectiles.splice(i,1);
    }
  }
}

export function throwChappal(manager,fighter) {
  if(!manager||fighter.weaponId!=="chappal"||fighter.weaponDurability<=0||fighter.weaponThrowCooldown>0)return false;
  manager.projectiles.push({id:manager.nextId++,owner:fighter,x:fighter.x+fighter.width/2+fighter.facing*24,y:fighter.y+fighter.height*.43,vx:fighter.facing*560,vy:-75,damage:14*WEAPON_DATA.chappal.damage,returnDurability:Math.max(1,fighter.weaponDurability-1),life:1.05,hit:false});
  fighter.weaponDurability=0;fighter.weaponId=null;fighter.weaponThrowCooldown=1.1;
  return true;
}
export function getWeaponPose(f) {
  const id = f.weaponId;
  const data = WEAPON_DATA[id];
  if (!data) {
    const x = f.x + f.width / 2;
    const y = f.y + f.height * 0.45;
    return { x, y, tipX: x, tipY: y, angle: 0, length: 0 };
  }

  // Hand anchors are measured against the procedural fighter silhouettes in
  // renderer.js. Each character has different shoulder/body proportions.
  const anchors = {
    golu:   { x: 29, y: -29 },
    lamboo: { x: 16, y: -44 },
    chhotu: { x: 18, y: -20 },
    pappu:  { x: 19, y: -32 },
    bunty:  { x: 19, y: -32 },
  };
  const anchor = anchors[f.id] || anchors.bunty;
  const progress = f.attackDuration
    ? Math.max(0, Math.min(1, (f.attackElapsed || 0) / f.attackDuration))
    : 0;
  const attacking = f.attackTimer > 0;
  const crouchOffset = f.isCrouching ? 10 : 0;
  const armSwing = f.isBlocking || attacking ? 0 : Math.abs(f.vx || 0) > 5 && f.onGround
    ? Math.sin((f.animTime || 0) * 10.5) * 5
    : !f.onGround ? -5 : Math.sin((f.animTime || 0) * 3) * 1.5;

  // Match the active punch arm's visible extension; kicks keep the weapon hand
  // in guard position but still animate a readable weapon swing.
  const punchReach = attacking && f.attackFamily === "punch"
    ? (f.attackType === "punchHeavy" ? 42 : f.attackType === "punchMedium" ? 34 : 26)
      * Math.sin(Math.min(1, progress * 1.35) * Math.PI / 2)
    : 0;
  const visualScale = 1.4;
  const hitReaction = (f.hitReactionTimer || 0) > 0
    ? (f.hitDirection || 1) * 5 * Math.min(1, (f.hitReactionTimer || 0) / 0.2)
    : 0;
  const punchPoseY = attacking && f.attackFamily === "punch"
    ? (f.attackPose === "crouch" ? 6 : f.attackPose === "air" ? -12 : 0)
    : 0;
  const blockPoseY = f.isBlocking ? -10.5 : 0;
  const kickGuardY = attacking && f.attackFamily === "kick" ? -8 : 0;
  const x = f.x + f.width / 2 + hitReaction + f.facing * (anchor.x + punchReach * 0.72) * visualScale;
  const y = f.y + f.height + (anchor.y - armSwing + punchPoseY + blockPoseY + kickGuardY) * visualScale - crouchOffset * visualScale;

  // The weapon's local long axis points upward. Rotate it toward the opponent,
  // then sweep through a broad arc during the attack's startup/active/recovery.
  const swingPhase = attacking ? Math.max(0, Math.min(1, (progress - 0.12) / 0.76)) : 0;
  const swingArc = attacking ? Math.sin(swingPhase * Math.PI) : 0;
  const windup = attacking ? (0.78 - swingArc * 1.48) : 0.42 + Math.sin((f.animTime || 0) * 2) * 0.035;
  const pickupTilt = (f.weaponPickupTimer || 0) > 0
    ? -0.28 * (f.weaponPickupTimer / 0.28)
    : 0;
  const angle = f.facing * (Math.PI / 2 + windup + pickupTilt);
  const length = id === "kada" ? 12 : data.length;
  const tipX = x + Math.sin(angle) * length;
  const tipY = y - Math.cos(angle) * length;
  return { x, y, tipX, tipY, angle, facing: f.facing, length, progress };
}

function drawWeaponShape(ctx,id,x,y,angle=0,scale=1) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.lineCap="round";ctx.lineJoin="round";
  if(id==="kada"){
    const g=ctx.createLinearGradient(-10,-10,10,10);g.addColorStop(0,"#ffffff");g.addColorStop(.45,"#aab6c8");g.addColorStop(1,"#eef4ff");
    ctx.strokeStyle=g;ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,10,.2,2.5);ctx.stroke();
  } else if(id==="bat"){
    ctx.fillStyle="#57351f";ctx.fillRect(-3,-25,6,25);ctx.fillStyle="#b8793f";ctx.beginPath();ctx.moveTo(-3,-23);ctx.lineTo(-8,-48);ctx.quadraticCurveTo(0,-57,8,-48);ctx.lineTo(3,-23);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#e9c18a";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-48);ctx.lineTo(0,-27);ctx.stroke();
    ctx.fillStyle="#292929";ctx.fillRect(-3,-8,6,9);
  } else if(id==="hockey"){
    ctx.strokeStyle="#704c2a";ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(0,-56);ctx.lineTo(0,7);ctx.quadraticCurveTo(0,22,17,22);ctx.stroke();
    ctx.strokeStyle="#f0d18a";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-2,-53);ctx.lineTo(-2,5);ctx.stroke();
    ctx.strokeStyle="#fff0c3";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(2,-49);ctx.lineTo(2,3);ctx.stroke();
  } else if(id==="belt"){
    ctx.strokeStyle="#171717";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(18,-17,7,-34);ctx.quadraticCurveTo(-8,-45,12,-53);ctx.stroke();
    ctx.strokeStyle="#c6a45e";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#e3c477";ctx.fillRect(7,-57,11,8);ctx.strokeStyle="#6d542a";ctx.lineWidth=1;ctx.strokeRect(7,-57,11,8);
  } else if(id==="chappal"){
    ctx.fillStyle="#6d3f29";ctx.beginPath();ctx.ellipse(0,-17,9,20,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#b87542";ctx.beginPath();ctx.ellipse(0,-18,8,19,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#f3d6a9";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(-6,-25);ctx.moveTo(0,-4);ctx.lineTo(6,-25);ctx.stroke();
  }
  ctx.restore();
}
export function drawHeldWeapon(ctx,fighter,behind=false) {
  if(!fighter.weaponId)return;
  const pose=getWeaponPose(fighter);
  const progress=fighter.attackDuration?((fighter.attackElapsed||0)/fighter.attackDuration):0;
  const isBehind=fighter.attackTimer>0 && progress<0.27;
  if(Boolean(behind)!==Boolean(isBehind))return;
  drawWeaponShape(ctx,fighter.weaponId,pose.x,pose.y,pose.angle,fighter.weaponId==="kada"?.9:1);
}
export function drawWeapons(ctx,manager,player,bot) {
  if(!manager)return;
  const groundItems=[manager.active,...(manager.dropped||[])].filter(Boolean);
  for(const w of groundItems){
    const bob=Math.sin(w.bob||0)*4;
    ctx.save();ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(w.x,GAME_CONFIG.ARENA.GROUND_Y-3,18,5,0,0,Math.PI*2);ctx.fill();ctx.restore();
    drawWeaponShape(ctx,w.id,w.x,w.y-16+bob,-.12,.92);
    ctx.fillStyle="#fff4c2";ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.fillText(WEAPON_DATA[w.id].name,w.x,w.y-48+bob);
  }
  const nearest=getNearestGroundWeapon(manager,player);
  if(nearest&&!player.weaponId&&Math.abs(player.x+player.width/2-nearest.x)<50){
    ctx.fillStyle="#fff";ctx.font="bold 14px monospace";ctx.textAlign="center";ctx.fillText("PRESS E TO PICK UP",player.x+player.width/2,GAME_CONFIG.ARENA.GROUND_Y-88);
  }
  ctx.textAlign="left";
  for(const f of [player,bot]){
    if(f.weaponId&&f.weaponDurability<=2){ctx.fillStyle="#ffcf63";ctx.font="bold 10px monospace";ctx.textAlign="center";ctx.fillText(`DUR ${f.weaponDurability}`,f.x+f.width/2,f.y-22);}
  }
  for(const p of manager.projectiles)drawWeaponShape(ctx,"chappal",p.x,p.y,Math.atan2(-p.vx,p.vy),1);
  if(manager.messageTimer>0){ctx.fillStyle="#ffdd75";ctx.font="bold 15px monospace";ctx.textAlign="center";ctx.fillText(manager.message,GAME_CONFIG.WIDTH/2,245);ctx.textAlign="left";}
}
