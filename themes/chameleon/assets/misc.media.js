if (!customElements.get("ui-media")) {
  class Media extends HTMLElement {
    constructor() {
      super();
      this.index = 0;
      this.scrollRAF = null;
    }

    connectedCallback() {
      this._render();
    }

    _render() {
      this.imgWrapper = this.querySelector("[ui-media-images]");
      this.slides = this.imgWrapper.children;
      this.pagination = [
        this.querySelectorAll("[ui-media-pagination='dots'] button"),
        this.querySelectorAll("[ui-media-pagination='images'] button"),
      ];

      this.pagination.forEach((pages, index) => {
        pages.forEach((page, i) => page.addEventListener("click", () => this.move(i, index === 0 ? "left" : "top")));
      });

      this.addEventListener("scroll", () => this.onScroll("top"));
      this.imgWrapper.addEventListener("scroll", () => this.onScroll("left"));
    }

    move(i, dir) {
      if (this.index === i) return;

      this.setIndex(i);
      this.setPosition(dir);
      this.setState();
    }

    pauseHiddenVideos() {
      [...this.slides].forEach((slide, i) => {
        if (i === this.index || !slide.matches('iframe[src*="youtube.com/embed"]')) return;

        slide.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', "https://www.youtube.com");
      });
    }

    setPosition(dir) {
      const el = this.isDirectionTop(dir) ? this : this.imgWrapper;
      const size = this.isDirectionTop(dir) ? el.clientHeight : el.clientWidth;

      el.scrollTo({ [dir]: size * this.index * (1 | -this.isRTL()) });
    }

    setState() {
      for (const pages of this.pagination) {
        pages.forEach((page, i) => page.setAttribute("aria-selected", String(i === this.index)));
      }

      this.pauseHiddenVideos();
    }

    setIndex(index) {
      const max = Math.max(0, this.slides.length - 1);
      this.index = Math.min(Math.max(0, index), max);
    }

    isDirectionTop(dir) {
      return dir === "top";
    }

    isRTL() {
      return document.dir === "rtl" && matchMedia("(max-width: 769px)").matches;
    }

    onScroll(dir) {
      if (this.scrollRAF) return;

      this.scrollRAF = requestAnimationFrame(() => {
        const el = this.isDirectionTop(dir) ? this : this.imgWrapper;
        const pos = this.isDirectionTop(dir) ? el.scrollTop : el.scrollLeft;
        const size = this.isDirectionTop(dir) ? el.clientHeight : el.clientWidth;

        let newIndex = Math.abs(Math.round(pos / Math.max(1, size)));
        const max = Math.max(0, this.slides.length - 1);
        if (newIndex > max) newIndex = max;

        if (newIndex !== this.index) {
          this.index = newIndex;
          this.setState();
        }
        this.scrollRAF = null;
      });
    }
  }

  customElements.define("ui-media", Media);
}
