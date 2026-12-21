if (!customElements.get("ui-stories")) {
  class Stories extends HTMLElement {
    connectedCallback() {
      this.dialog = this.querySelector('[ui-stories="dialog"]');
      this.stories = [...this.querySelectorAll('[ui-stories="story"]')];
      this.story = 0;
      this.slide = 0;

      if (!this.dialog || !this.stories.length) return;

      this.querySelectorAll("[data-story]").forEach((trigger) => {
        trigger.addEventListener("click", () => this.open(Number(trigger.dataset.story)));
      });

      this.stories.forEach((story, i) => {
        story.addEventListener("click", (event) => {
          if (i !== this.story && !event.target.closest("a")) {
            event.preventDefault();
            this.go(i, 0);
          }
        });
        story.querySelector('[ui-stories="previous"]').addEventListener("click", () => this.previous());
        story.querySelector('[ui-stories="next"]').addEventListener("click", () => this.next());
        story.querySelector('[ui-stories="products"]')?.addEventListener("toggle", (event) => {
          this.toggleAttribute("data-paused", event.target.open);
        });
        story.querySelectorAll('[ui-stories="bar"]').forEach((bar) => {
          bar.addEventListener("animationend", () => this.next());
        });
      });

      this.querySelector('[ui-stories="close"]').addEventListener("click", () => this.dialog.close());
      this.dialog.addEventListener("click", (event) => {
        if (event.target === this.dialog || event.target.classList.contains("stories-stage")) this.dialog.close();
      });
      this.dialog.addEventListener("close", () => this.removeAttribute("data-paused"));
      this.dialog.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") this.next();
        if (event.key === "ArrowLeft") this.previous();
      });
    }

    open(index) {
      this.dialog.showModal();
      this.go(index, 0);
    }

    go(story, slide) {
      this.story = story;
      this.slide = slide;
      this.stories[story].querySelector('[ui-stories="products"]')?.removeAttribute("open");
      this.removeAttribute("data-paused");
      this.render();
    }

    next() {
      const total = this.slidesOf(this.story).length;

      if (this.slide + 1 < total) return this.go(this.story, this.slide + 1);
      if (this.story + 1 < this.stories.length) return this.go(this.story + 1, 0);

      this.dialog.close();
    }

    previous() {
      if (this.slide > 0) return this.go(this.story, this.slide - 1);
      if (this.story > 0) return this.go(this.story - 1, 0);

      this.go(0, 0);
    }

    slidesOf(index) {
      return [...this.stories[index].querySelectorAll('[ui-stories="slide"]')];
    }

    render() {
      this.stories.forEach((story, i) => {
        const offset = i - this.story;

        story.style.setProperty("--offset", offset);
        story.style.setProperty("--distance", Math.abs(offset));
        story.toggleAttribute("data-current", offset === 0);
        story.toggleAttribute("data-past", offset < 0);

        this.slidesOf(i).forEach((slide, k) => slide.toggleAttribute("data-active", offset === 0 ? k === this.slide : k === 0));

        story.querySelectorAll('[ui-stories="bar"]').forEach((bar, k) => {
          bar.dataset.state = offset !== 0 ? "idle" : k < this.slide ? "done" : k === this.slide ? "active" : "idle";
          bar.style.animation = "none";
          bar.offsetWidth;
          bar.style.animation = "";
        });
      });
    }
  }

  customElements.define("ui-stories", Stories);
}
