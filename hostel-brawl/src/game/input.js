const CONTROL_LAYOUTS = {
  streetfighter: {
    left: ["a"], right: ["d"], jump: ["w"], crouch: ["s"],
    lightPunch: ["u"], mediumPunch: ["i"], heavyPunch: ["o"],
    lightKick: ["j"], mediumKick: ["k"], heavyKick: ["l"],
    special: ["q"], block: [" "], interact: ["e"], pause: ["escape"],
  },
};

export class InputController {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.layout = CONTROL_LAYOUTS.streetfighter;
    this.handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
      if (!this.keys.has(key)) this.pressed.add(key);
      this.keys.add(key);
    };
    this.handleKeyUp = (event) => this.keys.delete(event.key.toLowerCase());
    this.handleBlur = () => { this.keys.clear(); this.pressed.clear(); };
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }
  isDown(action) {
    const keys = this.layout[action] || [action.toLowerCase()];
    return keys.some((key) => this.keys.has(key));
  }
  wasPressed(action) {
    const keys = this.layout[action] || [action.toLowerCase()];
    return keys.some((key) => this.pressed.has(key));
  }
  endFrame() { this.pressed.clear(); }
  destroy() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.keys.clear(); this.pressed.clear();
  }
}
