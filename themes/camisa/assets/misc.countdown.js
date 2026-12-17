if (!customElements.get("ui-countdown")) {
  class Countdown extends HTMLElement {
    connectedCallback() {
      this.end = new Date(this.getAttribute("end")).getTime();
      if (Number.isNaN(this.end)) return;

      this.units = {
        days: this.querySelector('[data-unit="days"]'),
        hours: this.querySelector('[data-unit="hours"]'),
        minutes: this.querySelector('[data-unit="minutes"]'),
        seconds: this.querySelector('[data-unit="seconds"]'),
      };

      this.tick();
      this.timer = setInterval(() => this.tick(), 1000);
    }

    disconnectedCallback() {
      clearInterval(this.timer);
    }

    tick() {
      const left = Math.max(0, this.end - Date.now());
      const values = {
        days: Math.floor(left / 86400000),
        hours: Math.floor(left / 3600000) % 24,
        minutes: Math.floor(left / 60000) % 60,
        seconds: Math.floor(left / 1000) % 60,
      };

      Object.entries(this.units).forEach(([unit, node]) => {
        if (node) node.textContent = String(values[unit]).padStart(2, "0");
      });

      if (left === 0) {
        clearInterval(this.timer);
        this.setAttribute("data-ended", "");
      }
    }
  }

  customElements.define("ui-countdown", Countdown);
}
