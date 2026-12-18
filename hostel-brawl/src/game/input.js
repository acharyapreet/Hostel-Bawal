const CONTROLS = {
  left: ["a"], right: ["d"], jump: ["w"], crouch: ["s"],
  punchLight: ["u"], punchMedium: ["i"], punchHeavy: ["o"],
  kickLight: ["j"], kickMedium: ["k"], kickHeavy: ["l"],
  special: ["q"], block: [" "], interact: ["e"], pause: ["escape"], confirm: ["enter"],
  // Compatibility aliases for existing movement / UI code.
  attack: ["u", "i", "o"], throw: ["e"],
};

export class InputController {
  constructor() {
    this.keys = new Set();
    this.handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if ([" ", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)) event.preventDefault();
      this.keys.add(key);
    };
    this.handleKeyUp = (event) => this.keys.delete(event.key.toLowerCase());
    this.handleBlur = () => this.keys.clear();
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }
  isDown(action) {
    const keys = CONTROLS[action] || [action.toLowerCase()];
    return keys.some((key) => this.keys.has(key));
  }
  clear() {
    this.keys.clear();
  }
  destroy() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.keys.clear();
  }
}
