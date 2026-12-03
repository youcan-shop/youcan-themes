import { Component } from "@theme/component";

/**
 * Site header: closes desktop dropdowns on outside click / Escape, hides on scroll down
 * (`data-sticky="scroll-up"`) and swaps the transparent scheme once the page scrolls.
 * The transparent header only overlays a first section that opts in with `data-header-overlay`
 * (full-bleed media); above anything else it stays solid (`data-no-overlay`).
 * Its rendered height is shared as `--header-height`, it grows with a tall logo.
 */
class HeaderComponent extends Component {
  #lastScroll = 0;

  /** @type {MutationObserver | undefined} */
  #mainObserver;

  #resizeObserver = new ResizeObserver(() =>
    document.documentElement.style.setProperty("--header-height", `${Math.round(this.getBoundingClientRect().height)}px`),
  );

  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;

    this.#resizeObserver.observe(this);

    if (this.hasAttribute("data-transparent")) {
      this.#syncOverlay();
      const main = document.getElementById("main-content");
      if (main && this.hasAttribute("data-design-mode")) {
        this.#mainObserver = new MutationObserver(() => this.#syncOverlay());
        this.#mainObserver.observe(main, { childList: true, subtree: true });
      }
    }

    this.dropdowns.forEach((dropdown) =>
      dropdown.addEventListener(
        "toggle",
        () => {
          if (dropdown.open) this.dropdowns.filter((other) => other !== dropdown).forEach((other) => (other.open = false));
          this.#updateTransparency();
        },
        { signal },
      ),
    );

    document.addEventListener("click", (event) => !this.contains(/** @type {Node} */ (event.target)) && this.closeDropdowns(), { signal });
    document.addEventListener("keyup", (event) => event.key === "Escape" && this.closeDropdowns(), { signal });

    if (this.dataset.sticky === "scroll-up" || this.hasAttribute("data-transparent")) {
      window.addEventListener("scroll", () => this.#onScroll(), { passive: true, signal });
      this.#onScroll();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#resizeObserver.disconnect();
    this.#mainObserver?.disconnect();
  }

  /** @returns {HTMLDetailsElement[]} */
  get dropdowns() {
    return this.refs.dropdowns ?? [];
  }

  closeDropdowns() {
    this.dropdowns.forEach((dropdown) => (dropdown.open = false));
  }

  #onScroll() {
    const current = window.scrollY;

    if (this.dataset.sticky === "scroll-up") {
      const scrollingDown = current > this.#lastScroll && current > this.offsetHeight;
      this.toggleAttribute("data-hidden", scrollingDown);
      if (scrollingDown) this.closeDropdowns();
    }

    this.#lastScroll = current;
    this.#updateTransparency();
  }

  #syncOverlay() {
    const main = document.getElementById("main-content");
    const first = [...(main?.children ?? [])].find((element) => !element.matches("script, style, link, template"));
    const overlay = Boolean(first?.matches("[data-header-overlay]") || first?.querySelector("[data-header-overlay]"));
    if (this.hasAttribute("data-no-overlay") === !overlay) return;

    this.toggleAttribute("data-no-overlay", !overlay);
    this.#updateTransparency();
  }

  #updateTransparency() {
    if (!this.hasAttribute("data-transparent")) return;

    const solid = this.hasAttribute("data-no-overlay") || window.scrollY > 8 || this.dropdowns.some((dropdown) => dropdown.open);
    const { schemeClass = "", transparentClass = "" } = this.dataset;

    this.toggleAttribute("data-transparent-active", !solid);
    this.classList.toggle(schemeClass, solid);
    this.classList.toggle(transparentClass, !solid);
  }
}

if (!customElements.get("ui-header")) customElements.define("ui-header", HeaderComponent);
