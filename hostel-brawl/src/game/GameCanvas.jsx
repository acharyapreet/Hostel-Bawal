import { useEffect, useRef, useState } from "react";

import { updateCombat } from "./combat";
import { GAME_CONFIG } from "./config";
import { CHARACTERS } from "./characters";
import { InputController } from "./input";
import { createPickupManager, updatePickups } from "./pickups";
import { createFighter, updatePlayer, updateBot, resolveFighterCollisions } from "./physics";
import { renderGame } from "./renderer";
import {
  beginCamera, createPresentation, drawPresentationOverlay, updatePresentation,
} from "./presentation";
import { unlockAudio, playSfx, startMusic, stopMusic } from "./audio";
import { createWeaponManager, updateWeapons, drawWeapons, getNearestGroundWeapon } from "./weapons";

export default function GameCanvas({ characterId, botCharacterId, onMatchEnd, onExit, difficulty = "medium" }) {
  const canvasRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);
  const resumeRef = useRef(() => {});
  const pauseRef = useRef(() => {});
  const restartRoundRef = useRef(() => {});
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;
  const onMatchEndRef = useRef(onMatchEnd);
  onMatchEndRef.current = onMatchEnd;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const playerCharacter = CHARACTERS[characterId];
    const botCharacter = CHARACTERS[botCharacterId] || CHARACTERS.chhotu;
    const player = createFighter(playerCharacter, 220, 1);
    const bot = createFighter(botCharacter, 690, -1);
    const input = new InputController();
    const presentation = createPresentation();

    let playerWins = 0, botWins = 0, roundNumber = 1;
    let roundOver = false, matchOver = false, roundWinner = "", roundOverElapsed = 0;
    let matchEndNotified = false;
    const ROUND_DURATION = 90;
    let timeRemaining = ROUND_DURATION;
    let wardenTriggered = false, wardenActive = false, wardenX = -100, wardenTimer = 0;
    let wardenTriggerTime = 12 + Math.random() * 10;
    let animationId, previousTime = 0, accumulator = 0;
    const FIXED_DT = 1 / 60;
    let paused = false, pauseWasDown = false;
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

    function setPauseState(nextPaused) {
      paused = nextPaused;
      setIsPaused(nextPaused);
      input.clearAll();
      pauseWasDown = input.isDown("pause");
      if (nextPaused) stopMusic();
      else startMusic();
    }

    function resumeGame() {
      setPauseState(false);
    }

    function resetRoundState(advanceRound = false) {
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
      if (advanceRound) roundNumber++;
      setPauseState(false);
    }

    resumeRef.current = resumeGame;
    pauseRef.current = () => { if (!paused) setPauseState(true); };
    restartRoundRef.current = () => resetRoundState(false);

    function detectSounds() {
      if (player.attackTimer > 0 && previous.playerAttack <= 0) {
        playSfx(player.attackType?.endsWith("Heavy") ? "heavy" : "attack");
      }
      if (bot.attackTimer > 0 && previous.botAttack <= 0) {
        playSfx(bot.attackType?.endsWith("Heavy") ? "heavy" : "attack");
      }
      const impactSound = (fighter) => {
        if (fighter.isBlocking) return "block";
        if (fighter.lastHitKind === "weapon") {
          return ({ bat:"wood", hockey:"hockey", kada:"metal", belt:"whip", chappal:"slipper" })[fighter.lastWeaponId] || "hit";
        }
        return "hit";
      };
      if (player.impactTimer > 0 && previous.playerImpact <= 0) playSfx(impactSound(player));
      if (bot.impactTimer > 0 && previous.botImpact <= 0) playSfx(impactSound(bot));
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

    function stepSimulation(dt) {
      input.update(dt);

      if (!roundOver && !matchOver) {
        if (wardenActive) {
          wardenTimer -= dt;
          wardenX += 260 * dt;
          if (wardenTimer <= 0) wardenActive = false;
        } else {
          timeRemaining = Math.max(0, timeRemaining - dt);
          if (!wardenTriggered && ROUND_DURATION - timeRemaining >= wardenTriggerTime) {
            wardenTriggered = true;
            wardenActive = true;
            wardenTimer = 3;
            wardenX = -100;
          } else {
            updatePlayer(player, input, dt);
            updateBot(bot, player, dt, pickupManager.active, getNearestGroundWeapon(weaponManager, bot), difficulty);
            resolveFighterCollisions(player, bot);
            updateCombat(player, bot, input, dt, weaponManager, difficulty);
            updatePickups(pickupManager, player, bot, dt);
            updateWeapons(weaponManager, player, bot, dt);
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
      } else if (roundOver) {
        roundOverElapsed += dt;
        if (!matchOver && roundOverElapsed >= 2.5) {
          resetRoundState(true);
        }
      }
    }

    function gameLoop(currentTime) {
      if (!previousTime) previousTime = currentTime;
      const frameDelta = Math.min((currentTime - previousTime) / 1000, 0.05);
      previousTime = currentTime;
      const pauseDown = input.isDown("pause");
      if (pauseDown && !pauseWasDown) setPauseState(!paused);
      pauseWasDown = pauseDown;
      if (paused && input.isDown("confirm")) resumeGame();

      if (!paused) {
        accumulator += frameDelta;
        while (accumulator >= FIXED_DT) {
          stepSimulation(FIXED_DT);
          accumulator -= FIXED_DT;
        }
      }

      const renderStatus = {
        playerWins, botWins, roundNumber, roundOver, matchOver,
        roundWinner, timeRemaining, wardenActive, wardenX, paused,
      };
      detectSounds();
      if (!paused) updatePresentation(presentation, player, bot, renderStatus, frameDelta);

      if (matchOver && !matchEndNotified && roundOverElapsed >= 1.8) {
        matchEndNotified = true;
        if (onMatchEndRef.current) {
          onMatchEndRef.current({
            winnerSide: roundWinner,
            winner: roundWinner === "PLAYER" ? playerCharacter.name : botCharacter.name,
            playerName: playerCharacter.name,
            botName: botCharacter.name,
            playerWins, botWins,
            score: player.score || 0,
          });
        }
      }

      beginCamera(ctx, presentation);
      renderGame(ctx, player, bot, renderStatus, pickupManager);
      drawWeapons(ctx, weaponManager, player, bot);
      drawPresentationOverlay(ctx, presentation);
      ctx.restore();
      animationId = requestAnimationFrame(gameLoop);
    }

    animationId = requestAnimationFrame(gameLoop);
    return () => {
      cancelAnimationFrame(animationId);
      input.destroy();
      stopMusic();
      window.removeEventListener("keydown", handleAudioGesture);
      canvas.removeEventListener("pointerdown", handleAudioGesture);
    };
  }, [characterId, botCharacterId, difficulty]);

  return (
    <div className="game-canvas-wrap">
      <canvas ref={canvasRef} width={GAME_CONFIG.WIDTH} height={GAME_CONFIG.HEIGHT} className="game-canvas" />
      {!isPaused && <button className="game-pause-trigger" type="button" onClick={() => pauseRef.current()} aria-label="Pause game">Ⅱ PAUSE</button>}
      {isPaused && (
        <div className="pause-menu" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <div className="pause-menu-card">
            <span className="pause-eyebrow">HOSTEL BAWAL · MATCH PAUSED</span>
            <h2 id="pause-title">PAUSED</h2>
            <p>Fighters, timer, AI and pickups are frozen.</p>
            <button className="pause-resume-button" type="button" onClick={() => resumeRef.current()}>▶ RESUME</button>
            <button className="pause-secondary-button" type="button" onClick={() => restartRoundRef.current()}>↻ RESTART ROUND</button>
            <button className="pause-secondary-button" type="button" onClick={() => onExitRef.current?.()}>⌂ MAIN MENU</button>
            <small>Press ESC or ENTER to resume</small>
          </div>
        </div>
      )}
    </div>
  );
}
