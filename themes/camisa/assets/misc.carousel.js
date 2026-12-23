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

      this.wrapper = this.querySelector('[ui-carousel="wrapper"]');
      this.slides = this.wrapper.querySelectorAll('& > [ui-carousel="item"]');
      this.arrows = {
        previous: this.querySelector('[ui-carousel="arrow-previous"]'),
        next: this.querySelector('[ui-carousel="arrow-next"]'),
      };
      this.markers = this.querySelectorAll('[ui-carousel="marker"]');

      this.TOTAL = this.slides.length;
      this.INTERVAL_DURATION = parseInt(this.getAttribute("interval")) || 3000;
    }

    connectedCallback() {
      this._render();
    }

    _render() {
      if (this.arrows.previous && this.arrows.next) {
        this.setArrowsState();

        this.arrows.previous.addEventListener("click", () => this.swipe(Math.max(0, this.index - this.perPage)));
        this.arrows.next.addEventListener("click", () => this.swipe(Math.min(this.TOTAL - this.perPage, this.index + this.perPage)));
      }

      this.markers?.forEach((marker, i) => {
        marker.addEventListener("click", () => {
          const targetIndex = Math.min(i * this.perPage, Math.max(0, this.TOTAL - this.perPage));

          this.swipe(targetIndex);
        });
      });

      this.slides.forEach((slide, i) => {
        slide.addEventListener("click", () => this.swipe(i));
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
      const target = Math.min(targetIndex * Math.abs(this.slideSize), this.maxScroll);

      cancelAnimationFrame(this.scrollFrame);

      this.ignoreScroll = true;
      this.wrapper.scrollTo({
        [this.orientation === "vertical" ? "left" : "top"]: target * Math.sign(this.slideSize),
        behavior: "smooth",
      });

      this.setIndex(targetIndex);

      let lastPosition = this.scrollPosition;
      let idleFrames = 0;

      const scrollEnd = () => {
        const position = this.scrollPosition;

        idleFrames = position === lastPosition ? idleFrames + 1 : 0;
        lastPosition = position;

        if (idleFrames >= Carousel.IDLE_FRAMES) {
          this.ignoreScroll = false;

          if (Math.abs(Math.abs(position) - target) > Math.abs(this.slideSize) / 2) this.onScroll();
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
        marker.setAttribute("aria-current", currentPage === i);
      });

      this.slides.forEach((slide, i) => {
        slide.toggleAttribute("data-active", i >= index && i < index + this.perPage);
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

    updateMarkers() {
      const totalPages = Math.ceil(this.TOTAL / this.perPage);

      this.markers?.forEach((marker, i) => {
        marker.setAttribute("aria-hidden", i >= totalPages);
      });

      this.slides.forEach((slide, i) => {
        slide.toggleAttribute("data-snap", i % this.perPage === 0);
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

      const newIndex = Math.round(
        this.orientation === "vertical" ? this.wrapper.scrollLeft / this.slideWidth : this.wrapper.scrollTop / this.slideHeight,
      );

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
      const style = getComputedStyle(this.wrapper);
      const padding = parseFloat(style.paddingInlineStart) + parseFloat(style.paddingInlineEnd);

      return ((this.wrapper.scrollWidth - padding) / this.TOTAL) * this.isRTL;
    }

    get slideHeight() {
      return this.wrapper.scrollHeight / this.TOTAL;
    }

    get slideSize() {
      return this.orientation === "vertical" ? this.slideWidth : this.slideHeight;
    }

    get maxScroll() {
      return this.orientation === "vertical"
        ? this.wrapper.scrollWidth - this.wrapper.clientWidth
        : this.wrapper.scrollHeight - this.wrapper.clientHeight;
    }

    get scrollPosition() {
      return this.orientation === "vertical" ? this.wrapper.scrollLeft : this.wrapper.scrollTop;
    }

    get orientation() {
      return this.wrapper.getAttribute("data-orientation");
    }
  }

  customElements.define("ui-carousel", Carousel);
}
