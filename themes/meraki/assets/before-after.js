if (!customElements.get('ui-before-after')) {
  class BeforeAfter extends HTMLElement {
    connectedCallback() {
      const range = this.querySelector('.range');

      range.addEventListener('input', () => this.style.setProperty('--position', `${range.value}%`));
    }
  }

  customElements.define('ui-before-after', BeforeAfter);
}
