class Header extends HTMLElement {
  constructor() {
    super();
    this.searchDrawer = this.querySelector("yc-drawer#search");
    this.searchInput = this.searchDrawer?.querySelector('input[name="q"]');
  }

  connectedCallback() {
    this.searchDrawer?.querySelector(".search-btn")?.addEventListener("click", () => {
      requestAnimationFrame(() => this.searchInput?.focus({ preventScroll: true }));
    });

    if (this.hasAttribute("data-overlay")) this.mountOverlay();
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect();
    if (this.onScroll) window.removeEventListener("scroll", this.onScroll);
  }

  mountOverlay() {
    this.onScroll = () => this.toggleAttribute("data-scrolled", this.hasAttribute("data-sticky") && window.scrollY > 60);
    this.resizeObserver = new ResizeObserver(() => this.style.setProperty("--header-height", `${this.offsetHeight}px`));

    this.resizeObserver.observe(this);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    this.onScroll();
  }
}

customElements.define("yc-header", Header);
