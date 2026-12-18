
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

    const player = createFighter(
      playerCharacter,
      220,
      1
    );

    const bot = createFighter(
      botCharacter,
      690,
      -1
    );

    const input = new InputController();

    let animationId;
    let previousTime = 0;

    // Main game loop
    function gameLoop(currentTime) {
      if (!previousTime) {
        previousTime = currentTime;
      }

      const deltaTime = Math.min(
        (currentTime - previousTime) / 1000,
        0.032
      );

      previousTime = currentTime;

      // Update movement
      updatePlayer(player, input, deltaTime);
      updateBot(bot, player, deltaTime);

      // Update combat
      updateCombat(player, bot, input, deltaTime);

      // Render game
      renderGame(ctx, player, bot);

      animationId = requestAnimationFrame(gameLoop);
    }

    animationId = requestAnimationFrame(gameLoop);

    // Cleanup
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
