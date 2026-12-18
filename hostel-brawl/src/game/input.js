
export class InputController {
  constructor() {
    this.keys = new Set();

    this.handleKeyDown = (event) => {
      const key = event.key.toLowerCase();

      if (["a", "d", "w"].includes(key)) {
        event.preventDefault();
      }

      this.keys.add(key);
    };

    this.handleKeyUp = (event) => {
      this.keys.delete(event.key.toLowerCase());
    };

    this.handleBlur = () => {
      this.keys.clear();
    };

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }

  isDown(key) {
    return this.keys.has(key.toLowerCase());
  }

  destroy() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);

    this.keys.clear();
  }
}
