if (!customElements.get("yc-image-comparison")) {
  class ImageComparison extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector("input[type='range']");
      this.input?.addEventListener("input", () => this.style.setProperty("--position", `${this.input.value}%`));
    }
  }

  customElements.define("yc-image-comparison", ImageComparison);
}
