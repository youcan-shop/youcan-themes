if (!customElements.get("yc-phone-validation")) {
  class PhoneValidation extends HTMLElement {
    static DEFAULT_COUNTRY_CODE = "MA";
    static CUSTOMER_COUNTRY_CODE = CUSTOMER_COUNTRY_CODE || PhoneValidation.DEFAULT_COUNTRY_CODE;
    
    constructor() {
      super();

      this.phoneCombobox = this.querySelector("[data-combobox-country-code]");
      this.phoneDisplayedCountryCode = this.phoneCombobox.querySelector("yc-combobox-value");
      this.phoneNumber = this.querySelector("[data-phone-number]");
      this.phoneHiddenInput = this.querySelector("[data-phone-hidden-input]");
      this.phoneErrorElement = this.querySelector("[data-phone-error]");

      this.touched = false;
    }

    async connectedCallback() {
      if (!this.validateElements()) return;
      
      await this.buildCountryCodeOptions();
      this.attachListeners();
      this.applyInitialValue();
    }

    applyInitialValue() {
      const value = (this.dataset.initialValue || "").trim();

      if (!value) return;

      this.phoneHiddenInput.value = value;
      this.phoneNumber.value = value;
      this.syncCountryCodeFromInput();
    }

    validateElements() {
      return (
        this.phoneCombobox &&
        this.phoneNumber &&
        this.phoneHiddenInput
      );
    }

    async buildCountryCodeOptions() {
      try {
        const { countries } = await window.storeMarketCountries;
        if (!countries || !countries.length) return;

        const content = this.phoneCombobox.querySelector("yc-combobox-content");

        countries.forEach((country) => {
          const isSelected = country.code === PhoneValidation.CUSTOMER_COUNTRY_CODE;

          content.insertAdjacentHTML(
            "beforeend",
            `<yc-combobox-item value="${country.phone}" data-value="${country.code}" ${isSelected ? "checked" : ""}>
              <span class="fi fi-${country.code.toLowerCase()}"></span>
              <span>${country.name} <bdo dir="ltr">(+${country.phone})</bdo></span>
            </yc-combobox-item>`
          );
        });

        this.phoneCombobox.setup(content.querySelectorAll("yc-combobox-item"), this.onCountryChange.bind(this));
        
        this.displaySelectedCountryCode();
      } catch (e) {
        console.error("Failed to populate countries", e);
      }
    }

    displaySelectedCountryCode() {
      const selectedOption = this.phoneCombobox.querySelector('input[type="radio"]:checked');

      if (selectedOption) {
        const countryCode = selectedOption.dataset.value.toLowerCase();

        this.phoneDisplayedCountryCode.innerHTML = `
          <span class="fi fi-${countryCode}"></span>
          <bdo dir="ltr">+${selectedOption.value}</bdo>
        `;
      }
    }

    onCountryChange() {
      this.touched = true;
      this.displaySelectedCountryCode();
      this.toggleError(false);
      this.updatePhoneField();
    }

    getFullPhoneNumber() {
      const countryCode = this.phoneDisplayedCountryCode.querySelector("bdo")?.textContent;
      const nationalNumber = this.phoneNumber.value.trim();

      if (!nationalNumber) return "";
      if (nationalNumber.startsWith("+")) return nationalNumber;
      if (!countryCode) return "";

      return `${countryCode}${nationalNumber}`;
    }

    toggleError(show) {
      if (this.phoneErrorElement) {
        this.phoneErrorElement.style.display = show ? "block" : "none";
      }
    }

    updatePhoneField() {
      const fullNumber = this.getFullPhoneNumber();

      if (!fullNumber) {
        this.phoneHiddenInput.value = "";
        return;
      }

      try {
        const parsed = libphonenumber.parsePhoneNumber(fullNumber);
        if (parsed && parsed.isValid()) {
          this.phoneHiddenInput.value = parsed.number;
          this.toggleError(false);
        } else {
          this.phoneHiddenInput.value = "";
          this.toggleError(true);
        }
      } catch (e) {
        this.phoneHiddenInput.value = "";
        this.toggleError(true);
      }
    }

    syncCountryCodeFromInput() {
      const inputValue = this.phoneNumber.value.trim();
      if (!inputValue.startsWith("+")) return;

      try {
        const parsed = libphonenumber.parsePhoneNumberFromString(inputValue);
        if (parsed) {
          this.phoneNumber.value = parsed.nationalNumber;
          
          const matchingOption = Array.from(this.phoneCombobox.querySelectorAll('input[type="radio"]'))
            .find(input => input.value === parsed.countryCallingCode);

          if (matchingOption) {
            matchingOption.checked = true;
            
            this.displaySelectedCountryCode();
          }
        }
      } catch (e) {
        // Ignore parsing errors during typing
      }
    }

    attachListeners() {
      this.phoneNumber.addEventListener("input", () => {
        this.touched = true;
        this.toggleError(false);
        this.syncCountryCodeFromInput();
      });

      this.phoneNumber.addEventListener("blur", () => {
        if (this.touched) this.updatePhoneField();
      });
    }
  }

  customElements.define("yc-phone-validation", PhoneValidation);
}
