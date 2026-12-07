  /* ==================================================================
     공통 — 모든 모듈(modules/*.js)이 함께 쓰는 값과 도구. 모듈보다 먼저 실행된다.
       CFG    : config/public.js 의 설정값 (window.G2ROW_CONFIG)
       $ / $$ : 선택자로 요소 하나 / 여러 개 찾기
       won    : 숫자 → "1,000원"
       reduce : 사용자가 '동작 줄이기'를 켰는지 (켜져 있으면 자동 넘김·애니메이션 생략)
     ================================================================== */
  var CFG = window.G2ROW_CONFIG || {};
  document.documentElement.classList.add("js");

  /* ---------------------------------------------------------------- util */
  function won(n) {
    return Number(n).toLocaleString("ko-KR") + "원";
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

