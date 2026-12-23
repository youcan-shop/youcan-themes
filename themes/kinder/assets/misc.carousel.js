if (!customElements.get("ui-carousel")) {
  class Carousel extends HTMLElement {
    static observedAttributes = ["autoplay", "interval"];
    static IDLE_FRAMES = 10;

    constructor() {
      super();

      this.index = 0;
      this.interval = null;
      this.ignoreScroll = false;
      this.scrollFrame = null;

      // Sections reuse <ui-carousel> as a plain grid when the slideshow is off;
      // in that mode there's no wrapper and no carousel behavior to wire up.
      this.wrapper = this.querySelector('[ui-carousel="wrapper"]');
      if (!this.wrapper) return;

      this.slides = this.wrapper.querySelectorAll(':scope > [ui-carousel="item"]');
      this.arrows = {
        previous: this.querySelector('[ui-carousel="arrow-previous"]'),
        next: this.querySelector('[ui-carousel="arrow-next"]'),
      };
      this.markers = this.querySelectorAll('[ui-carousel="marker"]');

      this.TOTAL = this.slides.length;
      this.INTERVAL_DURATION = parseInt(this.getAttribute("interval")) || 3000;
    }

    connectedCallback() {
      if (!this.wrapper) return;

      this._render();
    }

    _render() {
      if (this.arrows.previous && this.arrows.next) {
        this.setArrowsState();

        this.arrows.previous.addEventListener("click", () => {
          const prevPage = Math.floor((this.index - 1) / this.perPage);
          this.swipe(Math.max(0, prevPage * this.perPage));
        });
        this.arrows.next.addEventListener("click", () => this.swipe(Math.min(this.TOTAL - this.perPage, this.index + this.perPage)));
      }

      this.markers?.forEach((marker, i) => {
        marker.addEventListener("click", () => {
          const targetIndex = Math.min(i * this.perPage, Math.max(0, this.TOTAL - this.perPage));

          this.swipe(targetIndex);
        });
      });

      this.slides.forEach((slide, i) => {
        slide.addEventListener("click", (event) => {
          if (event.target.closest('a, button, input, select, textarea, label, [ui-slot="button"], ui-quantity')) return;
          this.swipe(i);
        });
      });

      this.wrapper.addEventListener("scroll", () => this.onScroll());

      this.closest("[popover]")?.addEventListener("toggle", (event) => {
        if (event.newState === "closed") this.pauseVideos();
      });

      this.updateMarkers();
      window.addEventListener("resize", () => this.updateMarkers());

      if (this.hasAttribute("autoplay")) {
        this.autoPlay();
        this.addEventListener("mouseenter", () => clearInterval(this.interval));
        this.addEventListener("mouseleave", () => this.autoPlay());
      }
    }

    swipe(index) {
      const targetIndex = Math.min(Math.max(0, index), Math.max(0, this.TOTAL - this.perPage));
      const maxScroll = this.wrapper.scrollWidth - this.wrapper.clientWidth;
      const target = Math.min((this.wrapper.scrollWidth * targetIndex) / this.TOTAL, maxScroll);

      cancelAnimationFrame(this.scrollFrame);

      this.ignoreScroll = true;
      this.wrapper.scrollTo({
        left: target * this.isRTL,
        behavior: "smooth",
      });

      this.setIndex(targetIndex);

      let lastPosition = this.wrapper.scrollLeft;
      let idleFrames = 0;

      const scrollEnd = () => {
        const position = this.wrapper.scrollLeft;

        idleFrames = position === lastPosition ? idleFrames + 1 : 0;
        lastPosition = position;

        if (idleFrames >= Carousel.IDLE_FRAMES) {
          this.ignoreScroll = false;

          if (Math.abs(Math.abs(position) - target) > Math.abs(this.slideWidth) / 2) this.onScroll();
        } else {
          this.scrollFrame = requestAnimationFrame(scrollEnd);
        }
      };

      this.scrollFrame = requestAnimationFrame(scrollEnd);
    }

    setIndex(index) {
      this.index = index;

      const totalPages = Math.ceil(this.TOTAL / this.perPage);
      let currentPage;

      if (this.perPage >= this.TOTAL) {
        currentPage = 0;
      } else if (index >= this.TOTAL - this.perPage) {
        currentPage = totalPages - 1;
      } else {
        currentPage = Math.floor(index / this.perPage);
      }

      this.markers?.forEach((marker, i) => {
        const selected = currentPage === i;
        marker.setAttribute(marker.getAttribute("role") === "tab" ? "aria-selected" : "aria-current", selected);
        if (selected) this.scrollMarkerIntoView(marker);
      });

      if (this.arrows.previous && this.arrows.next) this.setArrowsState();

      this.pauseHiddenVideos();
    }

    pauseHiddenVideos() {
      this.pauseVideos([...this.slides].filter((_, i) => i < this.index || i >= this.index + this.perPage));
    }

    pauseVideos(slides = this.slides) {
      slides.forEach((slide) => {
        slide.querySelectorAll('iframe[src*="youtube.com/embed"]').forEach((iframe) => {
          iframe.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', "https://www.youtube.com");
        });
      });
    }

    // When the markers strip overflows, keep the selected marker visible without scrolling the page.
    scrollMarkerIntoView(marker) {
      const container = marker.parentElement;
      if (!container || container.scrollWidth <= container.clientWidth) return;

      const containerRect = container.getBoundingClientRect();
      const markerRect = marker.getBoundingClientRect();
      if (markerRect.left >= containerRect.left && markerRect.right <= containerRect.right) return;

      const delta = markerRect.left < containerRect.left ? markerRect.left - containerRect.left : markerRect.right - containerRect.right;

      container.scrollBy({ left: delta, behavior: "smooth" });
    }

    updateMarkers() {
      const totalPages = Math.ceil(this.TOTAL / this.perPage);

      this.markers?.forEach((marker, i) => {
        marker.setAttribute("aria-hidden", i >= totalPages);
      });

      const lastPageStart = this.TOTAL - this.perPage;
      this.slides.forEach((slide, i) => {
        const isRegularPageStart = i % this.perPage === 0 && i < lastPageStart;
        slide.toggleAttribute("data-snap", isRegularPageStart || i === lastPageStart);
      });

      this.setIndex(this.index);
    }

    setArrowsState() {
      this.arrows.previous.disabled = !this.canGoPrevious();
      this.arrows.next.disabled = !this.canGoNext();
    }

    canGoPrevious() {
      return this.index > 0;
    }

    canGoNext() {
      return this.index + this.perPage < this.TOTAL;
    }

    onScroll() {
      if (this.ignoreScroll) return;

      const newIndex = Math.round(this.wrapper.scrollLeft / this.slideWidth);

      if (newIndex !== this.index) {
        this.setIndex(newIndex);
      }
    }

    autoPlay() {
      this.interval = setInterval(() => {
        this.swipe(this.canGoNext() ? this.index + 1 : 0);
      }, this.INTERVAL_DURATION);
    }

    get perPage() {
      return Number(getComputedStyle(this).getPropertyValue("--per-page")) || 1;
    }

    get isRTL() {
      return document.dir === "rtl" ? -1 : 1;
    }

    get slideWidth() {
      return (this.wrapper.scrollWidth / this.TOTAL) * this.isRTL;
    }
  }

  customElements.define("ui-carousel", Carousel);
}
