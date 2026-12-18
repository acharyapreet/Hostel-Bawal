import { useState, useCallback, useEffect } from "react";
import { CHARACTER_LIST } from "./game/characters";
import GameCanvas from "./game/GameCanvas";
import { getAudioSettings, setMuted, setVolume, unlockAudio } from "./game/audio";
import goluPortrait from "./assets/characters/golu.png";
import lambooPortrait from "./assets/characters/lamboo.png";
import chhotuPortrait from "./assets/characters/chhotu.png";
import pappuPortrait from "./assets/characters/pappu.png";
import buntyPortrait from "./assets/characters/bunty.png";

const CHARACTER_PORTRAITS = {
  golu: goluPortrait,
  lamboo: lambooPortrait,
  chhotu: chhotuPortrait,
  pappu: pappuPortrait,
  bunty: buntyPortrait,
};

const RANDOM_OPPONENTS = ["lamboo", "chhotu", "pappu", "bunty", "golu"];

const STORY_SCENARIOS = [
  { id: "paratha", title: "THE LAST PARATHA", subtitle: "Mess ka aakhri paratha", setup: "Mess mein aaj sirf ek garma-garam paratha bacha hai. Dono ki nazar ek hi plate par padti hai.", playerLine: "Bhai, plate meri hai. Subah se line mein khada hoon!", rivalLine: "Line mein khade hone se paratha tera nahi ho jaata!", winnerLine: "Aakhir paratha ka faisla ho gaya. Mess wale ne dono ko aadha-aadha de diya." },
  { id: "noise", title: "2 AM HOSTEL NOISE", subtitle: "Raat ke do baje ka hungama", setup: "Raat ke 2 baje corridor mein full volume music baj raha hai. Kal subah exam hai, aur patience khatam.", playerLine: "Volume kam kar! Kal mera exam hai!", rivalLine: "Hostel hai bhai, library nahi!", winnerLine: "Warden ne speaker zabt kar liya. Ab dono ko kal subah library duty milegi." },
  { id: "bathroom", title: "THE BATHROOM QUEUE", subtitle: "Bathroom ki line ka vivaad", setup: "Subah bathroom ke bahar lambi line hai. Ek banda seedha aage ghusne ki koshish karta hai.", playerLine: "Oye! Line mein peeche lag!", rivalLine: "Bas do minute lagenge, side ho ja!", winnerLine: "Hostel committee ne token system laga diya. Ab line mein koi setting nahi chalegi." },
  { id: "bat", title: "THE MISSING CRICKET BAT", subtitle: "Cricket bat kisne liya?", setup: "Kal ka cricket match hai. Bat bina poochhe room se le jaaya gaya aur ab wapas bhi nahi mil raha.", playerLine: "Mera bat bina pooche kyun uthaya?", rivalLine: "Bas practice ke liye liya tha, itna drama kyun?", winnerLine: "Bat wapas mil gaya. Dono ne decide kiya ki agli baar cheezein pooch kar lenge." },
];

function getStoryEnding(storyId, winnerSide, winnerName, loserName) {
  const playerWon = winnerSide === "PLAYER";
  const winner = winnerName;
  const loser = loserName;
  const endings = {
    paratha: playerWon
      ? { title: `${winner.toUpperCase()} GETS THE LAST PARATHA!`, scene: `${winner} finally gets the last paratha. But seeing ${loser} standing there hungry, ${winner} breaks it in half. The whole mess erupts in cheers, and the two rivals sit together for dinner.`, winnerLine: `“Aaj paratha bhi mera, aur treat bhi meri taraf se!”`, loserLine: `“Respect bhai. Agli baar chai meri taraf se.”` }
      : { title: `${winner.toUpperCase()} WINS THE MESS BATTLE!`, scene: `${winner} claims the last paratha, then surprises everyone by sharing it with ${loser}. The argument ends, the mess crowd cheers, and the two rivals become dinner buddies.`, winnerLine: `“Jeet meri hui, par paratha share karenge!”`, loserLine: `“Theek hai Ustaad, aadha paratha aur full respect.”` },
    noise: playerWon
      ? { title: `${winner.toUpperCase()} SAVES THE NIGHT!`, scene: `${winner} wins the showdown and turns the music down just enough for everyone to sleep. ${loser} brings chai as a peace offering. By midnight, the corridor is calm and both rivals are laughing together.`, winnerLine: `“Ab music bhi sahi volume par, aur dosti bhi full volume par!”`, loserLine: `“Kal se headphones pakka. Chai pe dosti?”` }
      : { title: `${winner.toUpperCase()} OWNS THE NIGHT!`, scene: `${winner} wins and picks the hostel playlist for the night. ${loser} agrees to keep the volume reasonable before exams. The warden lets them host a small corridor music night at the weekend.`, winnerLine: `“Playlist meri, volume sabki permission se!”`, loserLine: `“Deal! Weekend par main snacks launga.”` },
    bathroom: playerWon
      ? { title: `${winner.toUpperCase()} FIXES THE QUEUE!`, scene: `${winner} wins the dispute and convinces everyone to start a fair token system. ${loser} volunteers to make the first token board. The morning rush finally becomes peaceful.`, winnerLine: `“Ab sabko turn milega. Hostel mein system bhi hoga!”`, loserLine: `“Maan gaya. Kal se token duty meri.”` }
      : { title: `${winner.toUpperCase()} TAKES THE FIRST TURN!`, scene: `${winner} wins the first bathroom slot, but uses the moment to introduce a fair token system with ${loser}. Everyone gets their turn and the corridor celebrates the end of the daily queue chaos.`, winnerLine: `“Jeet ke saath solution bhi. Token system zindabad!”`, loserLine: `“Good idea bhai. Ab late hone ka excuse nahi.”` },
    bat: playerWon
      ? { title: `${winner.toUpperCase()} GETS THE BAT BACK!`, scene: `${winner} wins the showdown and gets the cricket bat back. ${loser} apologises and offers to open the next match. By evening, both rivals are on the same team, ready to win the hostel tournament.`, winnerLine: `“Bat wapas, team ready. Ab trophy bhi apni!”`, loserLine: `“Sorry bhai. Aaj se bat lene se pehle permission.”` }
      : { title: `${winner.toUpperCase()} LEADS THE TEAM!`, scene: `${winner} wins and returns the cricket bat safely. ${loser} accepts the apology, and the two rivals decide to play on the same team in the hostel tournament. The rivalry turns into a winning partnership.`, winnerLine: `“Rivalry khatam. Ab tournament jeetenge!”`, loserLine: `“Done! Is baar opening partnership apni.”` },
  };
  return endings[storyId] || { title: `${winner.toUpperCase()} WINS THE HOSTEL SHOWDOWN!`, scene: `${winner} celebrates the victory while ${loser} accepts the result. The hostel crowd cheers as both rivals put the argument behind them and make peace.`, winnerLine: `“Aaj ki jeet yaad rahegi!”`, loserLine: `“Well played. Dosti bani rahe.”` };
}

function getPlayerLossEnding(storyId, playerName, rivalName) {
  const endings = {
    paratha: {
      scene: `${rivalName} wins the mess showdown and gets the last paratha. ${playerName} watches the hostel crowd celebrate, feeling disappointed after coming so close. The mess closes for the night, and ${playerName} quietly promises to come back stronger in the next hostel challenge.`,
      playerLine: `“Aaj meri baari nahi thi... agli baar main haar nahi maanunga.”`,
      rivalLine: `“Match jeetna alag baat hai. Agli baar phir takkar hogi, dost.”`,
    },
    noise: {
      scene: `${rivalName} wins the corridor showdown and takes charge of the late-night music. ${playerName} sits on the hostel steps, upset by the loss. The music fades as the night gets quiet, and ${playerName} decides that this defeat will become motivation for the rematch.`,
      playerLine: `“Aaj raat meri nahi thi... next time comeback pakka.”`,
      rivalLine: `“Headphones laga le, champion-in-waiting. Rematch kabhi bhi!”`,
    },
    bathroom: {
      scene: `${rivalName} wins the bathroom-queue challenge and gets the first turn. ${playerName} steps aside as the hostel crowd cheers. It is a tough defeat, but ${playerName} accepts the result, takes a breath, and vows to return better prepared.`,
      playerLine: `“Galti meri thi. Agli baar poori taiyaari ke saath aaunga.”`,
      rivalLine: `“Haar se seekh le. Agli baar phir face-off karenge.”`,
    },
    bat: {
      scene: `${rivalName} wins the missing-bat showdown and walks away with the hostel crowd behind them. ${playerName} looks at the empty practice ground, disappointed that the match slipped away. The cricket lights switch off, but ${playerName} promises that this is not the end of the rivalry.`,
      playerLine: `“Aaj bat bhi gaya, match bhi... par comeback baaki hai.”`,
      rivalLine: `“Practice karte rehna. Agla match aur tough hoga!”`,
    },
  };
  return endings[storyId] || {
    scene: `${rivalName} wins the hostel showdown. ${playerName} is disappointed and walks away from the cheering crowd, but knows one defeat does not end the story. A rematch is waiting, and this time ${playerName} will be ready.`,
    playerLine: `“I lost today, but this is not my last fight.”`,
    rivalLine: `“Good fight. I will be ready for your comeback.”`,
  };
}

function CharacterPortrait({ character, className = "" }) {
  return (
    <div className={`fighter-portrait-wrap ${className}`} style={{ "--fighter-color": character.color }}>
      <img className="fighter-portrait" src={CHARACTER_PORTRAITS[character.id]} alt={`${character.name} character artwork`} />
    </div>
  );
}

function StatBar({ label, value, max = 100, color = "#ffd166" }) {
  const percentage = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="stat-row">
      <span>{label}</span><div className="stat-track"><i style={{ width: `${percentage}%`, background: color }} /></div><b>{value}</b>
    </div>
  );
}

function CharacterCard({ character, selected, onClick, role }) {
  return (
    <button type="button" className={`character-card ${selected ? "selected" : ""}`} onClick={onClick} aria-pressed={selected}>
      <CharacterPortrait character={character} />
      <strong>{character.name}</strong>
      <small>{character.description}</small>
      <span className="card-role">{role || "HOSTEL FIGHTER"}</span>
      {selected && <span className="selected-tag">✓ SELECTED</span>}
    </button>
  );
}

export default function App() {
  const [screen, setScreen] = useState("menu");
  const [selected, setSelected] = useState("golu");
  const [opponentId, setOpponentId] = useState("chhotu");
  const [opponentMode, setOpponentMode] = useState("manual");
  const [difficulty, setDifficulty] = useState("medium");
  const [matchResult, setMatchResult] = useState(null);
  const [story, setStory] = useState(STORY_SCENARIOS[0]);
  const [gameKey, setGameKey] = useState(0);
  const [audio, setAudio] = useState(getAudioSettings);
  const [cutsceneBeat, setCutsceneBeat] = useState(0);
  const character = CHARACTER_LIST.find((c) => c.id === selected) || CHARACTER_LIST[0];
  const opponent = CHARACTER_LIST.find((c) => c.id === opponentId) || CHARACTER_LIST[1];

  useEffect(() => {
    if (screen !== "intro") return;
    setCutsceneBeat(0);
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const beat = Math.min(5, Math.floor((Date.now() - startedAt) / 4000));
      setCutsceneBeat(beat);
      if (beat >= 5) window.clearInterval(timer);
    }, 150);
    return () => window.clearInterval(timer);
  }, [screen, story]);

  useEffect(() => {
    setMuted(audio.muted);
    setVolume(audio.volume);
  }, [audio]);

  const handleMatchEnd = useCallback((result) => {
    setMatchResult(result);
    setScreen("ending");
  }, []);

  function changeAudio(patch) {
    unlockAudio();
    setAudio((current) => ({ ...current, ...patch }));
  }

  function backToMenu() {
    setMatchResult(null);
    setScreen("menu");
  }

  function continueToOpponent() {
    const defaultOpponent = CHARACTER_LIST.find((c) => c.id !== selected)?.id || selected;
    setOpponentId(defaultOpponent);
    setOpponentMode("manual");
    setScreen("opponent");
  }

  function chooseRandomOpponent() {
    const eligible = RANDOM_OPPONENTS.filter((id) => id !== selected);
    const next = eligible[Math.floor(Math.random() * eligible.length)];
    setOpponentId(next);
    setOpponentMode("random");
  }

  function chooseMirrorMatch() {
    setOpponentId(selected);
    setOpponentMode("mirror");
  }

  function startGame() {
    unlockAudio();
    setMatchResult(null);
    const nextStory = STORY_SCENARIOS[Math.floor(Math.random() * STORY_SCENARIOS.length)];
    setStory(nextStory);
    setScreen("intro");
  }

  function beginFight() {
    setMatchResult(null);
    setGameKey((key) => key + 1);
    setScreen("fight");
  }

  function restartGame() {
    setMatchResult(null);
    setGameKey((key) => key + 1);
  }

  useEffect(() => {
    const onEnter = (event) => {
      if (event.key !== "Enter" || event.repeat) return;
      if (event.target instanceof HTMLElement && event.target.closest("button, input, textarea, select")) return;
      if (screen === "menu") setScreen("select");
      else if (screen === "select") continueToOpponent();
      else if (screen === "opponent") startGame();
      else if (screen === "intro") beginFight();
      else if (screen === "ending") startGame();
      else if (screen === "settings" || screen === "guide") backToMenu();
    };
    window.addEventListener("keydown", onEnter);
    return () => window.removeEventListener("keydown", onEnter);
  }, [screen, selected, opponentId, story]);

  return (
    <main className="app">
      {screen !== "fight" && (
        <header className="game-header">
          <div className="eyebrow">THE ULTIMATE HOSTEL SHOWDOWN</div>
          <h1>HOSTEL BAWAL</h1>
          <p className="subtitle">Choose your fighter. Defend your corridor.</p>
        </header>
      )}

      {screen === "menu" && (
        <section className="menu-screen">
          <div className="menu-art" aria-hidden="true">
            <div className="menu-sun" />
            <div className="menu-fighter fighter-one">G</div><div className="menu-vs">VS</div><div className="menu-fighter fighter-two">B</div>
            <div className="menu-floor" />
          </div>
          <div className="menu-copy">
            <span className="menu-kicker">PIXEL ART · ARCADE FIGHTER</span>
            <h2>HOSTEL LIFE.<br /><em>HOSTEL FIGHTS.</em></h2>
            <p>Mess ke parathe se lekar corridor ki rivalry tak — apna fighter chuno aur hisaab barabar karo.</p>
            <div className="menu-actions">
              <button className="primary-button" onClick={() => setScreen("select")}>▶ PLAY GAME</button>
              <button className="secondary-button" onClick={() => setScreen("settings")}>⚙ SETTINGS</button>
              <button className="secondary-button" onClick={() => setScreen("guide")}>▤ HOW TO PLAY</button>
            </div>
          </div>
          <div className="menu-footer"><span>BEST OF 3</span><span>5 UNIQUE FIGHTERS</span><span>ONE HOSTEL. ZERO PEACE.</span></div>
        </section>
      )}

      {screen === "settings" && (
        <section className="page-panel">
          <div className="page-heading"><span className="menu-kicker">MAKE IT YOURS</span><h2>SETTINGS</h2></div>
          <div className="setting-row"><div><h3>Game sound</h3><p>Music and fighting sound effects</p></div><button className={`toggle-button ${!audio.muted ? "enabled" : ""}`} onClick={() => changeAudio({ muted: !audio.muted })}>{audio.muted ? "SOUND OFF" : "SOUND ON"}</button></div>
          <div className="setting-row"><div><h3>Master volume</h3><p>Adjust overall game volume</p></div><div className="volume-setting"><strong>{Math.round(audio.volume * 100)}%</strong><input aria-label="Master volume" type="range" min="0" max="1" step="0.05" value={audio.volume} onChange={(e) => changeAudio({ volume: Number(e.target.value) })} /></div></div>
          <div className="setting-row control-layout-setting"><div><h3>Street Fighter controls</h3><p>Movement: A / D · Jump: W · Crouch: S</p><p>Punches: U / I / O · Kicks: J / K / L</p><p>Special: Q · Block: Space · Interact / throw: E · Pause: Esc</p></div><span className="phase-label">KEYBOARD</span></div>
          <div className="setting-row difficulty-setting"><div><h3>AI difficulty</h3><p>Choose how challenging your opponent should be.</p></div><div className="difficulty-options" role="group" aria-label="AI difficulty">{["easy", "medium", "hard"].map((level) => <button key={level} type="button" className={`mode-button ${difficulty === level ? "active" : ""}`} onClick={() => setDifficulty(level)} aria-pressed={difficulty === level}>{level.toUpperCase()}</button>)}</div></div>
          <p className="settings-note">Audio browser ke first click ke baad activate hota hai. AI difficulty kisi bhi match se pehle change kar sakte ho.</p>
          <button className="secondary-button back-button" onClick={backToMenu}>← BACK TO MENU</button>
        </section>
      )}

      {screen === "guide" && (
        <section className="page-panel guide-panel">
          <div className="page-heading"><span className="menu-kicker">NEW PLAYER?</span><h2>HOW TO PLAY</h2><p>Learn the controls before entering the corridor.</p></div>
          <div className="guide-grid">
            <article className="guide-card"><span className="guide-icon">↔</span><h3>Movement</h3><p><kbd>A</kbd> / <kbd>D</kbd> Move left and right</p><p><kbd>W</kbd> Jump · <kbd>S</kbd> Crouch</p></article>
            <article className="guide-card"><span className="guide-icon">🥊</span><h3>Punches & Kicks</h3><p><kbd>U</kbd> Light · <kbd>I</kbd> Medium · <kbd>O</kbd> Heavy Punch</p><p><kbd>J</kbd> Light · <kbd>K</kbd> Medium · <kbd>L</kbd> Heavy Kick</p></article>
            <article className="guide-card"><span className="guide-icon">🛡</span><h3>Defense & Specials</h3><p><kbd>Space</kbd> Hold to block · <kbd>Q</kbd> Character special</p><p><kbd>Esc</kbd> Pause · <kbd>Enter</kbd> Resume / confirm.</p></article>
            <article className="guide-card"><span className="guide-icon">🩴</span><h3>Weapons & pickups</h3><p><kbd>E</kbd> Interact / throw equipped chappal. Nearby weapons and floor pickups are collected automatically.</p><p>Mess paratha, energy drink and Maggi boosts can turn the round around.</p></article>
          </div>
          <div className="guide-tip"><strong>Match rules</strong><p>First to win 2 rounds wins the match. Each round lasts 90 seconds. Watch out for the Warden!</p></div>
          <button className="secondary-button back-button" onClick={backToMenu}>← BACK TO MENU</button>
        </section>
      )}

      {screen === "select" && (
        <section className="page-panel selection-page">
          <div className="page-heading"><span className="menu-kicker">STEP 1 · YOUR FIGHTER</span><h2>CHOOSE YOUR FIGHTER</h2><p>Pick the hostel legend whose fighting style suits you.</p></div>
          <div className="character-select-layout">
            <div className="character-list">
              {CHARACTER_LIST.map((c) => <CharacterCard key={c.id} character={c} selected={selected === c.id} onClick={() => setSelected(c.id)} />)}
            </div>
            <aside className="character-detail">
              <div className="detail-art"><CharacterPortrait character={character} /></div>
              <div className="detail-copy"><span className="menu-kicker">FIGHTER PROFILE</span><h3>{character.name}</h3><p>{character.description}</p>
                <div className="detail-stats">
                  <StatBar label="HEALTH" value={character.hp} max={120} color="#62c98a" />
                  <StatBar label="SPEED" value={character.speed} max={320} color="#65b8ff" />
                  <StatBar label="POWER" value={character.strength} max={32} color="#ff9b61" />
                  <StatBar label="JUMP" value={character.jump} max={800} color="#c29aff" />
                </div>
                <div className="special-description"><strong>SPECIAL MOVE</strong><span>{({ golu: "Ground Stomp", lamboo: "Long-Range Slap", chhotu: "Quick Dash", pappu: "Rapid Attack Mode", bunty: "Defensive Shield" })[character.id]}</span></div>
              </div>
            </aside>
          </div>
          <div className="selection-bottom"><p>Your fighter: <strong>{character.name}</strong></p><div><button className="secondary-button" onClick={backToMenu}>BACK</button><button className="primary-button" onClick={continueToOpponent}>CHOOSE OPPONENT →</button></div></div>
        </section>
      )}

      {screen === "opponent" && (
        <section className="page-panel selection-page opponent-page">
          <div className="page-heading"><span className="menu-kicker">STEP 2 · YOUR RIVAL</span><h2>CHOOSE YOUR OPPONENT</h2><p>Pick a rival, let fate decide, or challenge your own mirror. AI difficulty: <strong>{difficulty.toUpperCase()}</strong> (change in Settings).</p></div>
          <div className="versus-preview">
            <div className="versus-side"><span>YOU</span><CharacterPortrait character={character} /><strong>{character.name}</strong></div>
            <div className="versus-mark">VS</div>
            <div className="versus-side"><span>{opponentMode === "random" ? "RANDOM RIVAL" : opponentMode === "mirror" ? "MIRROR MATCH" : "OPPONENT"}</span><CharacterPortrait character={opponent} /><strong>{opponent.name}</strong></div>
          </div>
          <div className="opponent-actions">
            <button className={`mode-button ${opponentMode === "random" ? "active" : ""}`} onClick={chooseRandomOpponent}>🎲 RANDOM OPPONENT</button>
            <button className={`mode-button ${opponentMode === "mirror" ? "active" : ""}`} onClick={chooseMirrorMatch}>🪞 MIRROR MATCH</button>
          </div>
          <div className="opponent-heading"><h3>OR SELECT A RIVAL</h3><span>Random mode never selects your own character.</span></div>
          <div className="character-list opponent-list">
            {CHARACTER_LIST.filter((c) => c.id !== selected).map((c) => <CharacterCard key={c.id} character={c} selected={opponentMode === "manual" && opponentId === c.id} onClick={() => { setOpponentId(c.id); setOpponentMode("manual"); }} role="AI OPPONENT" />)}
          </div>
          <div className="selection-bottom"><p>Matchup: <strong>{character.name}</strong> vs <strong>{opponent.name}</strong></p><div><button className="secondary-button" onClick={() => setScreen("select")}>← BACK</button><button className="primary-button" onClick={startGame}>START FIGHT →</button></div></div>
        </section>
      )}

      {screen === "intro" && (
        <section className={`story-screen intro-screen cinematic-intro scenario-${story.id}`}>
          <div className="cinematic-topline"><span>HOSTEL BAWAL ORIGINAL</span><span>CHAPTER 0{STORY_SCENARIOS.findIndex((item) => item.id === story.id) + 1}</span></div>
          <div className="cinematic-backdrop" aria-hidden="true"><i/><i/><i/><div className="cinematic-hall-sign">HOSTEL BLOCK · CORRIDOR</div></div>
          <div className={`cutscene-sequence beat-${cutsceneBeat}`}>
            <div className="cinematic-title"><span>{story.subtitle} · CINEMATIC STORY</span><h2>{story.title}</h2></div>
            <div className="cutscene-shot-label">{["THE HOSTEL · EARLIER THAT EVENING", "THE INCIDENT BEGINS", "NO ONE IS BACKING DOWN", "THE CHALLENGE IS ACCEPTED", "THE RIVALS FACE OFF", "READY FOR THE SHOWDOWN"][cutsceneBeat]}</div>
          <div className="cinematic-stage">
            <div className="cinematic-floor" />
            <div className="cinematic-fighter cinematic-player">
              <div className="cinematic-dialogue dialogue-player">“{story.playerLine}”</div>
              <CharacterPortrait character={character}/><strong>{character.name}</strong><small>CHALLENGER</small>
            </div>
            <div className="cinematic-impact">VS</div>
            <div className="cinematic-fighter cinematic-rival">
              <div className="cinematic-dialogue dialogue-rival">“{story.rivalLine}”</div>
              <CharacterPortrait character={opponent}/><strong>{opponent.name}</strong><small>RIVAL</small>
            </div>
            <div className="cinematic-flash" />
          </div>
          <div className="cutscene-subtitle" key={`${story.id}-${cutsceneBeat}`}>
            <span>{["NARRATOR", character.name.toUpperCase(), opponent.name.toUpperCase(), "NARRATOR", "BOTH FIGHTERS", "HOSTEL BAWAL"][cutsceneBeat]}</span>
            <p>{[story.setup, `“${story.playerLine}”`, `“${story.rivalLine}”`, "Baat ab sirf lafzon se nahi sulajhne wali...", "Apni jagah lo. Hostel corridor mein faisla hoga!", "ROUND ONE · FIGHT!"][cutsceneBeat]}</p>
          </div>
          </div>
          <div className="story-actions"><button className="secondary-button" onClick={backToMenu}>MAIN MENU</button>{cutsceneBeat < 5 ? <button type="button" className="secondary-button skip-cutscene-button" onClick={beginFight}>SKIP CUTSCENE »</button> : <button type="button" className="primary-button" onClick={beginFight}>FIGHT! →</button>}</div>
        </section>
      )}

      {screen === "fight" && (
        <>
          <div className="fight-topbar"><div><span className="menu-kicker">HOSTEL CORRIDOR ARENA</span><h2>FIGHT NIGHT</h2></div><button className="secondary-button" onClick={backToMenu}>MAIN MENU</button></div>
          <section className="arena-section">
            <div className="arena-heading"><div><h2>Hostel Corridor Arena</h2><p>{character.name} vs {opponent.name} · Best of 3 · 90-second rounds</p></div><span className="phase-label">ARCADE MODE</span></div>
            <div className="game-shell">
              <GameCanvas key={gameKey} characterId={selected} botCharacterId={opponentId} onMatchEnd={handleMatchEnd} difficulty={difficulty} />

            </div>
            <div className="controls"><span><kbd>A</kbd>/<kbd>D</kbd> Move</span><span><kbd>W</kbd> Jump · <kbd>S</kbd> Crouch</span><span><kbd>U</kbd>/<kbd>I</kbd>/<kbd>O</kbd> Punch</span><span><kbd>J</kbd>/<kbd>K</kbd>/<kbd>L</kbd> Kick</span><span><kbd>Q</kbd> Special</span><span><kbd>Space</kbd> Block</span><span><kbd>E</kbd> Interact</span><span><kbd>Esc</kbd> Pause</span></div>
          </section>
        </>
      )}
      {screen === "ending" && matchResult && (() => {
        const playerWon = matchResult.winnerSide === "PLAYER";
        const winnerCharacter = playerWon ? character : opponent;
        const loserCharacter = playerWon ? opponent : character;
        const victoryEnding = playerWon
          ? getStoryEnding(story.id, matchResult.winnerSide, winnerCharacter.name, loserCharacter.name)
          : getPlayerLossEnding(story.id, character.name, opponent.name);
        return (
          <section className={`story-ending-screen ${playerWon ? "player-victory" : "player-defeat"}`}>
            {playerWon && <div className="ending-confetti" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>}
            <div className="ending-topline"><span>HOSTEL BAWAL · FINAL CHAPTER</span><span>STORY COMPLETE</span></div>
            <div className="ending-heading"><span className="ending-kicker">{playerWon ? "A HEROIC HOSTEL MOMENT" : "THE RIVAL TAKES THE CROWN"}</span><h1>{playerWon ? victoryEnding.title : "YOU LOST"}</h1><p>{playerWon ? "FINAL SCORE" : "FINAL SCORE · BETTER LUCK NEXT TIME"} · {matchResult.playerWins} - {matchResult.botWins}</p></div>
            <div className="ending-winner-stage">
              <div className="ending-character winner-character"><span className="winner-ribbon">★ MATCH WINNER ★</span><CharacterPortrait character={winnerCharacter}/><strong>{winnerCharacter.name}</strong><small>THE CHAMPION</small></div>
              <div className="ending-victory-mark">{playerWon ? "🏆" : "💔"}</div>
              <div className="ending-character loser-character"><span className="loser-ribbon">{playerWon ? "RESPECTED RIVAL" : "YOUR FIGHTER"}</span><CharacterPortrait character={loserCharacter}/><strong>{loserCharacter.name}</strong><small>{playerWon ? "GOOD FIGHT" : "DEFEATED · COMEBACK SOON"}</small></div>
            </div>
            <div className="ending-story-card"><span>{playerWon ? "THE HAPPY ENDING" : "A SAD NIGHT · YOUR STORY CONTINUES"}</span><p>{victoryEnding.scene}</p>{playerWon ? <><blockquote>{winnerCharacter.name}: “{victoryEnding.winnerLine}”</blockquote><blockquote>{loserCharacter.name}: “{victoryEnding.loserLine}”</blockquote></> : <><blockquote>{character.name}: “{victoryEnding.playerLine}”</blockquote><blockquote>{opponent.name}: “{victoryEnding.rivalLine}”</blockquote></>}</div>
            <div className="ending-final-note">{playerWon ? "THE FIGHT IS OVER. THE HOSTEL LEGEND LIVES ON." : "ONE DEFEAT DOES NOT END THE STORY. YOUR COMEBACK AWAITS."}</div>
            <div className="result-actions ending-actions"><button className="action-button rematch" onClick={startGame}>NEW STORY + REMATCH</button><button className="action-button change" onClick={() => { setMatchResult(null); setScreen("select"); }}>CHANGE CHARACTER</button><button className="action-button" onClick={backToMenu}>MAIN MENU</button></div>
          </section>
        );
      })()}

      <footer>HOSTEL BAWAL · Built for friendly corridor rivalries</footer>
    </main>
  );
}
