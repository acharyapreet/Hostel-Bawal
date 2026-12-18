const CONTROL_LAYOUT = {
  left: ["a", "arrowleft"],
  right: ["d", "arrowright"],
  jump: ["w", "arrowup"],
  crouch: ["s", "arrowdown"],
  punchLight: ["u"],
  punchMedium: ["i"],
  punchHeavy: ["o"],
  kickLight: ["j"],
  kickMedium: ["k"],
  kickHeavy: ["l"],
  special: ["q"],
  block: [" "],
  pause: ["escape"],
  confirm: ["enter"],
};

const BUFFER_WINDOW = 0.14;

export class InputController {
  constructor() {
    this.keys = new Set();
    this.previousActions = new Set();
    this.buffers = new Map();
    this.layout = CONTROL_LAYOUT;

    this.handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) {
        event.preventDefault();
      }
      if (!this.keys.has(key)) {
        this.keys.add(key);
        for (const [action, binding] of Object.entries(this.layout)) {
          if (binding.includes(key)) {
            this.buffers.set(action, BUFFER_WINDOW);
          }
        }
      }
    };

    this.handleKeyUp = (event) => {
      this.keys.delete(event.key.toLowerCase());
    };

    this.handleBlur = () => {
      this.keys.clear();
      this.previousActions.clear();
      this.buffers.clear();
    };

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }

  isDown(action) {
    const binding = this.layout[action];
    if (!binding) return this.keys.has(action.toLowerCase());
    if (Array.isArray(binding)) {
      return binding.some((key) => this.keys.has(key));
    }
    return this.keys.has(binding.toLowerCase());
  }

  justPressed(action) {
    const down = this.isDown(action);
    const wasDown = this.previousActions.has(action);
    if (down) this.previousActions.add(action);
    else this.previousActions.delete(action);
    return down && !wasDown;
  }

  hasBuffered(action) {
    return (this.buffers.get(action) ?? 0) > 0;
  }

  consumeBuffered(action) {
    if ((this.buffers.get(action) ?? 0) > 0) {
      this.buffers.delete(action);
      return true;
    }
    return false;
  }

  update(deltaTime) {
    for (const [action, timeLeft] of this.buffers.entries()) {
      const next = timeLeft - deltaTime;
      if (next <= 0) this.buffers.delete(action);
      else this.buffers.set(action, next);
    }
  }

  clearAll() {
    this.keys.clear();
    this.previousActions.clear();
    this.buffers.clear();
  }

  destroy() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.clearAll();
  }
}
