if (!customElements.get("ui-product-set")) {
  class ProductSet extends HTMLElement {
    connectedCallback() {
      this.button = this.querySelector(".add-set");
      this.button?.addEventListener("click", () => this.addAll());
    }

    async addAll() {
      const variantIds = [...this.querySelectorAll("[data-set-variant]")].map((field) => field.value);

      if (!variantIds.length) return;

      let cartData;

      this.button.toggleAttribute("data-loading", true);

      try {
        for (const productVariantId of variantIds) {
          cartData = await youcanjs.cart.addItem({ productVariantId, quantity: 1 });
        }
      } catch (error) {
        console.error(error);
        toast.show(error.message, "error");
      } finally {
        this.button.toggleAttribute("data-loading", false);
      }

      if (!cartData) return;

      publish(PUB_SUB_EVENTS.cartUpdate, { source: "product-form", cartData });

      cartData.items
        .filter((item) => variantIds.includes(item.productVariant.id))
        .forEach((item) => window.Dotshop.pixels.publish("add-to-cart", item));
    }
  }

  customElements.define("ui-product-set", ProductSet);
}
