
import { useEffect, useRef } from "react";

import { updateCombat } from "./combat";
import { GAME_CONFIG } from "./config";
import { CHARACTERS } from "./characters";
import { InputController } from "./input";

import {
  createFighter,
  updatePlayer,
  updateBot,
} from "./physics";

import { renderGame } from "./renderer";

export default function GameCanvas({ characterId }) {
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

    let animationId;
    let previousTime = 0;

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
        // Movement
        updatePlayer(player, input, deltaTime);
        updateBot(bot, player, deltaTime);

        // Combat
        updateCombat(player, bot, input, deltaTime);

        // Check knockout
        if (player.hp <= 0 || bot.hp <= 0) {
          roundOver = true;
          roundOverElapsed = 0;

          if (player.hp > 0) {
            roundWinner = "PLAYER";
            playerWins++;
          } else if (bot.hp > 0) {
            roundWinner = "AI BOT";
            botWins++;
          } else {
            roundWinner = "DRAW";
          }

          // Best of 3: first to 2 wins
          if (playerWins >= 2 || botWins >= 2) {
            matchOver = true;
          }
        }
      } else if (roundOver && !matchOver) {
        roundOverElapsed += deltaTime;

        // Start next round after 2.5 seconds
        if (roundOverElapsed >= 2.5) {
          resetRound();
        }
      }

      renderGame(ctx, player, bot, {
        playerWins,
        botWins,
        roundNumber,
        roundOver,
        matchOver,
        roundWinner,
      });

      animationId = requestAnimationFrame(gameLoop);
    }

    animationId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationId);
      input.destroy();
    };

  }, [characterId]);

  return (
    <canvas
      ref={canvasRef}
      width={GAME_CONFIG.WIDTH}
      height={GAME_CONFIG.HEIGHT}
      className="game-canvas"
    />
  );
}
