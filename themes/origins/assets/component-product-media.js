if (!customElements.get("yc-product-media")) {
  class ProductMedia extends HTMLElement {
    static DRAG_THRESHOLD = 8;
    static SWIPE_RATIO = 0.15;
    static SETTLE_TIMEOUT = 800;
    static YOUTUBE_ORIGIN = "https://www.youtube.com";
    static instances = 0;

    connectedCallback() {
      this.track = this.querySelector("[data-media-track]");
      this.slides = this.track ? [...this.track.querySelectorAll(":scope > [data-media-slide]")] : [];
      this.gallery = this.querySelector("[data-gallery]");
      this.thumbnails = this.gallery ? [...this.gallery.querySelectorAll("input[type='radio']")] : [];
      this.counter = this.querySelector("[data-current-image]");

      if (!this.slides.length) return;

      this.controller = new AbortController();
      this.index = Math.max(
        0,
        this.slides.findIndex((slide) => slide.hasAttribute("data-active")),
      );
      this.targetIndex = null;
      this.drag = null;
      this.suppressClick = false;
      this.scrollFrame = null;

      const signal = this.controller.signal;

      this.track.addEventListener("click", (event) => this.onTrackClick(event), { signal });

      this.modal = this.closest("yc-modal-content");

      if (this.modal) {
        this.modalObserver = new MutationObserver(() => this.onModalToggle());
        this.modalObserver.observe(this.modal, { attributes: true, attributeFilter: ["data-visible"] });
      }

      if (this.slides.length < 2) return;

      this.isolateThumbnails();

      this.track.addEventListener("scroll", () => this.onScroll(), { passive: true, signal });
      this.track.addEventListener("scrollend", () => this.onScrollEnd(), { signal });
      this.track.addEventListener("pointerdown", (event) => this.onPointerDown(event), { signal });
      this.track.addEventListener("dragstart", (event) => event.preventDefault(), { signal });

      ["touchstart", "wheel", "keydown"].forEach((type) => this.track.addEventListener(type, () => this.releaseTarget(), { passive: true, signal }));

      if (this.gallery) {
        this.gallery.addEventListener("change", (event) => this.onThumbnailChange(event), { signal });
        this.gallery.addEventListener("pointerdown", (event) => this.onGalleryPointerDown(event), { signal });
        this.gallery.addEventListener("pointermove", (event) => this.onGalleryPointerMove(event), { signal });
        this.gallery.addEventListener("click", (event) => this.onGalleryClick(event), { capture: true, signal });
      }

      this.trackWidth = this.track.clientWidth;
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.track);

      this.scrollToSlide(this.index, "instant");

      if (this.isOpen) {
        this.preloadAround(this.index);
        this.loadThumbnails();
      }

      customElements.whenDefined("yc-slider").then(() => this.revealThumbnail(this.index));
    }

    disconnectedCallback() {
      this.controller?.abort();
      this.drag?.listeners.abort();
      this.resizeObserver?.disconnect();
      this.modalObserver?.disconnect();
      cancelAnimationFrame(this.scrollFrame);
      clearTimeout(this.settleTimer);
    }

    get isRTL() {
      return getComputedStyle(this.track).direction === "rtl";
    }

    get prefersReducedMotion() {
      return matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    clamp(index) {
      return Math.max(0, Math.min(this.slides.length - 1, index));
    }

    get isOpen() {
      return !this.modal || this.modal.hasAttribute("data-visible");
    }

    onModalToggle() {
      if (this.isOpen) {
        this.preloadAround(this.index);
        this.loadThumbnails();
      } else {
        this.pauseVideos();
      }
    }

    goTo(index, behavior = "smooth") {
      if (!this.slides.length || !Number.isInteger(index)) return;

      const target = this.clamp(index);

      this.targetIndex = target !== this.getVisibleIndex() ? target : null;
      this.setActive(target);
      this.scrollToSlide(target, behavior);
    }

    scrollToSlide(index, behavior) {
      const slide = this.slides[index];
      const first = this.slides[0];

      if (!slide) return;

      const left = this.isRTL ? slide.offsetLeft + slide.offsetWidth - (first.offsetLeft + first.offsetWidth) : slide.offsetLeft - first.offsetLeft;

      this.track.scrollTo({ left, behavior: this.prefersReducedMotion ? "instant" : behavior });
    }

    getVisibleIndex() {
      const trackRect = this.track.getBoundingClientRect();
      const trackCenter = trackRect.left + trackRect.width / 2;

      let closest = this.index;
      let closestDistance = Infinity;

      this.slides.forEach((slide, index) => {
        const rect = slide.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - trackCenter);

        if (distance < closestDistance) {
          closestDistance = distance;
          closest = index;
        }
      });

      return closest;
    }

    setActive(index) {
      if (index === this.index && this.slides[index].hasAttribute("data-active")) return;

      this.index = index;
      this.slides.forEach((slide, i) => slide.toggleAttribute("data-active", i === index));

      if (this.counter) this.counter.textContent = index + 1;

      const thumbnail = this.thumbnails[index];

      if (thumbnail) thumbnail.checked = true;

      this.preloadAround(index);
      this.pauseVideos(index);
      this.revealThumbnail(index);
    }

    isolateThumbnails() {
      if (!this.thumbnails.length) return;

      const name = `product-media-${++ProductMedia.instances}`;

      this.thumbnails.forEach((thumbnail) => (thumbnail.name = name));
      if (this.thumbnails[this.index]) this.thumbnails[this.index].checked = true;
    }

    loadThumbnails() {
      this.gallery?.querySelectorAll("img[data-src]").forEach((image) => {
        image.src = image.dataset.src;
        image.removeAttribute("data-src");
      });
    }

    preloadAround(index) {
      [index - 1, index, index + 1].forEach((i) => {
        this.slides[i]?.querySelectorAll("img").forEach((image) => {
          if (image.dataset.src) {
            image.src = image.dataset.src;
            image.removeAttribute("data-src");
          }

          if (image.loading === "lazy") image.loading = "eager";
        });
      });
    }

    releaseTarget() {
      this.targetIndex = null;
    }

    onScroll() {
      if (this.scrollFrame) return;

      this.scrollFrame = requestAnimationFrame(() => {
        this.scrollFrame = null;
        this.syncFromScroll();
      });
    }

    onScrollEnd() {
      this.releaseTarget();
      this.syncFromScroll();
    }

    syncFromScroll() {
      const index = this.getVisibleIndex();

      if (this.targetIndex !== null) {
        if (index !== this.targetIndex) return;

        this.releaseTarget();
      }

      this.setActive(index);
    }

    onResize() {
      const width = this.track.clientWidth;

      if (width === this.trackWidth) return;

      this.trackWidth = width;
      this.releaseTarget();
      this.scrollToSlide(this.index, "instant");
    }

    onThumbnailChange(event) {
      const index = this.thumbnails.indexOf(event.target);

      if (index !== -1) this.goTo(index);
    }

    onGalleryPointerDown(event) {
      this.galleryPointerX = event.clientX;
      this.galleryDragged = false;
    }

    onGalleryPointerMove(event) {
      if (this.galleryPointerX === undefined || this.galleryDragged) return;

      this.galleryDragged = Math.abs(event.clientX - this.galleryPointerX) > ProductMedia.DRAG_THRESHOLD;
    }

    onGalleryClick(event) {
      if (!this.galleryDragged || !event.target.closest("label")) return;

      event.preventDefault();
      event.stopPropagation();
      this.galleryDragged = false;
    }

    onPointerDown(event) {
      this.releaseTarget();
      this.suppressClick = false;

      if (event.pointerType !== "mouse" || event.button !== 0) return;

      this.drag?.listeners.abort();

      const listeners = new AbortController();
      const options = { signal: listeners.signal };

      this.drag = {
        startX: event.clientX,
        startScroll: this.track.scrollLeft,
        startIndex: this.index,
        moved: false,
        listeners,
      };

      this.track.addEventListener("pointermove", (moveEvent) => this.onPointerMove(moveEvent), options);
      this.track.addEventListener("pointerup", (upEvent) => this.onPointerUp(upEvent), options);
      this.track.addEventListener("pointercancel", (cancelEvent) => this.onPointerUp(cancelEvent), options);
    }

    onPointerMove(event) {
      if (!this.drag) return;

      const delta = event.clientX - this.drag.startX;

      if (!this.drag.moved) {
        if (Math.abs(delta) < ProductMedia.DRAG_THRESHOLD) return;

        this.drag.moved = true;
        clearTimeout(this.settleTimer);
        this.track.setPointerCapture(event.pointerId);
        this.track.setAttribute("data-dragging", "");
      }

      this.track.scrollLeft = this.drag.startScroll - delta;
    }

    onPointerUp(event) {
      if (!this.drag) return;

      const { startX, startIndex, moved, listeners } = this.drag;

      this.drag = null;
      listeners.abort();

      if (!moved) return;

      if (this.track.hasPointerCapture(event.pointerId)) this.track.releasePointerCapture(event.pointerId);

      this.suppressClick = true;

      const delta = (event.clientX - startX) * (this.isRTL ? -1 : 1);
      const isSwipe = Math.abs(delta) > this.track.clientWidth * ProductMedia.SWIPE_RATIO;
      const target = isSwipe ? startIndex + (delta < 0 ? 1 : -1) : startIndex;

      this.goTo(this.clamp(target));
      this.settleDrag();
    }

    settleDrag() {
      const release = () => {
        clearTimeout(this.settleTimer);
        this.track.removeEventListener("scrollend", release);

        if (!this.drag) this.track.removeAttribute("data-dragging");
      };

      this.track.addEventListener("scrollend", release, { once: true, signal: this.controller.signal });
      this.settleTimer = setTimeout(release, ProductMedia.SETTLE_TIMEOUT);
    }

    onTrackClick(event) {
      if (this.suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        this.suppressClick = false;
        return;
      }

      const poster = event.target.closest("[data-video-id]");

      if (poster) this.playVideo(poster);
    }

    playVideo(poster) {
      const iframe = document.createElement("iframe");
      const params = new URLSearchParams({ autoplay: "1", playsinline: "1", rel: "0", enablejsapi: "1" });

      iframe.src = `${ProductMedia.YOUTUBE_ORIGIN}/embed/${encodeURIComponent(poster.dataset.videoId)}?${params}`;
      iframe.title = poster.querySelector("img")?.alt || "";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;

      poster.replaceWith(iframe);
      iframe.focus();
    }

    pauseVideos(except = -1) {
      this.slides.forEach((slide, index) => {
        if (index === except) return;

        slide.querySelector("iframe")?.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', ProductMedia.YOUTUBE_ORIGIN);
      });
    }

    revealThumbnail(index) {
      const slider = this.gallery?.querySelector("yc-slider");

      if (!slider || typeof slider.reset !== "function") return;

      const start = slider.index;
      const perPage = slider.PER_PAGE;
      const total = slider.TOTAL;

      if (!perPage || (index >= start && index < start + perPage)) return;

      const next = index < start ? index - perPage + 1 : index;

      slider.reset(Math.max(0, Math.min(next, total - perPage)));
    }
  }

  customElements.define("yc-product-media", ProductMedia);
}
