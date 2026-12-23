class Motion extends HTMLElement {
  static FADE = '[ui-slot="head"] > *, [ui-block], .content:not([ui-block] .content) > *:not([ui-block])';
  static SKIP = '[ui-section="navbar"], [ui-section="announcement-bar"], [ui-section="single-product"]';

  constructor() {
    super();

    this.sections = this.querySelectorAll(".youcan-section");
    this.custom = this.querySelectorAll('[ui-motion="custom"]');
  }

  connectedCallback() {
    this._render();
  }

  _render() {
    if (this.inIframe() || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.dataset.status = "ignore";

      return;
    }

    const observer = this.createObserver(0.2);
    const carouselObserver = this.createObserver(0);

    const watch = (element, type) => {
      element.setAttribute("data-motion-item", type);
      (element.closest('[ui-carousel="item"]') ? carouselObserver : observer).observe(element);
    };

    this.sections.forEach((section) => {
      if (section.querySelector(Motion.SKIP)) return;

      section.querySelectorAll(Motion.FADE).forEach((element) => watch(element, "fade"));
      section.querySelectorAll("img").forEach((element) => watch(element, "zoom"));
    });

    this.custom.forEach((element) => watch(element, "fade"));
  }

  createObserver(threshold) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, i) => {
            entry.target.style.setProperty("--motion-index", Math.min(i, 8));
            entry.target.setAttribute("data-motion", "in-view");
            observer.unobserve(entry.target);
          });
      },
      { threshold },
    );

    return observer;
  }

  inIframe() {
    return window.self != window.top;
  }
}

customElements.define("ui-motion", Motion);
