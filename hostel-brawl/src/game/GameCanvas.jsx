
import { useEffect, useRef } from "react";

import { updateCombat } from "./combat";
import { GAME_CONFIG } from "./config";
import { CHARACTERS } from "./characters";
import { InputController } from "./input";
import {
  createPickupManager,
  updatePickups,
} from "./pickups";
import {
  createFighter,
  updatePlayer,
  updateBot,
} from "./physics";

import { renderGame } from "./renderer";

export default function GameCanvas({ characterId, onMatchEnd }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const playerCharacter = CHARACTERS[characterId];

    const botCharacter =
      characterId === "golu"
        ? CHARACTERS.chhotu
        : CHARACTERS.golu;

    const player = createFighter(playerCharacter, 220, 1);
    const bot = createFighter(botCharacter, 690, -1);

    const input = new InputController();

    let playerWins = 0;
    let botWins = 0;
    let roundNumber = 1;

    let roundOver = false;
    let matchOver = false;
    let roundWinner = "";
    let roundOverElapsed = 0;

    // Prevent repeated match-end notifications
    let matchEndNotified = false;

    // Round timer
    const ROUND_DURATION = 90;
    let timeRemaining = ROUND_DURATION;

    // Warden event
    let wardenTriggered = false;
    let wardenActive = false;
    let wardenX = -100;
    let wardenTimer = 0;

    let wardenTriggerTime = 12 + Math.random() * 10;

    let animationId;
    let previousTime = 0;

    const pickupManager = createPickupManager();

    function finishRound(winner) {
      if (roundOver || matchOver) return;

      roundOver = true;
      roundOverElapsed = 0;
      roundWinner = winner;

      if (winner === "PLAYER") playerWins++;
      if (winner === "AI BOT") botWins++;

      if (playerWins >= 2 || botWins >= 2) {
        matchOver = true;
      }
    }

    function resetRound() {
      Object.assign(
        player,
        createFighter(playerCharacter, 220, 1)
      );

      Object.assign(
        bot,
        createFighter(botCharacter, 690, -1)
      );

      roundOver = false;
      roundWinner = "";
      roundOverElapsed = 0;

      timeRemaining = ROUND_DURATION;

      wardenTriggered = false;
      wardenActive = false;
      wardenX = -100;
      wardenTimer = 0;

      wardenTriggerTime = 12 + Math.random() * 10;

      // Reset pickups
      Object.assign(
        pickupManager,
        createPickupManager()
      );

      roundNumber++;
    }

    function gameLoop(currentTime) {
      if (!previousTime) {
        previousTime = currentTime;
      }

      const deltaTime = Math.min(
        (currentTime - previousTime) / 1000,
        0.032
      );

      previousTime = currentTime;

      if (!roundOver && !matchOver) {
        if (wardenActive) {
          wardenTimer -= deltaTime;
          wardenX += 260 * deltaTime;

          if (wardenTimer <= 0) {
            wardenActive = false;
          }
        } else {
          // Round timer
          timeRemaining -= deltaTime;

          // Trigger Warden once per round
          if (
            !wardenTriggered &&
            ROUND_DURATION - timeRemaining >= wardenTriggerTime
          ) {
            wardenTriggered = true;
            wardenActive = true;
            wardenTimer = 3;
            wardenX = -100;
          } else {
            updatePlayer(player, input, deltaTime);
            updateBot(bot, player, deltaTime);
            updateCombat(player, bot, input, deltaTime);

            updatePickups(
              pickupManager,
              player,
              bot,
              deltaTime
            );
          }

          // Knockout check
          if (player.hp <= 0 || bot.hp <= 0) {
            if (player.hp > 0) {
              finishRound("PLAYER");
            } else if (bot.hp > 0) {
              finishRound("AI BOT");
            } else {
              finishRound("DRAW");
            }
          }

          // Time-up check
          if (!roundOver && timeRemaining <= 0) {
            if (player.hp > bot.hp) {
              finishRound("PLAYER");
            } else if (bot.hp > player.hp) {
              finishRound("AI BOT");
            } else {
              finishRound("DRAW");
            }
          }
        }
      } else if (roundOver && !matchOver) {
        roundOverElapsed += deltaTime;

        if (roundOverElapsed >= 2.5) {
          resetRound();
        }
      }

      // Notify App when the match finishes
      if (matchOver && !matchEndNotified) {
        matchEndNotified = true;

        if (onMatchEnd) {
          onMatchEnd({
            winnerSide: roundWinner,
            winner:
              roundWinner === "PLAYER"
                ? playerCharacter.name
                : botCharacter.name,
            playerName: playerCharacter.name,
            botName: botCharacter.name,
            playerWins,
            botWins,
          });
        }
      }

      renderGame(
        ctx,
        player,
        bot,
        {
          playerWins,
          botWins,
          roundNumber,
          roundOver,
          matchOver,
          roundWinner,
          timeRemaining,
          wardenActive,
          wardenX,
        },
        pickupManager
      );

      animationId = requestAnimationFrame(gameLoop);
    }

    animationId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationId);
      input.destroy();
    };
  }, [characterId, onMatchEnd]);

  return (
    <canvas
      ref={canvasRef}
      width={GAME_CONFIG.WIDTH}
      height={GAME_CONFIG.HEIGHT}
      className="game-canvas"
    />
  );
}
