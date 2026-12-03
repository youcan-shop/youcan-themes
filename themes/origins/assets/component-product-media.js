if (!customElements.get("yc-product-media")) {
  class ProductMedia extends HTMLElement {
    constructor() {
      super();

      this.mainImage = this.querySelector("[data-main-image]");
      this.mainVideo = this.querySelector("[data-main-video]");
      this.gallery = this.querySelector("[data-gallery]");
      this.currentImage = this.querySelector("[data-current-image]");
    }

    connectedCallback() {
      this._render();
    }

    _render() {
      if (this.gallery) {
        this.gallery.addEventListener("click", (event) => {
          const target = event.target;

          if (target.tagName === "INPUT") {
            this.updateMainImage(target.value, target.nextElementSibling.src);
          }
        });
      }
    }

    updateMainImage(id, src) {
      const videoId = src.match(/youtube\.com\/vi\/([^/]+)/)?.[1];

      this.mainImage.hidden = Boolean(videoId);
      this.mainVideo.hidden = !videoId;

      if (videoId) {
        const embedUrl = `https://www.youtube.com/embed/${videoId}?enablejsapi=1`;

        if (this.mainVideo.getAttribute("src") !== embedUrl) this.mainVideo.src = embedUrl;
      } else {
        this.mainVideo.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', "https://www.youtube.com");
        this.mainImage.src = src;
      }

      this.currentImage.textContent = id;
    }
  }

  customElements.define("yc-product-media", ProductMedia);
}
