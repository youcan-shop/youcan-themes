class CartBubble extends HTMLElement {
  constructor() {
    super();

    this.badge = this.querySelector("[data-cart-badge]");
    this.subTotals = this.querySelector("[data-total]");
  }

  connectedCallback() {
    this._render();
  }

  _render() {
    subscribe(PUB_SUB_EVENTS.cartUpdate, (payload) => {
      const { count, sub_total } = payload.cartData;

      this.updateCartBubble(count, sub_total);
    });
  }

  updateCartBubble(count, subtotal) {
    this.updateSubtotal(subtotal);
    this.updateCount(count);
  }

  updateSubtotal(subtotal) {
    this.subTotals.textContent = formatCurrency(subtotal);
  }

  updateCount(count) {
    this.badge.textContent = count;
    this.badge.toggleAttribute("hidden", count === 0);
  }
}

customElements.define("yc-cart-bubble", CartBubble);

class BaseCartItem extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this._render();
  }

  _render() {
    const handleQuantityChange = debounce((event) => {
      const quantityControl = event.target;
      this.handleQuantityChangeForQuantityElement(quantityControl);
    }, ON_CHANGE_DEBOUNCE_TIMER);

    this.addEventListener("change", handleQuantityChange.bind(this));

    subscribe(PUB_SUB_EVENTS.cartUpdate, (payload) => {
      const { items } = payload.cartData;
      this.handleCartUpdate(payload);

      const { regularItems, bundles } = this.partitionCartItems(items);
      this.updateCartList(regularItems, bundles);
    });
  }

  handleCartUpdate(payload) {}

  async handleQuantityChangeForQuantityElement(element) {
    const cartItemId = element.getAttribute("item");
    const productVariantId = element.getAttribute("product-variant");
    const quantity = element.getAttribute("quantity");

    if (!(cartItemId && productVariantId && quantity)) {
      return;
    }

    this.setItemIsLoading(element, true);

    try {
      const newCart = await youcanjs.cart.updateItem({
        cartItemId,
        productVariantId,
        quantity,
      });

      publish(PUB_SUB_EVENTS.cartUpdate, {
        source: "quantity-control",
        productVariantId: this.productVariantValue,
        cartData: newCart,
      });
    } catch (error) {
      console.error(error);

      publish(PUB_SUB_EVENTS.cartError, {
        source: "quantity-control",
        productVariantId: this.productVariantValue,
        error: error,
      });

      toast.show(error.message, "error");
    } finally {
      this.setItemIsLoading(element, false);
    }
  }

  updateCartList(regularItems, bundles = []) {
    const fragment = new DocumentFragment();
    const itemTemplate = this.getCartItemTemplate();
    regularItems.forEach((item) => {
      fragment.append(this.createCartItem(itemTemplate, item));
    });

    const bundleGroupTemplate = this.getCartBundleGroupTemplate();
    const bundleItemTemplate = this.getCartBundleItemTemplate();
    bundles.forEach((bundle) => {
      fragment.append(this.createBundleGroup(bundleGroupTemplate, bundleItemTemplate, bundle));
    });

    this.setIsEmpty(!regularItems.length && !bundles.length);
    this.replaceContent(fragment);
  }

  createBundleGroup(groupTemplate, itemTemplate, bundle) {
    const element = groupTemplate.content.cloneNode(true);

    element.querySelector("[data-bundle='title']").textContent = bundle.title;

    const removeElement = element.querySelector('[data-cart-item="delete-button"]');
    removeElement.setAttribute("item", bundle.items.map((i) => i.id).join(","));
    removeElement.setAttribute("product-variant", bundle.items.map((i) => i.productVariant.id).join(","));

    const totalComparePrice = bundle.items[0]?.extra_fields.bundle_compare_price ?? 0;
    const perItemComparePrice = totalComparePrice / bundle.items.length;

    const group = element.querySelector("[data-bundle='group']");
    bundle.items.forEach((bundleItem) => {
      const itemEl = itemTemplate.content.cloneNode(true);
      this.populateBundleItem(itemEl, bundleItem, perItemComparePrice);
      group.append(itemEl);
    });

    return element;
  }

  populateBundleItem(element, item, perItemComparePrice) {
    const image = element.querySelector("[data-cart-item='image']");
    const title = element.querySelector("[data-cart-item='title']");
    const variant = element.querySelector("[data-cart-item='variant']");
    const price = element.querySelector("[data-cart-item='price']");
    const comparePrice = element.querySelector("[data-cart-item='compare-price']");
    const subtotal = element.querySelector("[data-cart-item='subtotal']");

    if (image) this.updateItemImage(image, item.productVariant);
    if (title) this.updateItemTitle(title, item.productVariant.product);
    if (variant) this.updateItemVariant(variant, item.productVariant.variations);
    if (price) this.updateItemPrice(price, item.extra_fields.bundle_product_price);
    if (comparePrice) this.updateItemComparePrice(comparePrice, perItemComparePrice);
    if (subtotal) this.updateItemSubprice(subtotal, item.quantity, item.extra_fields.bundle_product_price);
  }

  getCartItemTemplate() {}

  getCartBundleGroupTemplate() {}

  getCartBundleItemTemplate() {}

  appendCartItem(fragment, cartItem) {}

  createCartItem(template, item) {
    const cartItem = template.content.cloneNode(true);
    const elements = this.getCartItemElements(cartItem);

    this.updateItemImage(elements.image, item.productVariant);
    this.updateItemTitle(elements.title, item.productVariant.product);
    this.updateItemVariant(elements.variant, item.productVariant.variations);
    this.updateItemQuantity(elements.quantity, item.quantity);
    this.updateItemPrice(elements.price, item.price);
    this.updateItemComparePrice(elements.comparePrice, item.productVariant.compare_at_price);
    this.updateItemDeleteButtonAttributes(elements.deleteButton, item.id, item.productVariant.id);

    this.additionalItemUpdates(elements, item);

    this.updateItemAttributes(
      elements.quantity,
      item.id,
      item.productVariant.id,
      item.quantity,
      item.productVariant.product.track_inventory && item.productVariant.inventory,
    );

    return cartItem;
  }

  additionalItemUpdates(elements, item) {}

  getCartItemElements(cartItem) {}

  updateItemImage(imageContainer, productVariant) {
    const img = imageContainer.querySelector("img");
    const placeholder = imageContainer.querySelector("[data-cart-item-image-placeholder]");
    const shouldShowImage = productVariant.image.url || productVariant.product.images.length > 0;

    if (shouldShowImage) {
      img.src = productVariant.image.url ?? productVariant.product.thumbnail;
      img.alt = productVariant.product.name;
      img.hidden = false;
      placeholder.hidden = true;
    } else {
      img.hidden = true;
      placeholder.hidden = false;
    }
  }

  updateItemTitle(titleElement, product) {
    titleElement.textContent = product.name;
  }

  updateItemVariant(variantElement, variations) {
    const variationKeys = Object.keys(variations);
    if (variationKeys.length === 1 && variationKeys[0] === "default") return;

    const variantFragment = this.createVariantFragment(variations);
    variantElement.removeAttribute("hidden");
    variantElement.replaceChildren(variantFragment);
  }

  createVariantFragment(variations) {
    const fragment = new DocumentFragment();
    const values = Object.values(variations);

    values.forEach((variation, index) => {
      const valueSpan = document.createElement("span");
      valueSpan.textContent = variation;
      fragment.append(valueSpan);

      if (index < values.length - 1) {
        const separatorSpan = document.createElement("span");
        separatorSpan.textContent = " / ";
        fragment.append(separatorSpan);
      }
    });

    return fragment;
  }

  updateItemQuantity(quantityElement, quantity) {
    const currentQuantity = quantityElement.querySelector("[data-current-quantity]");
    if (currentQuantity) currentQuantity.textContent = quantity;
  }

  updateItemPrice(priceElement, price) {
    if (price === 0) {
      priceElement.firstElementChild.removeAttribute("hidden");
      priceElement.lastElementChild.toggleAttribute("hidden", true);
    } else {
      priceElement.textContent = formatCurrency(price);
    }
  }

  updateItemComparePrice(comparePriceElement, comparePrice) {
    if (!comparePrice) {
      comparePriceElement.toggleAttribute("hidden", true);
      return;
    }

    comparePriceElement.removeAttribute("hidden");
    comparePriceElement.textContent = formatCurrency(comparePrice);
  }

  updateItemDeleteButtonAttributes(buttonElement, cartItemId, productVariantId) {
    buttonElement?.setAttribute("item", cartItemId);
    buttonElement?.setAttribute("product-variant", productVariantId);
  }

  setIsEmpty(isEmpty = false) {}

  updateItemAttributes(quantityElement, cartItemId, productVariantId, quantity, inventory = null) {
    quantityElement?.setAttribute("item", cartItemId);
    quantityElement?.setAttribute("product-variant", productVariantId);
    quantityElement?.setAttribute("quantity", quantity);
    if (inventory) quantityElement.setAttribute("inventory", inventory);
  }

  replaceContent(fragment) {
    this.replaceChildren(fragment);
  }

  setItemIsLoading(element, isLoading) {
    element.toggleAttribute("data-loading", isLoading);
  }

  partitionCartItems(items) {
    const regularItems = [];
    const bundleMap = new Map();

    items.forEach((item) => {
      const extra = item.extra_fields;

      if (extra?.is_bundle_item) {
        if (!bundleMap.has(extra.bundle_id)) {
          bundleMap.set(extra.bundle_id, {
            id: extra.bundle_id,
            title: extra.bundle_title,
            items: [],
          });
        }
        bundleMap.get(extra.bundle_id).items.push(item);
      } else {
        regularItems.push(item);
      }
    });

    return { regularItems, bundles: [...bundleMap.values()] };
  }
}

class CartDrawerItems extends BaseCartItem {
  constructor() {
    super();

    this.cart = this.closest("yc-drawer#cart");
    this.subTotal = this.cart.querySelector("[data-drawer-total]");
  }

  handleCartUpdate(payload) {
    const { sub_total } = payload.cartData;

    if (payload.source === "product-form") {
      payload.skipCart ? (window.location.href = Theme.routes.cart_url) : this.cart.open();
    }

    if (payload.source === "quick-view") {
      const quickViewModal = document.querySelector("yc-product yc-modal:has(yc-modal-content[data-visible])");

      quickViewModal.close();
      payload.skipCart ? (window.location.href = Theme.routes.cart_url) : this.cart.open();
    }

    this.updateCartSubTotal(sub_total);
  }

  updateCartSubTotal(subtotal) {
    this.subTotal.textContent = formatCurrency(subtotal);
  }

  getCartItemTemplate() {
    return this.cart.querySelector("[data-cart-item-template]");
  }

  getCartBundleGroupTemplate() {
    return this.cart.querySelector("template[data-cart-drawer='bundle-group']");
  }

  getCartBundleItemTemplate() {
    return this.cart.querySelector("template[data-cart-drawer='bundle-item']");
  }

  appendCartItem(fragment, cartItem) {
    fragment.append(cartItem);
  }

  getCartItemElements(cartItem) {
    const [image, title, variant, price, comparePrice, quantity, deleteButton] = cartItem.querySelectorAll("[data-cart-item]");
    return { image, title, variant, price, comparePrice, quantity, deleteButton };
  }

  setIsEmpty(isEmpty = false) {
    this.cart.querySelector("[data-cart]").toggleAttribute("data-is-empty", isEmpty);
  }

  updateCartList(regularItems, bundles = []) {
    const fragment = new DocumentFragment();

    const itemTemplate = this.getCartItemTemplate();
    regularItems.forEach((item) => {
      fragment.append(this.createCartItem(itemTemplate, item));
    });

    const bundleGroupTemplate = this.getCartBundleGroupTemplate();
    const bundleItemTemplate = this.getCartBundleItemTemplate();
    bundles.forEach((bundle) => {
      fragment.append(this.createBundleGroup(bundleGroupTemplate, bundleItemTemplate, bundle));
    });

    this.setIsEmpty(!regularItems.length && !bundles.length);
    this.replaceContent(fragment);
  }
}

customElements.define("yc-cart-drawer-items", CartDrawerItems);

class CartItems extends BaseCartItem {
  constructor() {
    super();

    this.cart = this.closest("[data-cart]");
  }

  getCartItemTemplate() {
    return this.cart.querySelector("[data-cart-item-template]");
  }

  getCartBundleGroupTemplate() {
    return document.querySelector("template[data-cart='bundle-group']");
  }

  getCartBundleItemTemplate() {
    return document.querySelector("template[data-cart='bundle-item']");
  }

  appendCartItem(fragment, cartItem) {
    fragment.append(cartItem);
  }

  getCartItemElements(cartItem) {
    const [image, title, variant, price, comparePrice, quantity, subtotal, deleteButton] = cartItem.querySelectorAll("[data-cart-item]");
    return { image, title, variant, price, comparePrice, quantity, subtotal, deleteButton };
  }

  additionalItemUpdates(elements, item) {
    if (elements.subtotal) {
      this.updateItemSubprice(elements.subtotal, item.quantity, item.price);
    }
  }

  updateItemSubprice(subPriceElement, quantity, basePrice) {
    subPriceElement.textContent = formatCurrency(quantity * basePrice);
  }

  setIsEmpty(isEmpty = false) {
    this.cart.toggleAttribute("data-is-empty", isEmpty);
  }
}

customElements.define("yc-cart-items", CartItems);

class CartRemoveButton extends HTMLElement {
  constructor() {
    super();

    this.button = this.querySelector("button[data-delete]");
  }

  connectedCallback() {
    this._render();
  }

  _render() {
    this.button.addEventListener("click", this.onRemoveItem.bind(this));
  }

  async onRemoveItem() {
    this.isLoading = true;

    try {
      const cartItemIds = this.cartItemValue.split(",").filter(Boolean);
      const productVariantIds = this.productVariantValue.split(",").filter(Boolean);

      if (!cartItemIds.length || !productVariantIds.length) return;

      if (cartItemIds.length === 1) {
        const response = await youcanjs.cart.removeItem({
          cartItemId: cartItemIds[0],
          productVariantId: productVariantIds[0],
        });

        publish(PUB_SUB_EVENTS.cartUpdate, {
          source: "delete-button",
          productVariantId: productVariantIds[0],
          cartData: response,
        });

        return;
      }

      let response;
      for (let i = 0; i < cartItemIds.length; i++) {
        response = await youcanjs.cart.removeItem({
          cartItemId: cartItemIds[i],
          productVariantId: productVariantIds[i],
        });
      }

      publish(PUB_SUB_EVENTS.cartUpdate, {
        source: "delete-button",
        cartData: response,
      });
    } catch (error) {
      console.error(error);

      toast.show(error.message, "error");
    } finally {
      this.isLoading = false;
    }
  }

  get cartItemValue() {
    return this.getAttribute("item");
  }

  get productVariantValue() {
    return this.getAttribute("product-variant");
  }

  get isLoading() {
    return this.button.getAttribute("data-loading");
  }

  set isLoading(value) {
    this.button.toggleAttribute("data-loading", value);
  }
}

customElements.define("yc-cart-remove-button", CartRemoveButton);

class QuantityControl extends HTMLElement {
  constructor() {
    super();

    this.quantity = this.querySelector("[data-current-quantity]");
    this.plusButton = this.querySelector('button[name="plus"]');
    this.minusButton = this.querySelector('button[name="minus"]');
    this.changeEvent = new Event("change", { bubbles: true });
  }

  connectedCallback() {
    this._render();
  }

  _render() {
    this.plusButton.addEventListener("click", this.onButtonClick.bind(this));
    this.minusButton.addEventListener("click", this.onButtonClick.bind(this));
    this.updateButtonsForQuantity(this.quantityValue);
  }

  onButtonClick(event) {
    try {
      if (isNaN(this.quantityValue)) {
        this.quantityValue = 1;
        this.updateMinusButtonState();

        return;
      }

      const buttonName = event.target.name;
      const nextQuantityValue = this.calculateNextQuantity(buttonName);

      if (nextQuantityValue === null) return;

      this.quantityValue = nextQuantityValue;

      this.updateButtonsForQuantity(nextQuantityValue);
      this.dispatchEvent(this.changeEvent);
    } catch (error) {
      console.error(error);

      publish(PUB_SUB_EVENTS.cartError, {
        source: "quantity-control",
        error: error,
      });

      toast.show(error.message, "error");
    }
  }

  updateMinusButtonState(quantity) {
    this.minusButton.toggleAttribute("disabled", quantity <= 1);
  }

  updatePlusButtonState(quantity) {
    this.plusButton.toggleAttribute("disabled", quantity === this.inventoryValue);
  }

  calculateNextQuantity(buttonName) {
    if (buttonName === "plus") {
      if (this.inventoryValue < this.quantityValue) {
        const message = window.errorStrings.insufficient_inventory;
        toast.show(message.replace("[inventory]", this.inventoryValue), "error");

        return null;
      }

      return this.quantityValue + 1;
    }

    return this.quantityValue - 1;
  }

  updateButtonsForQuantity(quantity) {
    this.updateMinusButtonState(quantity);
    this.updatePlusButtonState(quantity);
  }

  get inventoryValue() {
    return parseInt(this.getAttribute("inventory"), 10);
  }

  get quantityValue() {
    return parseInt(this.getAttribute("quantity"), 10);
  }

  set quantityValue(value) {
    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) {
      throw new Error("Invalid quantity value");
    }

    this.setAttribute("quantity", value);
    this.quantity.textContent = String(value);
  }
}

customElements.define("yc-quantity-control", QuantityControl);

class CartSummary extends HTMLElement {
  static COUPON_TYPES = {
    FIXED: 0,
    PERCENTAGE: 1,
  };

  constructor() {
    super();

    this.couponForm = this.querySelector("[data-coupon-form]");
    this.subtotal = this.querySelector("[data-cart-subtotal]");
    this.total = this.querySelector("[data-cart-total]");
    this.couponCode = this.querySelector("[data-coupon-code]");
    this.discount = this.querySelector("[data-discount]");
    this.removeCouponButton = this.querySelector("[data-remove-coupon]");

    if (this.couponForm) {
      const [couponInput, couponButton] = this.couponForm.querySelectorAll("[data-coupon]");
      this.couponInput = couponInput;
      this.couponButton = couponButton;
    }
  }

  connectedCallback() {
    this._render();
  }

  _render() {
    this.couponForm?.addEventListener("submit", this.handleApplyCoupon.bind(this));
    this.removeCouponButton?.addEventListener("click", this.handleRemoveCoupon.bind(this));

    subscribe(PUB_SUB_EVENTS.cartUpdate, (payload) => {
      const { sub_total, discountedPrice, coupon, discounted_sub_total } = payload.cartData;

      this.updateCoupon(coupon, discountedPrice);
      this.updateSummary(sub_total, discounted_sub_total);
    });

    subscribe(PUB_SUB_EVENTS.couponUpdate, (payload) => {
      const { sub_total, discountedPrice, coupon, discounted_sub_total } = payload.cartData;

      this.updateCoupon(coupon, discountedPrice);
      this.updateSummary(sub_total, discounted_sub_total);
    });
  }

  async handleRemoveCoupon() {
    this.setCouponRemoveButtonIsLoading(true);

    try {
      const response = await youcanjs.checkout.removeCoupons();

      publish(PUB_SUB_EVENTS.couponUpdate, {
        source: "coupon-form",
        cartData: response,
      });
    } catch (error) {
      console.error(error);

      toast.show(error.message, "error");
    } finally {
      this.setCouponRemoveButtonIsLoading(false);
    }
  }

  async handleApplyCoupon(event) {
    event.preventDefault();

    const couponCode = new FormData(event.target).get("coupon_code");

    if (!couponCode) return;

    this.setCouponFormIsLoading(true);

    try {
      const response = await youcanjs.checkout.applyCoupon(couponCode);

      publish(PUB_SUB_EVENTS.couponUpdate, {
        source: "coupon-form",
        cartData: response,
      });
    } catch (error) {
      console.error(error);

      toast.show(error.message, "error");
    } finally {
      this.setCouponFormIsLoading(false);
      this.clearCouponForm();
    }
  }

  updateCoupon(coupon, discountedPrice) {
    if (!coupon) {
      this.setShowCouponInSummary(false);

      return;
    }

    this.discount.textContent = this.getFormattedDiscountValue(coupon, discountedPrice);
    this.couponCode.textContent = coupon.code;

    this.setShowCouponInSummary(true);
  }

  setShowCouponInSummary(shouldShow) {
    this.discount.toggleAttribute("hidden", !shouldShow);
    this.couponCode.toggleAttribute("hidden", !shouldShow);
  }

  updateSummary(subTotal, total) {
    this.subtotal.textContent = formatCurrency(subTotal);
    this.total.textContent = formatCurrency(total);
  }

  getFormattedDiscountValue(coupon, discountedPrice) {
    if (coupon.type == CartSummary.COUPON_TYPES.PERCENTAGE) {
      return `-${formatCurrency(discountedPrice)} (${coupon.value}%)`;
    }

    return `-${formatCurrency(discountedPrice)}`;
  }

  clearCouponForm() {
    this.couponInput.value = "";
  }

  setCouponRemoveButtonIsLoading(isLoading) {
    this.removeCouponButton.toggleAttribute("data-loading", isLoading);
  }

  setCouponFormIsLoading(isLoading) {
    this.couponButton.toggleAttribute("data-loading", isLoading);
    this.couponInput.disabled = isLoading;
  }
}

customElements.define("yc-summary-box", CartSummary);
