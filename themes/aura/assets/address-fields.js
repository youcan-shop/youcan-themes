if (!customElements.get('ui-address-fields')) {
  class AddressFields extends HTMLElement {
    connectedCallback() {
      this.country = this.querySelector("[data-address-field='country']");
      this.region = this.querySelector("[data-address-field='region']");
      this.regionWrapper = this.querySelector('[data-address-region]');

      if (!this.country || !this.region || !this.regionWrapper) return;

      this.lastRequestId = 0;
      this.country.addEventListener('change', () => this.setUpRegions());
      this.setUpCountries();
    }

    async setUpCountries() {
      try {
        const { countries } = await window.storeMarketCountries;
        if (!countries || !countries.length) return;

        const selectedCountry = [this.dataset.country, CUSTOMER_COUNTRY_CODE].find((code) =>
          countries.some((country) => country.code === code)
        );

        this.setUpOptions(
          this.country,
          countries.map((country) => ({ label: country.name, value: country.code })),
          selectedCountry || countries[0].code
        );
        await this.setUpRegions(this.dataset.region);
      } catch (error) {
        console.error('Failed to populate countries', error);
      }
    }

    async setUpRegions(selectedRegion) {
      const requestId = ++this.lastRequestId;

      this.region.disabled = true;

      try {
        const { states } = await this.fetchRegions(this.country.value);
        if (requestId !== this.lastRequestId) return;

        this.setUpOptions(
          this.region,
          (states || []).map((state) => ({ label: state.name, value: state.name })),
          selectedRegion
        );
      } catch (error) {
        if (requestId === this.lastRequestId && !selectedRegion) this.region.innerHTML = '';
        console.error('Failed to populate regions', error);
      } finally {
        if (requestId === this.lastRequestId) {
          this.region.disabled = false;
          this.regionWrapper.hidden = !this.region.options.length;
        }
      }
    }

    fetchRegions(countryCode) {
      const locale = document.documentElement.lang || 'en';
      const key = `${countryCode}_${locale}`;

      if (!window.storeRegions[key]) {
        window.storeRegions[key] = youcanjs.misc.getCountryRegions(countryCode, locale).catch((error) => {
          delete window.storeRegions[key];
          throw error;
        });
      }

      return window.storeRegions[key];
    }

    setUpOptions(select, options, selectedValue) {
      select.innerHTML = '';

      options.forEach(({ label, value }) => {
        select.add(new Option(label, value, false, value === selectedValue));
      });
    }
  }

  customElements.define('ui-address-fields', AddressFields);
}
