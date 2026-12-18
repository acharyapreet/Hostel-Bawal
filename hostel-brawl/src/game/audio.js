let audioContext = null;
let masterGain = null;
let musicGain = null;
let musicTimer = null;
let musicStep = 0;
let muted = false;
let volume = 0.55;
let musicEnabled = true;

const melody = [392, 494, 587, 494, 440, 523, 659, 523, 392, 494, 587, 784, 659, 587, 494, 440];

function ensureAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioContext) {
    audioContext = new AudioCtx();
    masterGain = audioContext.createGain();
    masterGain.gain.value = muted ? 0 : volume;
    masterGain.connect(audioContext.destination);
    musicGain = audioContext.createGain();
    musicGain.gain.value = musicEnabled ? 0.16 : 0;
    musicGain.connect(masterGain);
  }
  return audioContext;
}

export function unlockAudio() {
  const ctx = ensureAudio();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume();
  if (musicEnabled) startMusic();
}

export function getAudioSettings() {
  return { muted, volume, musicEnabled };
}

export function setMuted(value) {
  muted = Boolean(value);
  if (ensureAudio()) masterGain.gain.setTargetAtTime(muted ? 0 : volume, audioContext.currentTime, 0.025);
}

export function setVolume(value) {
  volume = Math.max(0, Math.min(1, Number(value)));
  if (ensureAudio() && !muted) masterGain.gain.setTargetAtTime(volume, audioContext.currentTime, 0.025);
}

export function setMusicEnabled(value) {
  musicEnabled = Boolean(value);
  if (ensureAudio()) {
    musicGain.gain.setTargetAtTime(musicEnabled ? 0.16 : 0, audioContext.currentTime, 0.04);
    if (musicEnabled) startMusic();
    else stopMusic();
  }
}

function tone(frequency, duration, type="square", gain=0.12, endFrequency=null) {
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== "running") return;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  const now = ctx.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1,endFrequency), now + duration);
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002,gain), now + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(envelope);
  envelope.connect(masterGain);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

export function playSfx(name) {
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== "running" || muted) return;
  switch (name) {
    case "attack": tone(240,0.09,"square",0.045,150); break;
    case "heavy": tone(125,0.19,"sawtooth",0.09,55); break;
    case "hit": tone(95,0.12,"triangle",0.13,42); break;
    case "wood": tone(125,0.16,"triangle",0.15,48); tone(520,0.045,"square",0.035,260); break;
    case "metal": tone(880,0.18,"triangle",0.11,330); break;
    case "whip": tone(420,0.10,"sawtooth",0.08,90); break;
    case "hockey": tone(170,0.15,"square",0.12,65); break;
    case "slipper": tone(210,0.11,"triangle",0.12,80); break;
    case "block": tone(620,0.08,"square",0.07,280); break;
    case "jump": tone(280,0.12,"square",0.055,520); break;
    case "land": tone(85,0.10,"triangle",0.075,48); break;
    case "special": tone(330,0.24,"sawtooth",0.08,880); break;
    case "pickup": tone(520,0.09,"square",0.07,780); setTimeout(()=>tone(780,0.11,"square",0.06,1040),85); break;
    case "warden": tone(180,0.45,"sawtooth",0.08,75); break;
    case "round": tone(440,0.12,"square",0.07); setTimeout(()=>tone(587,0.16,"square",0.07),130); break;
    case "victory": [523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,0.2,"square",0.07),i*130)); break;
    case "defeat": tone(330,0.22,"triangle",0.08,220); setTimeout(()=>tone(220,0.35,"triangle",0.07,110),180); break;
    default: break;
  }
}

function playMusicNote() {
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== "running" || !musicEnabled || muted) return;
  const frequency = melody[musicStep % melody.length];
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  const now = ctx.currentTime;
  oscillator.type = "square";
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.linearRampToValueAtTime(0.10, now + 0.015);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
  oscillator.connect(envelope);
  envelope.connect(musicGain);
  oscillator.start(now);
  oscillator.stop(now + 0.19);
  musicStep++;
}

export function startMusic() {
  if (!musicEnabled || musicTimer !== null) return;
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== "running") return;
  musicTimer = window.setInterval(playMusicNote, 190);
}

export function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function destroyAudio() {
  stopMusic();
  if (audioContext) {
    audioContext.close();
    audioContext = null;
    masterGain = null;
    musicGain = null;
  }
}
