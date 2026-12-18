
import { useState, useCallback } from "react";
import { CHARACTER_LIST } from "./game/characters";
import GameCanvas from "./game/GameCanvas";

export default function App() {
  const [selected, setSelected] = useState("golu");
  const [matchResult, setMatchResult] = useState(null);
  const [gameKey, setGameKey] = useState(0);

  const character = CHARACTER_LIST.find(
    (c) => c.id === selected
  );

  const handleMatchEnd = useCallback((result) => {
    setMatchResult(result);
  }, []);

  function handleRematch() {
    setMatchResult(null);
    setGameKey((previousKey) => previousKey + 1);
  }

  function handleChangeCharacter() {
    setMatchResult(null);
    setGameKey((previousKey) => previousKey + 1);
  }

  return (
    <main style={{
      background: "#111827",
      color: "white",
      minHeight: "100vh",
      padding: "30px",
      fontFamily: "Arial",
      textAlign: "center"
    }}>

      <h1 style={{ fontSize: "36px" }}>
        HOSTEL BRAWL
      </h1>

      <h2>Choose Your Fighter</h2>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "10px"
      }}>
        {CHARACTER_LIST.map((c) => (
          <button
            key={c.id}
            onClick={() => {
              setSelected(c.id);
              setMatchResult(null);
              setGameKey((previousKey) => previousKey + 1);
            }}
            style={{
              background: c.color,
              color: "white",
              padding: "15px",
              border: selected === c.id
                ? "4px solid white"
                : "2px solid transparent",
              cursor: "pointer",
              fontWeight: "bold",
              borderRadius: "6px"
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      <h2>Selected: {character.name}</h2>

      <h2>Hostel Corridor Arena</h2>

      <div style={{
        position: "relative",
        width: "fit-content",
        margin: "auto"
      }}>
        <GameCanvas
          key={gameKey}
          characterId={selected}
          onMatchEnd={handleMatchEnd}
        />

        {matchResult && (
          <div style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0, 0, 0, 0.92)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
            padding: "20px",
            boxSizing: "border-box"
          }}>

            <h1 style={{
              color: "#ffcc33",
              fontSize: "36px",
              marginBottom: "10px"
            }}>
              {matchResult.winnerSide === "PLAYER"
                ? "YOU WIN!"
                : "YOU LOSE!"}
            </h1>

            <h2>
              {matchResult.winner}
            </h2>

            <h3>FINAL SCORE</h3>

            <h1 style={{ fontSize: "42px" }}>
              {matchResult.playerWins}
              {" - "}
              {matchResult.botWins}
            </h1>

            <p>
              {matchResult.playerName} vs {matchResult.botName}
            </p>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "15px",
              marginTop: "20px"
            }}>

              <button
                onClick={handleRematch}
                style={{
                  padding: "14px 24px",
                  background: "#22c55e",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "16px"
                }}
              >
                REMATCH
              </button>

              <button
                onClick={handleChangeCharacter}
                style={{
                  padding: "14px 24px",
                  background: "#2563eb",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "16px"
                }}
              >
                CHANGE CHARACTER
              </button>

            </div>
          </div>
        )}
      </div>

      <p>
        Controls: A = Left | D = Right | W = Jump |
        J = Normal Attack | K = Heavy Attack |
        L = Block | U = Special
      </p>

    </main>
  );
}
