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
  }
}

customElements.define("yc-header", Header);
