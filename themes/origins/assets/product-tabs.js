if (!customElements.get("yc-product-tabs")) {
  class ProductTabs extends HTMLElement {
    connectedCallback() {
      this.tabs = [...this.querySelectorAll("[role='tab']")];
      this.panels = [...this.querySelectorAll("[role='tabpanel']")];

      this.tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => this.select(index));
        tab.addEventListener("keydown", (event) => this.onKeydown(event, index));
      });
    }

    onKeydown(event, index) {
      const forward = getComputedStyle(this).direction === "rtl" ? "ArrowLeft" : "ArrowRight";

      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;

      event.preventDefault();
      const next = (index + (event.key === forward ? 1 : -1) + this.tabs.length) % this.tabs.length;

      this.select(next);
      this.tabs[next].focus();
    }

    select(index) {
      this.tabs.forEach((tab, i) => {
        tab.setAttribute("aria-selected", i === index);
        tab.tabIndex = i === index ? 0 : -1;
      });
      this.panels.forEach((panel, i) => (panel.hidden = i !== index));
    }
  }

  customElements.define("yc-product-tabs", ProductTabs);
}
