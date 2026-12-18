
import { useEffect, useRef } from "react";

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

    // Bot ke liye player se alag character select karna.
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

    function gameLoop(currentTime) {
      if (!previousTime) {
        previousTime = currentTime;
      }

      // Delta time in seconds. Large frame gaps are capped.
      const deltaTime = Math.min(
        (currentTime - previousTime) / 1000,
        0.032
      );

      previousTime = currentTime;

      updatePlayer(player, input, deltaTime);
      updateBot(bot, player, deltaTime);

      renderGame(ctx, player, bot);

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
