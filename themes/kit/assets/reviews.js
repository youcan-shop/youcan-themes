import { Component } from "@theme/component";
import { showToast } from "@theme/toast";
import { translate } from "@theme/utilities";

const MAX_UPLOAD_MB = 2;

/**
 * Product reviews loaded with youcanjs into a carousel, a details drawer (full text and a photo slider) opened
 * from each review, and the "write a review" dialog with a `product_review` form.
 *
 * Refs: `empty`, `count`, `moreButton`, `reviewTemplate`, `starTemplate`, `detailDrawer`, `galleryTemplate`, `dotTemplate`,
 * and for the form: `openFormButton`, `dialog`, `upload`, `previews`.
 * The list (`[data-reviews-list]`) is the track of a nested `ui-carousel`, so it isn't one of this element's refs.
 */
class ReviewsComponent extends Component {
  requiredRefs = ["empty", "reviewTemplate", "starTemplate"];

  /** @type {any[]} */
  #reviews = [];

  connectedCallback() {
    super.connectedCallback();
    const { moreButton, openFormButton, upload, dialog } = this.refs;

    moreButton?.addEventListener("click", () => this.load(), { signal: this.signal });
    openFormButton?.addEventListener("click", () => dialog?.showModal(), { signal: this.signal });
    upload?.addEventListener("change", () => this.#onUpload(), { signal: this.signal });
    dialog?.querySelector("form")?.addEventListener("submit", (event) => {
      /** @type {SubmitEvent} */ (event).submitter?.setAttribute("data-loading", "");
    }, { signal: this.signal });

    this.list.addEventListener("click", (event) => this.#onReviewClick(event), { signal: this.signal });

    if (this.querySelector("[data-review-submitted]")) showToast(this.dataset.submittedMessage ?? "", "success");

    this.load(this.limit);
  }

  /** @returns {HTMLElement} */
  get list() {
    return /** @type {HTMLElement} */ (this.querySelector("[data-reviews-list]"));
  }

  get productId() {
    return this.getAttribute("product-id") ?? "";
  }

  get limit() {
    return Number(this.dataset.limit) || 6;
  }

  /** @param {number} [limit] All reviews when omitted */
  async load(limit) {
    if (!window.youcanjs) return;

    const { empty, count, moreButton } = this.refs;
    const list = this.list;
    moreButton?.setAttribute("data-loading", "");

    try {
      const response = youcanjs.product.fetchReviews(this.productId, limit ? { limit } : {});
      const reviews = await response.data();
      const total = response.meta?.pagination?.total ?? reviews.length;

      this.#reviews = reviews;
      list.replaceChildren(...reviews.map((/** @type {any} */ review, /** @type {number} */ index) => this.#renderReview(review, index)));
      /** @type {any} */ (list.closest("ui-carousel"))?.refresh?.();
      empty.hidden = reviews.length > 0;
      if (moreButton) moreButton.hidden = !limit || total <= reviews.length;

      if (count && total > 0) {
        count.hidden = false;
        count.textContent = `(${total})`;
      }
    } catch (error) {
      console.error(error);
      list.replaceChildren();
      empty.hidden = false;
    } finally {
      moreButton?.removeAttribute("data-loading");
    }
  }

  /**
   * @param {any} review
   * @param {number} index
   */
  #renderReview(review, index) {
    const fragment = /** @type {DocumentFragment} */ (this.refs.reviewTemplate.content.cloneNode(true));
    const find = (/** @type {string} */ name) => /** @type {HTMLElement} */ (fragment.querySelector(`[data-review-${name}]`));

    /** @type {HTMLElement} */ (fragment.firstElementChild).dataset.reviewIndex = String(index);
    this.#renderStars(find("stars"), review.ratings);
    find("rating-label").textContent = `${review.ratings}/5`;
    find("content").innerHTML = review.content ?? "";

    const name = this.#authorName(review);
    if (name) find("author").textContent = name;

    if (review.images_urls?.length) {
      const images = find("images");
      images.hidden = false;
      images.append(
        ...review.images_urls.map((/** @type {string} */ src, /** @type {number} */ imageIndex) => {
          const button = Object.assign(document.createElement("button"), { type: "button", className: "review__image" });
          button.dataset.imageIndex = String(imageIndex);
          button.setAttribute("aria-label", `${imageIndex + 1} / ${review.images_urls.length}`);
          button.append(Object.assign(document.createElement("img"), { src, alt: "", loading: "lazy" }));
          return button;
        }),
      );
    }

    return fragment;
  }

  /**
   * @param {HTMLElement} target
   * @param {number} rating
   */
  #renderStars(target, rating) {
    target.replaceChildren();
    for (let i = 0; i < 5; i++) {
      const star = /** @type {DocumentFragment} */ (this.refs.starTemplate.content.cloneNode(true));
      if (rating <= i) star.firstElementChild?.classList.add("reviews__star--empty");
      target.append(star);
    }
  }

  /** @param {any} review */
  #authorName(review) {
    return `${review.first_name ?? ""} ${review.last_name ?? ""}`.trim();
  }

  /** @param {Event} event */
  #onReviewClick(event) {
    const target = /** @type {HTMLElement} */ (event.target);
    const card = /** @type {HTMLElement | null} */ (target.closest("[data-review-index]"));
    const image = /** @type {HTMLElement | null} */ (target.closest("[data-image-index]"));
    if (!card || (!image && !target.closest("[data-review-open]"))) return;

    const review = this.#reviews[Number(card.dataset.reviewIndex)];
    if (review) this.#openDetail(review, Number(image?.dataset.imageIndex ?? 0));
  }

  /**
   * @param {any} review
   * @param {number} start Photo to show first
   */
  #openDetail(review, start) {
    /** @type {HTMLElement | undefined} */
    const drawer = this.refs.detailDrawer;
    if (!drawer) return;

    const find = (/** @type {string} */ name) => /** @type {HTMLElement} */ (drawer.querySelector(`[data-detail-${name}]`));
    const images = /** @type {string[]} */ (review.images_urls ?? []);

    this.#renderStars(find("stars"), review.ratings);
    find("rating-label").textContent = `${review.ratings}/5`;
    find("author").textContent =
      this.#authorName(review) || this.refs.reviewTemplate.content.querySelector("[data-review-author]")?.textContent?.trim() || "";
    find("content").innerHTML = review.content ?? "";

    const gallery = find("gallery");
    gallery.replaceChildren();
    const carousel = images.length ? this.#renderGallery(images) : null;
    if (carousel) gallery.append(carousel);

    drawer.showPopover();
    if (carousel && start > 0) {
      requestAnimationFrame(() => {
        const track = /** @type {HTMLElement} */ (carousel.querySelector(".slider__track"));
        const item = /** @type {HTMLElement} */ (track.children[start]);
        const first = /** @type {HTMLElement} */ (track.children[0]);
        if (!item) return;
        track.style.scrollBehavior = "auto";
        track.scrollLeft = item.offsetLeft - first.offsetLeft;
        track.style.removeProperty("scroll-behavior");
      });
    }
  }

  /**
   * A product media slider (quick view styles) for the review's photos. Built fresh for each review so the
   * carousel wires its arrows and dots when it connects.
   * @param {string[]} images
   */
  #renderGallery(images) {
    const fragment = /** @type {DocumentFragment} */ (this.refs.galleryTemplate.content.cloneNode(true));
    const carousel = /** @type {HTMLElement} */ (fragment.firstElementChild);
    const track = /** @type {HTMLElement} */ (carousel.querySelector(".slider__track"));
    const dots = /** @type {HTMLElement} */ (carousel.querySelector(".product-media__dots"));

    images.forEach((src, index) => {
      const item = Object.assign(document.createElement("li"), { className: "media product-media__item" });
      item.dataset.carouselItem = "";
      item.append(Object.assign(document.createElement("img"), { src, alt: "", loading: index === 0 ? "eager" : "lazy" }));
      track.append(item);

      if (images.length > 1) {
        const dot = /** @type {HTMLElement} */ (/** @type {DocumentFragment} */ (this.refs.dotTemplate.content.cloneNode(true)).firstElementChild);
        dot.setAttribute("aria-label", (dot.getAttribute("aria-label") ?? "").replace("[index]", String(index + 1)));
        if (index === 0) dot.setAttribute("aria-current", "true");
        dots.append(dot);
      }
    });

    if (images.length < 2) carousel.querySelectorAll(".product-media__arrow, .product-media__dots").forEach((element) => element.remove());
    return carousel;
  }

  #onUpload() {
    /** @type {HTMLInputElement} */
    const input = this.refs.upload;

    [...(input.files ?? [])].forEach((file) => {
      if (file.size / 1024 / 1024 > MAX_UPLOAD_MB) {
        showToast(translate("largeFile", { file: `"${file.name}"` }), "error");
        return;
      }

      this.#upload(file);
    });

    input.value = "";
  }

  /** @param {File} file */
  async #upload(file) {
    const token = /** @type {HTMLInputElement | null} */ (this.querySelector("input[name='_token']"))?.value ?? "";
    const body = new FormData();
    body.append("image", file);
    body.append("_token", token);

    try {
      const response = await fetch("/upload/image", { method: "POST", body, headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message ?? response.statusText);
      this.#addPreview((await response.json()).link);
    } catch (error) {
      showToast(/** @type {Error} */ (error).message, "error");
    }
  }

  /** @param {string} link */
  #addPreview(link) {
    const preview = document.createElement("div");
    preview.className = "review-form__preview";

    const remove = Object.assign(document.createElement("button"), {
      type: "button",
      className: "button button--secondary button--icon button--sm",
      textContent: "×",
    });
    remove.setAttribute("aria-label", "×");
    remove.addEventListener("click", () => preview.remove());

    preview.append(
      Object.assign(document.createElement("img"), { src: link, alt: "" }),
      Object.assign(document.createElement("input"), { type: "hidden", name: "images[]", value: link }),
      remove,
    );
    this.refs.previews?.append(preview);
  }
}

if (!customElements.get("ui-reviews")) customElements.define("ui-reviews", ReviewsComponent);
