if (!customElements.get("ui-switch")) {
  class Switch extends HTMLElement {
    connectedCallback() {
      this.triggers = [...this.querySelectorAll('[ui-switch="trigger"]')];
      this.triggers.forEach((trigger) => {
        const activate = () => this.activate(trigger.dataset.index);
        trigger.addEventListener("click", activate);
        if (this.hasAttribute("hover")) {
          trigger.addEventListener("mouseenter", activate);
          trigger.addEventListener("focus", activate);
        }
      });
      this.querySelector('[ui-switch="previous"]')?.addEventListener("click", () => this.step(-1));
      this.querySelector('[ui-switch="next"]')?.addEventListener("click", () => this.step(1));
    }

    get index() {
      return Number(this.querySelector('[ui-switch="trigger"][data-active]')?.dataset.index ?? 0);
    }

    step(offset) {
      const total = new Set(this.triggers.map((trigger) => trigger.dataset.index)).size;
      this.activate(String((this.index + offset + total) % total));
    }

    activate(index) {
      this.querySelectorAll("[data-index]").forEach((element) => element.toggleAttribute("data-active", element.dataset.index === index));
    }
  }

  customElements.define("ui-switch", Switch);
}
