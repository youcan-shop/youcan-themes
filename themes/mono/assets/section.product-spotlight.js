if (!customElements.get("ui-product-spotlight")) {
  class ProductSpotlight extends HTMLElement {
    connectedCallback() {
      this.list = this.querySelector(".list");
      this.items = [...(this.list?.children ?? [])];
      this.previous = this.querySelector(".previous");
      this.next = this.querySelector(".next");

      if (!this.items.length) return;

      this.previous?.addEventListener("click", () => this.goTo(this.index - 1));
      this.next?.addEventListener("click", () => this.goTo(this.index + 1));
      this.list.addEventListener("scroll", () => this.update(), { passive: true });
      this.goTo(Math.floor((this.items.length - 1) / 2), "instant");
      this.update();
    }

    offset(item) {
      const list = this.list.getBoundingClientRect();
      const box = item.getBoundingClientRect();

      return box.left + box.width / 2 - (list.left + list.width / 2);
    }

    goTo(index, behavior = "smooth") {
      const item = this.items[index];

      if (item) this.list.scrollBy({ left: this.offset(item), behavior });
    }

    update() {
      const distances = this.items.map((item) => Math.abs(this.offset(item)));

      this.index = distances.indexOf(Math.min(...distances));
      this.items.forEach((item, index) => item.toggleAttribute("data-active", index === this.index));

      if (this.previous) this.previous.disabled = this.index === 0;
      if (this.next) this.next.disabled = this.index === this.items.length - 1;
    }
  }

  customElements.define("ui-product-spotlight", ProductSpotlight);
}
