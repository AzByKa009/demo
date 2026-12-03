/* Подставляет реквизиты из config.js в политику и согласие */
(() => {
  const S = window.SITE; if (!S) return;
  const map = { legalName: S.brand.legalName, inn: S.legal.inn, ogrn: S.legal.ogrn, legalAddress: S.legal.legalAddress, email: S.contacts.email };
  document.querySelectorAll('[data-k]').forEach((el) => { if (map[el.dataset.k]) el.textContent = map[el.dataset.k]; });
})();
