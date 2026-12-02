if (!customElements.get("ui-eyes")) {
  class Eyes extends HTMLElement {
    constructor() {
      super();

      this.eyes = [...this.querySelectorAll(".eye")];
      this.frame = null;
      this.onPointerMove = this.onPointerMove.bind(this);
    }

    connectedCallback() {
      window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    }

    disconnectedCallback() {
      window.removeEventListener("pointermove", this.onPointerMove);
      cancelAnimationFrame(this.frame);
    }

    onPointerMove(event) {
      cancelAnimationFrame(this.frame);

      this.frame = requestAnimationFrame(() => {
        this.eyes.forEach((eye) => {
          const rect = eye.getBoundingClientRect();
          const angle = Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2));

          eye.style.setProperty("--look-x", Math.cos(angle).toFixed(3));
          eye.style.setProperty("--look-y", Math.sin(angle).toFixed(3));
        });
      });
    }
  }

  customElements.define("ui-eyes", Eyes);
}
