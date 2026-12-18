
import { useState } from "react";
import { CHARACTER_LIST } from "./game/characters";
import GameCanvas from "./game/GameCanvas";

export default function App() {
  const [selected, setSelected] = useState("golu");

  const character = CHARACTER_LIST.find(
    (c) => c.id === selected
  );

  return (
    <main style={{
      background: "#111827",
      color: "white",
      minHeight: "100vh",
      padding: "30px",
      fontFamily: "Arial"
    }}>
      <h1>HOSTEL BRAWL</h1>

      <h2>Choose Your Fighter</h2>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "10px"
      }}>
        {CHARACTER_LIST.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelected(c.id)}
            style={{
              background: c.color,
              padding: "15px",
              border: selected === c.id
                ? "4px solid white"
                : "2px solid transparent",
              cursor: "pointer"
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      <h2>Selected: {character.name}</h2>

      <h2>Hostel Corridor Arena</h2>

      <GameCanvas characterId={selected} />

      <p>Controls: A = Left | D = Right | W = Jump</p>
    </main>
  );
}
