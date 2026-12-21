class Motion extends HTMLElement {
  static FADE = '[ui-slot="head"] > *, [ui-block], .content:not([ui-block] .content) > *:not([ui-block])';
  static SKIP = '[ui-section="navbar"], [ui-section="promotion-banner"], [ui-section="single-product"]';

  constructor() {
    super();

    this.sections = this.querySelectorAll(".youcan-section");
  }

  connectedCallback() {
    this._render();
  }

  _render() {
    if (this.hasAttribute("data-disabled") || this.inIframe() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, i) => {
            entry.target.style.setProperty("--motion-index", Math.min(i, 12));
            entry.target.setAttribute("data-motion", "in-view");
            observer.unobserve(entry.target);
          });
      },
      { threshold: 0.15 },
    );

    const watch = (element, type) => {
      element.setAttribute("data-motion-item", type);
      observer.observe(element);
    };

    this.sections.forEach((section) => {
      if (section.querySelector(Motion.SKIP)) return;

      section.querySelectorAll(Motion.FADE).forEach((element) => watch(element, "fade"));
      section.querySelectorAll("img:not([ui-block] img)").forEach((element) => watch(element, "zoom"));
    });
  }

  inIframe() {
    return window.self != window.top;
  }
}

customElements.define("ui-motion", Motion);
