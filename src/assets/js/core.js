  var CFG = window.G2ROW_CONFIG || {};
  document.documentElement.classList.add("js");

  /* ---------------------------------------------------------------- util */
  function won(n) {
    return Number(n).toLocaleString("ko-KR") + "원";
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

