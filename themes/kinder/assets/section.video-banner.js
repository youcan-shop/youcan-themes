if (!customElements.get("ui-video-banner")) {
  class VideoBanner extends HTMLElement {
    connectedCallback() {
      this.querySelector(".play")?.addEventListener("click", () => this.play());
    }

    play() {
      const player = this.createPlayer(this.getAttribute("video-url").trim());

      this.append(player);
      player.focus();
    }

    createPlayer(url) {
      const youtubeId = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/)?.[1];
      const vimeoId = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1];

      if (!youtubeId && !vimeoId) {
        return Object.assign(document.createElement("video"), { src: url, controls: true, autoplay: true, playsInline: true });
      }

      return Object.assign(document.createElement("iframe"), {
        src: youtubeId ? `https://www.youtube.com/embed/${youtubeId}?autoplay=1` : `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
        title: this.querySelector(".heading")?.textContent ?? "",
        allow: "autoplay; encrypted-media; fullscreen; picture-in-picture",
      });
    }
  }

  customElements.define("ui-video-banner", VideoBanner);
}
