import { Component } from "@theme/component";

class ImageTabsComponent extends Component {
  #index = 0;

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener("click", this.#onClick, { signal: this.signal });
    this.addEventListener("animationend", this.#onAnimationEnd, { signal: this.signal });
    this.select(0);
  }

  /** @param {Event} event */
  #onClick = (event) => {
    /** @type {HTMLElement[]} */
    const buttons = this.refs.buttons ?? [];
    const index = buttons.findIndex((button) => button.contains(/** @type {Node} */ (event.target)));
    if (index !== -1) this.select(index);
  };

  /** @param {AnimationEvent} event */
  #onAnimationEnd = (event) => {
    if (event.animationName !== "image-tab-progress") return;
    const count = (this.refs.tabs ?? []).length;
    if (count > 1) this.select((this.#index + 1) % count);
  };

  /** @param {number} index */
  select(index) {
    this.#index = index;
    for (const elements of [this.refs.tabs ?? [], this.refs.images ?? []]) {
      elements.forEach((/** @type {HTMLElement} */ element, /** @type {number} */ i) => element.toggleAttribute("data-active", i === index));
    }
    (this.refs.buttons ?? []).forEach((/** @type {HTMLElement} */ button, /** @type {number} */ i) =>
      button.setAttribute("aria-pressed", String(i === index)),
    );
  }
}

if (!customElements.get("ui-image-tabs")) customElements.define("ui-image-tabs", ImageTabsComponent);
