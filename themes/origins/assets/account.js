if (!customElements.get("yc-account-tabs")) {
  class AccountTabs extends HTMLElement {
    connectedCallback() {
      this.links = [...this.querySelectorAll("[data-account-tab]")];

      this.links.forEach((link) => {
        link.addEventListener("click", (event) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          this.show(link.dataset.accountTab);
          link.closest("details")?.removeAttribute("open");
          history.replaceState(null, "", link.getAttribute("href"));
        });
      });

      window.addEventListener("hashchange", () => this.show(this.fromLocation()));
      this.show(this.fromLocation());
    }

    fromLocation() {
      if (window.location.hash === "#account") return "account";
      if (window.location.hash === "#orders") return "orders";
      return /[?&]page/.test(window.location.search) ? "orders" : "account";
    }

    show(tab) {
      this.dataset.tab = tab;
      this.links.forEach((link) => {
        if (link.dataset.accountTab === tab) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    }
  }

  customElements.define("yc-account-tabs", AccountTabs);
}

if (!window.accountFormsReady) {
  window.accountFormsReady = true;

  // Re-open the drawer holding a form error / success message after the page reload, and focus it
  const revealFormFeedback = () => {
    const feedback = document.querySelector('[data-form-has-errors], yc-drawer .form-feedback[role="status"]');
    if (!feedback) return;

    const drawer = feedback.closest("yc-drawer");
    if (drawer) typeof drawer.open === "function" ? drawer.open() : (drawer.dataset.hidden = "false");
    requestAnimationFrame(() => feedback.focus());
  };

  document.addEventListener("click", (event) => {
    document.querySelectorAll(".account-nav details[open]").forEach((menu) => {
      if (!menu.contains(event.target)) menu.removeAttribute("open");
    });
  });

  document.addEventListener("click", (event) => {
    const toggle = event.target.closest?.(".password-toggle");
    const input = toggle?.closest(".password-field")?.querySelector("input");
    if (!input) return;

    const show = input.type === "password";
    input.type = show ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(show));
    toggle.setAttribute("aria-label", show ? toggle.dataset.labelHide : toggle.dataset.labelShow);
    toggle.querySelector('[data-icon="show"]').hidden = show;
    toggle.querySelector('[data-icon="hide"]').hidden = !show;
  });

  document.addEventListener("submit", (event) => {
    const trigger = event.submitter?.closest("[data-confirm-message]");
    if (trigger && !window.confirm(trigger.dataset.confirmMessage)) event.preventDefault();
  });

  // The server does not check the phone format: block the submit while the typed number is invalid
  document.addEventListener("submit", (event) => {
    const phone = event.target.querySelector?.("yc-phone-validation");
    if (!phone?.phoneNumber) return;

    if (phone.touched) phone.updatePhoneField();
    if (phone.phoneNumber.value.trim() !== "" && phone.phoneHiddenInput.value === "") {
      event.preventDefault();
      phone.toggleError(true);
      phone.phoneNumber.focus();
    }
  });

  // Mobile page picker: open the (scrollable) sheet on the current page, not on page 1
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.(".account-card .pages-selector [data-trigger]");
    const sheet = trigger?.closest("yc-modal")?.querySelector("yc-modal-content");
    const current = sheet?.querySelector("[data-checked]");
    if (!current) return;

    requestAnimationFrame(() => {
      const offset = current.getBoundingClientRect().top - sheet.getBoundingClientRect().top;
      sheet.scrollTop += offset - (sheet.clientHeight - current.offsetHeight) / 2;
    });
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", revealFormFeedback);
  } else {
    revealFormFeedback();
  }
}
