import { useEffect, useRef } from "react";

import { updateCombat } from "./combat";
import { GAME_CONFIG } from "./config";
import { CHARACTERS } from "./characters";
import { InputController } from "./input";
import { createPickupManager, updatePickups } from "./pickups";
import { createFighter, updatePlayer, updateBot } from "./physics";
import { renderGame } from "./renderer";
import {
  beginCamera, createPresentation, drawPresentationOverlay, updatePresentation,
} from "./presentation";
import { unlockAudio, playSfx, startMusic } from "./audio";
import { createWeaponManager, updateWeapons, drawWeapons } from "./weapons";

export default function GameCanvas({ characterId, botCharacterId, onMatchEnd, difficulty = "medium" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const playerCharacter = CHARACTERS[characterId];
    const botCharacter = CHARACTERS[botCharacterId] || CHARACTERS.chhotu;
    const player = createFighter(playerCharacter, 220, 1);
    const bot = createFighter(botCharacter, 690, -1);
    const input = new InputController();
    let paused = false;
    const handlePause = (event) => {
      if (event.key === "Escape" && !event.repeat) { event.preventDefault(); paused = !paused; input.keys.clear(); }
      else if (event.key === "Enter" && paused) { event.preventDefault(); paused = false; }
    };
    window.addEventListener("keydown", handlePause);
    const presentation = createPresentation();

    let playerWins = 0, botWins = 0, roundNumber = 1;
    let roundOver = false, matchOver = false, roundWinner = "", roundOverElapsed = 0;
    let matchEndNotified = false;
    const ROUND_DURATION = 90;
    let timeRemaining = ROUND_DURATION;
    let wardenTriggered = false, wardenActive = false, wardenX = -100, wardenTimer = 0;
    let wardenTriggerTime = 12 + Math.random() * 10;
    let animationId, previousTime = 0;
    const pickupManager = createPickupManager();
    const weaponManager = createWeaponManager();

    const previous = {
      playerAttack: 0, botAttack: 0, playerImpact: 0, botImpact: 0,
      playerSpecial: 0, botSpecial: 0, playerRapid: 0, playerShield: 0,
      playerGrounded: true, botGrounded: true, warden: false,
      pickupMessage: "", weaponMessage: "", roundOver: false, matchOver: false,
    };

    function handleAudioGesture() {
      unlockAudio();
      startMusic();
    }
    window.addEventListener("keydown", handleAudioGesture);
    canvas.addEventListener("pointerdown", handleAudioGesture);

    function finishRound(winner) {
      if (roundOver || matchOver) return;
      roundOver = true;
      roundOverElapsed = 0;
      roundWinner = winner;
      if (winner === "PLAYER") playerWins++;
      if (winner === "AI BOT") botWins++;
      if (playerWins >= 2 || botWins >= 2) matchOver = true;
    }

    function resetRound() {
      Object.assign(player, createFighter(playerCharacter, 220, 1));
      Object.assign(bot, createFighter(botCharacter, 690, -1));
      roundOver = false;
      roundWinner = "";
      roundOverElapsed = 0;
      timeRemaining = ROUND_DURATION;
      wardenTriggered = false;
      wardenActive = false;
      wardenX = -100;
      wardenTimer = 0;
      wardenTriggerTime = 12 + Math.random() * 10;
      Object.assign(pickupManager, createPickupManager());
      Object.assign(weaponManager, createWeaponManager());
      Object.assign(presentation, createPresentation());
      previous.playerAttack = previous.botAttack = 0;
      previous.playerImpact = previous.botImpact = 0;
      previous.playerSpecial = previous.botSpecial = 0;
      previous.playerRapid = previous.playerShield = 0;
      previous.playerGrounded = previous.botGrounded = true;
      previous.warden = false;
      previous.pickupMessage = "";
      previous.weaponMessage = "";
      roundNumber++;
    }

    function detectSounds() {
      if (player.attackTimer > 0 && previous.playerAttack <= 0) {
        playSfx("attack");
      }
      if (bot.attackTimer > 0 && previous.botAttack <= 0) {
        playSfx("attack");
      }
      if (player.impactTimer > 0 && previous.playerImpact <= 0) playSfx(player.isBlocking ? "block" : "hit");
      if (bot.impactTimer > 0 && previous.botImpact <= 0) playSfx(bot.isBlocking ? "block" : "hit");
      if (player.specialEffectTimer > 0 && previous.playerSpecial <= 0) playSfx("special");
      if (bot.specialEffectTimer > 0 && previous.botSpecial <= 0) playSfx("special");
      if ((player.rapidTimer > 0 && previous.playerRapid <= 0) || (player.shieldTimer > 0 && previous.playerShield <= 0)) playSfx("special");
      if (!player.onGround && previous.playerGrounded) playSfx("jump");
      if (!bot.onGround && previous.botGrounded) playSfx("jump");
      if (player.onGround && !previous.playerGrounded) playSfx("land");
      if (bot.onGround && !previous.botGrounded) playSfx("land");
      if (pickupManager.message && pickupManager.message !== previous.pickupMessage) playSfx("pickup");
      if (weaponManager.message && weaponManager.message !== previous.weaponMessage) playSfx("pickup");
      if (wardenActive && !previous.warden) playSfx("warden");
      if (roundOver && !previous.roundOver) playSfx(matchOver ? (roundWinner === "PLAYER" ? "victory" : "defeat") : "round");
      previous.playerAttack = player.attackTimer;
      previous.botAttack = bot.attackTimer;
      previous.playerImpact = player.impactTimer;
      previous.botImpact = bot.impactTimer;
      previous.playerSpecial = player.specialEffectTimer;
      previous.botSpecial = bot.specialEffectTimer;
      previous.playerRapid = player.rapidTimer;
      previous.playerShield = player.shieldTimer;
      previous.playerGrounded = player.onGround;
      previous.botGrounded = bot.onGround;
      previous.warden = wardenActive;
      previous.pickupMessage = pickupManager.message;
      previous.weaponMessage = weaponManager.message;
      previous.roundOver = roundOver;
      previous.matchOver = matchOver;
    }

    function gameLoop(currentTime) {
      if (!previousTime) previousTime = currentTime;
      const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.032);
      previousTime = currentTime;

      if (!paused && !roundOver && !matchOver) {
        if (wardenActive) {
          wardenTimer -= deltaTime;
          wardenX += 260 * deltaTime;
          if (wardenTimer <= 0) wardenActive = false;
        } else {
          timeRemaining -= deltaTime;
          if (!wardenTriggered && ROUND_DURATION - timeRemaining >= wardenTriggerTime) {
            wardenTriggered = true;
            wardenActive = true;
            wardenTimer = 3;
            wardenX = -100;
          } else {
            updatePlayer(player, input, deltaTime);
            updateBot(bot, player, deltaTime, pickupManager.active, weaponManager.active, difficulty);
            updateCombat(player, bot, input, deltaTime, weaponManager, difficulty);
            updatePickups(pickupManager, player, bot, deltaTime);
            updateWeapons(weaponManager, player, bot, deltaTime);
          }
          if (player.hp <= 0 || bot.hp <= 0) {
            if (player.hp > 0) finishRound("PLAYER");
            else if (bot.hp > 0) finishRound("AI BOT");
            else finishRound("DRAW");
          }
          if (!roundOver && timeRemaining <= 0) {
            if (player.hp > bot.hp) finishRound("PLAYER");
            else if (bot.hp > player.hp) finishRound("AI BOT");
            else finishRound("DRAW");
          }
        }
      } else if (!paused && roundOver && !matchOver) {
        roundOverElapsed += deltaTime;
        if (roundOverElapsed >= 2.5) resetRound();
      }

      if (input.endFrame) input.endFrame();
      const renderStatus = {
        playerWins, botWins, roundNumber, roundOver, matchOver,
        roundWinner, timeRemaining, wardenActive, wardenX,
      };
      detectSounds();
      updatePresentation(presentation, player, bot, renderStatus, deltaTime);

      if (matchOver && !matchEndNotified) {
        matchEndNotified = true;
        if (onMatchEnd) {
          onMatchEnd({
            winnerSide: roundWinner,
            winner: roundWinner === "PLAYER" ? playerCharacter.name : botCharacter.name,
            playerName: playerCharacter.name,
            botName: botCharacter.name,
            playerWins, botWins,
          });
        }
      }

      beginCamera(ctx, presentation);
      renderGame(ctx, player, bot, renderStatus, pickupManager);
      drawWeapons(ctx, weaponManager, player, bot);
      drawPresentationOverlay(ctx, presentation);
      if (paused) {
        ctx.fillStyle = "rgba(7, 12, 22, 0.78)";
        ctx.fillRect(0, 0, GAME_CONFIG.WIDTH, GAME_CONFIG.HEIGHT);
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe08a"; ctx.font = "bold 38px monospace";
        ctx.fillText("PAUSED", GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 - 8);
        ctx.fillStyle = "#ffffff"; ctx.font = "16px monospace";
        ctx.fillText("PRESS ENTER TO RESUME  ·  ESC TO TOGGLE", GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 + 30);
        ctx.textAlign = "left";
      }
      ctx.restore();
      animationId = requestAnimationFrame(gameLoop);
    }

    animationId = requestAnimationFrame(gameLoop);
    return () => {
      cancelAnimationFrame(animationId);
      input.destroy();
      window.removeEventListener("keydown", handleAudioGesture);
      window.removeEventListener("keydown", handlePause);
      canvas.removeEventListener("pointerdown", handleAudioGesture);
    };
  }, [characterId, botCharacterId, onMatchEnd, difficulty]);

  return <canvas ref={canvasRef} width={GAME_CONFIG.WIDTH} height={GAME_CONFIG.HEIGHT} className="game-canvas" />;
}
