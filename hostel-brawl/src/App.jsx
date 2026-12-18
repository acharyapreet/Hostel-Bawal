
import { useState } from "react";

import GameCanvas from "./game/GameCanvas";
import { CHARACTER_LIST } from "./game/characters";

export default function App() {
  const [characterId, setCharacterId] = useState("golu");

  const selectedCharacter = CHARACTER_LIST.find(
    (character) => character.id === characterId
  );

  return (
    <main className="app">
      <header className="game-header">
        <p className="eyebrow">THE HOSTEL CORRIDOR FIGHT CLUB</p>
        <h1>HOSTEL BRAWL</h1>
        <p className="subtitle">
          Hostel ka asli champion kaun?
        </p>
      </header>

      <section className="selection-section">
        <h2>Choose Your Fighter</h2>

        <div className="character-list">
          {CHARACTER_LIST.map((character) => (
            <button
              key={character.id}
              className={`character-card ${
                characterId === character.id ? "selected" : ""
              }`}
              onClick={() => setCharacterId(character.id)}
            >
              <span
                className="character-avatar"
                style={{ backgroundColor: character.color }}
              />

              <strong>{character.name}</strong>
              <small>{character.description}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="arena-section">
        <div className="arena-heading">
          <div>
            <h2>Hostel Corridor</h2>
            <p>
              You: {selectedCharacter.name} · Opponent: AI Bot
            </p>
          </div>

          <span className="phase-label">PHASE 1</span>
        </div>

        <GameCanvas characterId={characterId} />

        <div className="controls">
          <span><kbd>A</kbd> Move left</span>
          <span><kbd>D</kbd> Move right</span>
          <span><kbd>W</kbd> Jump</span>
        </div>
      </section>

      <footer>
        <p>Phase 1 Prototype · Built for Hostel Brawl</p>
      </footer>
    </main>
  );
}
