(function () {
  window.utils = {
    formatCurrency: (amount, locale = undefined, currency = "USD") => {
      return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
    },
    formatDate: (date, locale = undefined, options = {}) => {
      const d = new Date(date);
      return d.toLocaleDateString(locale, options);
    },
    getTodayISO: () => new Date().toISOString(),
    // Simple helpers
    showMessage: (text) => alert(text),
    // You can extend with localStorage wrappers, etc.
  };
})();