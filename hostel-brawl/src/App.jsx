import { useState, useCallback, useEffect } from "react";
import { CHARACTER_LIST } from "./game/characters";
import GameCanvas from "./game/GameCanvas";
import { getAudioSettings, setMuted, setVolume, setMusicEnabled, unlockAudio } from "./game/audio";

export default function App() {
  const [selected, setSelected] = useState("golu");
  const [matchResult, setMatchResult] = useState(null);
  const [gameKey, setGameKey] = useState(0);
  const [audio, setAudio] = useState(getAudioSettings);

  useEffect(() => {
    setMuted(audio.muted);
    setVolume(audio.volume);
    setMusicEnabled(audio.musicEnabled);
  }, [audio]);

  const character = CHARACTER_LIST.find((c) => c.id === selected);
  const handleMatchEnd = useCallback((result) => setMatchResult(result), []);

  function restartGame() {
    setMatchResult(null);
    setGameKey((key) => key + 1);
  }

  function changeAudio(patch) {
    unlockAudio();
    setAudio((current) => ({ ...current, ...patch }));
  }

  return (
    <main className="app">
      <header className="game-header">
        <div className="eyebrow">THE ULTIMATE HOSTEL SHOWDOWN</div>
        <h1>HOSTEL BRAWL</h1>
        <p className="subtitle">Choose your fighter. Defend your corridor.</p>
      </header>

      <section className="selection-section">
        <h2>Choose Your Fighter</h2>
        <div className="character-list">
          {CHARACTER_LIST.map((c) => (
            <button key={c.id} className={`character-card ${selected === c.id ? "selected" : ""}`}
              onClick={() => { setSelected(c.id); setMatchResult(null); setGameKey((key) => key + 1); }}>
              <span className="character-avatar" style={{ background: c.color }} />
              <strong>{c.name}</strong>
            </button>
          ))}
        </div>
        <p className="selected-fighter">Selected: <strong>{character.name}</strong></p>
      </section>

      <section className="arena-section">
        <div className="arena-heading">
          <div><h2>Hostel Corridor Arena</h2><p>Best of 3 · 90-second rounds</p></div>
          <span className="phase-label">ARCADE MODE</span>
        </div>

        <div className="game-shell">
          <GameCanvas key={gameKey} characterId={selected} onMatchEnd={handleMatchEnd} />
          {matchResult && (
            <div className="match-overlay">
              <h1 className={matchResult.winnerSide === "PLAYER" ? "win-title" : "lose-title"}>
                {matchResult.winnerSide === "PLAYER" ? "YOU WIN!" : "YOU LOSE!"}
              </h1>
              <h2>{matchResult.winner}</h2>
              <h3>FINAL SCORE</h3>
              <div className="final-score">{matchResult.playerWins} - {matchResult.botWins}</div>
              <p>{matchResult.playerName} vs {matchResult.botName}</p>
              <div className="result-actions">
                <button className="action-button rematch" onClick={restartGame}>REMATCH</button>
                <button className="action-button change" onClick={restartGame}>CHANGE CHARACTER</button>
              </div>
            </div>
          )}
        </div>

        <div className="controls">
          <span><kbd>A</kbd>/<kbd>D</kbd> Move</span><span><kbd>W</kbd> Jump</span>
          <span><kbd>J</kbd> Normal</span><span><kbd>K</kbd> Heavy</span>
          <span><kbd>L</kbd> Block</span><span><kbd>U</kbd> Special</span>
        </div>
      </section>

      <section className="audio-panel">
        <div><h3>Audio Settings</h3><p>Retro arcade sound effects and original chiptune loop</p></div>
        <div className="audio-actions">
          <button className="audio-button" onClick={() => changeAudio({ muted: !audio.muted })}>
            {audio.muted ? "UNMUTE" : "MUTE"}
          </button>
          <button className={`audio-button ${audio.musicEnabled ? "active" : ""}`}
            onClick={() => changeAudio({ musicEnabled: !audio.musicEnabled })}>
            MUSIC {audio.musicEnabled ? "ON" : "OFF"}
          </button>
          <label className="volume-control">VOLUME
            <input type="range" min="0" max="1" step="0.05" value={audio.volume}
              onChange={(event) => changeAudio({ volume: Number(event.target.value) })} />
          </label>
        </div>
        <small>Note: Browser audio starts after your first click or key press.</small>
      </section>

      <footer>HOSTEL BRAWL · Built for friendly corridor rivalries</footer>
    </main>
  );
}
