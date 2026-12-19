if (!customElements.get("ui-countdown")) {
  class Countdown extends HTMLElement {
    connectedCallback() {
      this.end = this.getEnd();
      this.units = Object.fromEntries([...this.querySelectorAll("[data-unit]")].map((unit) => [unit.dataset.unit, unit]));

      if (this.tick()) {
        this.timer = setInterval(() => this.tick() || clearInterval(this.timer), 1000);
      }
    }

    disconnectedCallback() {
      clearInterval(this.timer);
    }

    getEnd() {
      const [, year, month, day, hours = 23, minutes = 59] =
        this.dataset.end.match(/^\s*(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/) ?? [];

      return year ? new Date(year, month - 1, day, hours, minutes).getTime() : new Date().setHours(24, 0, 0, 0);
    }

    tick() {
      const left = Math.max(0, Math.floor((this.end - Date.now()) / 1000));
      const values = {
        days: Math.floor(left / 86400),
        hours: Math.floor(left / 3600) % 24,
        minutes: Math.floor(left / 60) % 60,
        seconds: left % 60,
      };

      for (const [name, value] of Object.entries(values)) {
        this.units[name].textContent = String(value).padStart(2, "0");
      }

      this.hidden = left === 0 && this.hasAttribute("data-hide-when-finished");

      return left > 0;
    }
  }

  customElements.define("ui-countdown", Countdown);
}
