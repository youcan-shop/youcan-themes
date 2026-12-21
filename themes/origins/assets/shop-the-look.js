if (!customElements.get("yc-shop-the-look")) {
  class ShopTheLook extends HTMLElement {
    connectedCallback() {
      this.index = 0;
      this.hotspots = [...this.querySelectorAll(".hotspot")];
      this.products = [...this.querySelectorAll(".look-product")];

      this.hotspots.forEach((hotspot, index) => hotspot.addEventListener("click", () => this.select(index)));
      this.querySelectorAll("[data-step]").forEach((button) =>
        button.addEventListener("click", () => this.select(this.index + Number(button.dataset.step))),
      );
    }

    select(index) {
      this.index = (index + this.products.length) % this.products.length;
      this.products.forEach((product, i) => (product.hidden = i !== this.index));
      this.hotspots.forEach((hotspot, i) => hotspot.setAttribute("aria-pressed", i === this.index));
    }
  }

  customElements.define("yc-shop-the-look", ShopTheLook);
}
