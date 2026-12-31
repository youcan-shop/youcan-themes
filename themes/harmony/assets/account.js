if (!customElements.get('ui-account-tabs')) {
  class AccountTabs extends HTMLElement {
    connectedCallback() {
      this.tabs = this.querySelectorAll('[data-account-tab]');

      this.tabs.forEach((tab) => tab.addEventListener('click', (event) => this.onTabClick(event, tab)));
      this.querySelectorAll('.yc-pagination-wrapper a').forEach((link) => (link.hash = 'orders'));

      window.addEventListener('hashchange', () => this.show(this.getCurrentTab()));
      this.show(this.getCurrentTab());
    }

    onTabClick(event, tab) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;

      event.preventDefault();
      this.show(tab.dataset.accountTab);
      history.replaceState(null, '', tab.getAttribute('href'));
    }

    getCurrentTab() {
      if (window.location.hash === '#account') return 'account';
      if (window.location.hash === '#orders') return 'orders';

      return /[?&]page/.test(window.location.search) ? 'orders' : 'account';
    }

    show(selectedTab) {
      this.dataset.tab = selectedTab;

      this.tabs.forEach((tab) => {
        if (tab.dataset.accountTab === selectedTab) {
          tab.setAttribute('aria-current', 'page');
        } else {
          tab.removeAttribute('aria-current');
        }
      });
    }
  }

  customElements.define('ui-account-tabs', AccountTabs);
}

if (!customElements.get('ui-account-drawer')) {
  class AccountDrawer extends HTMLElement {
    connectedCallback() {
      this.trigger = document.querySelector(`[data-open-drawer="${this.id}"]`);

      this.trigger?.addEventListener('click', () => this.open());
      this.querySelector('[data-close-drawer]')?.addEventListener('click', () => this.close());
      overlay.addEventListener('click', () => this.close());
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') this.close();
      });
    }

    open() {
      showOverlay();
      this.classList.add('open');
      this.focus();
    }

    close() {
      if (!this.classList.contains('open')) return;

      this.classList.remove('open');
      document.body.style.overflowY = 'auto';
      overlay.style.visibility = 'hidden';
      overlay.style.opacity = '0';
      this.trigger?.focus();
    }
  }

  customElements.define('ui-account-drawer', AccountDrawer);
}

if (!window.accountFormsReady) {
  window.accountFormsReady = true;

  const revealFormFeedback = () => {
    const feedback = document.querySelector('[data-form-has-errors], ui-account-drawer .form-feedback[role="status"]');

    if (!feedback) return;

    feedback.closest('ui-account-drawer')?.open();
    feedback.focus();
  };

  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('.password-toggle');

    if (!toggle) return;

    const input = toggle.closest('.password-field').querySelector('input');
    const isHidden = input.type === 'password';

    input.type = isHidden ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(isHidden));
    toggle.setAttribute('aria-label', isHidden ? toggle.dataset.labelHide : toggle.dataset.labelShow);
    toggle.querySelector('ion-icon').setAttribute('name', isHidden ? 'eye-off-outline' : 'eye-outline');
  });

  document.addEventListener('submit', (event) => {
    const message = event.submitter?.dataset.confirmMessage;

    if (message && !window.confirm(message)) event.preventDefault();
  });

  document.addEventListener('submit', (event) => {
    const phoneFieldset = event.target.querySelector('[data-phone-fieldset]');

    if (phoneFieldset?.validatePhone && !phoneFieldset.validatePhone()) event.preventDefault();
  });

  revealFormFeedback();
}
