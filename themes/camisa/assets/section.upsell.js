if (!customElements.get("ui-upsell")) {
  class Upsell extends HTMLElement {
    static observedAttributes = ["id", "order-id", "product-offers"];

    constructor() {
      super();

      this.actions = this.querySelectorAll('[ui-slot="button"][name]');
      this.products = [...this.querySelectorAll(".product")];
    }

    connectedCallback() {
      this._render();
    }

    _render() {
      this.actions.forEach((action) => {
        action.addEventListener("click", () => this.handleChoice(action));
      });

      if (this.products.length) {
        this.addEventListener("change", () => this.syncProducts());
        window.addEventListener("pageshow", () => this.syncProducts());
        this.syncProducts();
      }
    }

    syncProducts() {
      this.products.forEach((product) => {
        const option = product.querySelector("select")?.selectedOptions[0];

        if (option) {
          product.querySelector(".price").textContent = option.dataset.price;

          const compareAtPrice = product.querySelector(".compare-at-price");

          if (compareAtPrice) {
            compareAtPrice.textContent = option.dataset.compareAtPrice;
            compareAtPrice.hidden = !option.dataset.compareAtPrice;
          }
        }
      });

      this.querySelector('[ui-slot="button"][name="yes"]').disabled = this.selectedProducts.length === 0;
    }

    async handleChoice(action) {
      action.setAttribute("data-loading", true);
      this.disableActionButtons();

      const answer = action.name;

      if (answer !== "yes" && answer !== "no") return;

      const params = {
        answer,
        product_offers: this.productOffers,
        order_id: this.orderId,
        upsell_id: this.id,
      };

      try {
        await youcanjs.upsell.answer(params);

        window.location.reload();
      } catch (error) {
        window.location.href = `${Theme.routes.root}checkout/thankyou`;
      }
    }

    get upsellId() {
      return this.getAttribute("id");
    }

    get orderId() {
      return this.getAttribute("order-id");
    }

    get selectedProducts() {
      return this.products.filter((product) => product.querySelector('[type="checkbox"]')?.checked ?? true);
    }

    get productOffers() {
      if (this.products.length) {
        return Object.fromEntries(
          this.selectedProducts.map((product) => {
            const { name, value } = product.querySelector(".variant");

            return [name, value];
          }),
        );
      }

      try {
        return JSON.parse(this.getAttribute("product-offers"));
      } catch (error) {
        console.error(error);
        return {};
      }
    }

    disableActionButtons() {
      this.actions.forEach((action) => (action.disabled = true));
    }
  }

  customElements.define("ui-upsell", Upsell);
}
