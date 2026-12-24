if (!customElements.get("yc-address-fields")) {
  class AddressFields extends HTMLElement {
    connectedCallback() {
      if (this.country) return;

      this.country = this.querySelector("yc-combobox[data-address-country]");
      this.region = this.querySelector("yc-combobox[data-address-region]");
      this.regionField = this.querySelector("[data-address-region-field]");
      if (!this.country || !this.region) return;

      this.loadId = 0;
      this.loadCountries();
    }

    get countryCode() {
      return this.country.querySelector('input[type="radio"]:checked')?.value || "";
    }

    async loadCountries() {
      const countries = (await window.storeMarketCountries)?.countries || [];
      if (!countries.length) return;

      const codes = countries.map((country) => country.code);
      const customer = typeof CUSTOMER_COUNTRY_CODE !== "undefined" ? CUSTOMER_COUNTRY_CODE : "";
      const selected = [this.dataset.country, customer].find((code) => codes.includes(code)) || codes[0];

      this.fill(
        this.country,
        countries.map(({ code, name, nameTrans }) => ({ value: code, label: name, translations: nameTrans })),
        selected,
        () => this.loadRegions(),
      );
      await this.loadRegions(this.dataset.region);
    }

    async loadRegions(selected = "") {
      const loadId = ++this.loadId;
      const countryCode = this.countryCode;
      const locale = document.documentElement.lang || "en";
      const key = `${countryCode}_${locale}`;

      window.storeRegions ??= {};
      window.storeRegions[key] ??= youcanjs.misc.getCountryRegions(countryCode, locale);
      this.setLoading(this.region, true);

      try {
        const states = (await window.storeRegions[key])?.states || [];
        if (loadId === this.loadId) this.fill(this.region, states.map(({ name }) => ({ value: name, label: name })), selected);
      } catch (error) {
        delete window.storeRegions[key];
        if (loadId === this.loadId && !selected) this.fill(this.region, [], "");
        console.warn("Regions could not be loaded.", error);
      } finally {
        if (loadId === this.loadId) {
          this.setLoading(this.region, false);
          this.regionField.hidden = !this.region.querySelector('input[type="radio"]');
        }
      }
    }

    fill(combobox, options, selected, onChange) {
      const content = combobox.querySelector("yc-combobox-content");
      const search = content.querySelector('input[type="search"]');
      const checked = options.some((option) => option.value === selected) ? selected : options[0]?.value;

      content.replaceChildren(...(search ? [search] : []));

      const items = options.map(({ value, label, translations }) => {
        const item = document.createElement("yc-combobox-item");
        item.setAttribute("value", value);
        item.setAttribute("data-value", value);
        item.textContent = label;
        if (value === checked) item.setAttribute("checked", "");
        if (combobox.hasAttribute("required")) item.setAttribute("required", "");
        if (translations?.en) ["en", "fr", "ar"].forEach((lang) => item.setAttribute(lang, translations[lang] || label));
        return item;
      });

      content.append(...items);
      if (!items.length) combobox.querySelector("yc-combobox-value").textContent = "";
      combobox.setup(items, onChange);
    }

    setLoading(combobox, isLoading) {
      combobox.querySelector("yc-combobox-trigger").setAttribute("aria-disabled", isLoading);
    }
  }

  customElements.define("yc-address-fields", AddressFields);
}
