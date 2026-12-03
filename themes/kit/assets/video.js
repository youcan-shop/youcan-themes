import { Component } from "@theme/component";

/**
 * Embed URL for a YouTube, Vimeo, TikTok, Instagram or Facebook link. Background embeds autoplay muted on loop without controls.
 * @param {string} url
 * @param {boolean} background
 * @returns {{ src: string, ratio: number } | null}
 */
function videoEmbed(url, background) {
  let match;

  if ((match = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/))) {
    const id = match[1];
    const params = background ? `autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&disablekb=1` : "autoplay=1&enablejsapi=1";
    return { src: `https://www.youtube-nocookie.com/embed/${id}?${params}&playsinline=1&rel=0`, ratio: url.includes("/shorts/") ? 9 / 16 : 16 / 9 };
  }

  if ((match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) {
    return { src: `https://player.vimeo.com/video/${match[1]}?${background ? "background=1" : "autoplay=1"}`, ratio: 16 / 9 };
  }

  if ((match = url.match(/tiktok\.com\/(?:@[\w.-]+\/video|embed(?:\/v2)?|player\/v1)\/(\d+)/))) {
    const chrome = background
      ? "autoplay=1&muted=1&loop=1&controls=0&progress_bar=0&play_button=0&volume_control=0&fullscreen_button=0&timestamp=0"
      : "autoplay=1";
    return { src: `https://www.tiktok.com/player/v1/${match[1]}?${chrome}&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0`, ratio: 9 / 16 };
  }

  if ((match = url.match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reels?|tv)\/([\w-]+)/))) {
    return background ? null : { src: `https://www.instagram.com/p/${match[1]}/embed/`, ratio: 9 / 16 };
  }

  if (/facebook\.com\/(?:.+\/videos\/|watch|reel\/)|fb\.watch\//.test(url)) {
    const params = background ? "autoplay=true&mute=true&loop=true" : "autoplay=true";
    return { src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&${params}`, ratio: url.includes("/reel/") ? 9 / 16 : 16 / 9 };
  }

  return null;
}

/**
 * Video from a link (snippets/video-player.liquid). Provider players load near the screen (background) or on play.
 * Refs: `video`, `playButton`.
 */
class VideoComponent extends Component {
  connectedCallback() {
    super.connectedCallback();
    const { signal } = this;
    this.refs.playButton?.addEventListener("click", () => this.play(), { signal });

    if (this.hasAttribute("data-auto-poster")) this.#loadPoster();
    this.#checkYoutubeThumbnail();

    if (this.dataset.mode === "background" && !this.refs.video) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          this.#embed(true);
        },
        { rootMargin: "200px" },
      );
      observer.observe(this);
      signal.addEventListener("abort", () => observer.disconnect());
    }
  }

  play() {
    /** @type {HTMLVideoElement | undefined} */
    const video = this.refs.video;
    if (!video) {
      this.#embed(false);
      return;
    }

    if (!video.paused) {
      this.pause();
      return;
    }

    document.querySelectorAll("ui-video[data-playing]").forEach((other) => other !== this && /** @type {VideoComponent} */ (other).pause());
    video.muted = false;
    video.controls = this.hasAttribute("data-controls");
    video.play();
    this.setAttribute("data-playing", "");
  }

  /** Pauses a file, or a YouTube / Vimeo player through its postMessage API (e.g. when its slide leaves the screen). */
  pause() {
    this.refs.video?.pause();
    const frame = /** @type {HTMLIFrameElement | null} */ (this.querySelector("iframe.video-player__frame"));
    if (frame?.contentWindow) {
      if (/youtube/.test(frame.src)) frame.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', "*");
      else if (/vimeo/.test(frame.src)) frame.contentWindow.postMessage('{"method":"pause"}', "*");
      return;
    }
    this.removeAttribute("data-playing");
  }

  /** Uses the video's thumbnail as the cover (Vimeo and TikTok publish it through oEmbed). */
  async #loadPoster() {
    const url = this.dataset.url ?? "";
    const endpoint = /vimeo\.com/.test(url)
      ? "https://vimeo.com/api/oembed.json?url="
      : /tiktok\.com/.test(url)
        ? "https://www.tiktok.com/oembed?url="
        : null;
    if (!endpoint) return;

    try {
      const response = await fetch(endpoint + encodeURIComponent(url), { signal: this.signal });
      const { thumbnail_url: src } = await response.json();
      if (!src) return;

      const image = Object.assign(new Image(), { src, alt: "", loading: "lazy" });
      await image.decode();
      this.querySelector(".placeholder-svg")?.replaceWith(image);
    } catch {
      // The placeholder stays
    }
  }

  /**
   * YouTube answers a missing thumbnail size (or an unknown video) with a 120×90 grey image instead of an error,
   * so each candidate is checked by size: the high-res cover, then the Shorts cover, then the standard one.
   * When none is real the placeholder stays.
   */
  #checkYoutubeThumbnail() {
    /** @type {HTMLImageElement | null} */
    const image = this.querySelector("img[data-youtube-id]");
    if (!image) return;

    const { signal } = this;
    const id = image.dataset.youtubeId;
    const candidates = [
      image.src,
      ...((this.dataset.url ?? "").includes("/shorts/") ? [`https://i.ytimg.com/vi/${id}/oardefault.jpg`] : []),
      `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    ];
    let index = 0;

    const next = () => {
      index += 1;
      if (index < candidates.length) image.src = candidates[index];
      else image.remove();
    };
    const check = () => {
      if (image.naturalWidth <= 120) return next();
      image.setAttribute("data-ready", "");
      this.querySelector(".placeholder-svg")?.remove();
    };

    image.addEventListener("load", check, { signal });
    image.addEventListener("error", next, { signal });
    if (image.complete) image.naturalWidth ? check() : next();
  }

  /** @param {boolean} background */
  #embed(background) {
    const embed = videoEmbed(this.dataset.url ?? "", background);
    if (!embed) return;

    const iframe = document.createElement("iframe");
    iframe.className = "video-player__frame";
    iframe.src = embed.src;
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    iframe.title = this.querySelector("img")?.alt || "Video";
    if (background) {
      iframe.tabIndex = -1;
      iframe.style.setProperty("--embed-ratio", String(embed.ratio));
    }

    this.append(iframe);
    this.setAttribute("data-playing", "");
    this.refs.playButton?.remove();
  }
}

if (!customElements.get("ui-video")) customElements.define("ui-video", VideoComponent);
