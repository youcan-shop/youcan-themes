if (!customElements.get("ui-address-fields")) {
  class AddressFields extends HTMLElement {
    connectedCallback() {
      if (this.country) return;

      this.country = this.querySelector("[data-address-country]");
      this.region = this.querySelector("[data-address-region]");
      if (!this.country || !this.region) return;

      this.loadId = 0;
      this.country.addEventListener("change", () => this.loadRegions());
      this.loadCountries();
    }

    async loadCountries() {
      const countries = (await window.storeMarketCountries)?.countries || [];
      if (!countries.length) return;

      const codes = countries.map((country) => country.code);
      const customer = typeof CUSTOMER_COUNTRY_CODE !== "undefined" ? CUSTOMER_COUNTRY_CODE : "";
      const selected = [this.dataset.country, customer].find((code) => codes.includes(code)) || codes[0];

      this.fill(this.country, countries.map(({ code, name }) => [code, name]), selected);
      await this.loadRegions(this.dataset.region);
    }

    async loadRegions(selected = "") {
      const loadId = ++this.loadId;
      const locale = document.documentElement.lang || "en";
      const key = `${this.country.value}_${locale}`;

      window.storeRegions ??= {};
      window.storeRegions[key] ??= youcanjs.misc.getCountryRegions(this.country.value, locale);
      this.region.disabled = true;

      try {
        const states = (await window.storeRegions[key])?.states || [];
        if (loadId === this.loadId) this.fill(this.region, states.map(({ name }) => [name, name]), selected);
      } catch (error) {
        delete window.storeRegions[key];
        // Keep the saved region on first load, drop the previous country's regions otherwise
        if (loadId === this.loadId && !selected) this.region.replaceChildren();
        console.warn("Regions could not be loaded.", error);
      } finally {
        if (loadId === this.loadId) {
          this.region.disabled = false;
          this.querySelector("[data-address-region-field]").hidden = !this.region.options.length;
        }
      }
    }

    fill(select, options, selected) {
      select.replaceChildren(...options.map(([value, label]) => new Option(label, value, false, value === selected)));
    }
  }

  customElements.define("ui-address-fields", AddressFields);
}
