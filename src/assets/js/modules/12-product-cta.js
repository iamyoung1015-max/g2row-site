  /* ------------------------- 11-2) 상품 상세 하단 고정 CTA (D-9 / 2026-12-07) */
  var pctaBar = $("#pcta");
  if (pctaBar) {
    // 같은 상담 창을 연다 — 본문 /contact/ 링크를 페이지당 1개로 두기 위한 처리
    $$("[data-ai-open]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        if (aiOpenBtn) aiOpenBtn.click();
      });
    });
    // 스크롤하면 내려온다. JS가 없으면 처음부터 보인다(본문 가림은 CSS 여백으로 처리)
    var pctaOn = false;
    document.body.classList.add("is-sticky-ready");
    var pctaSync = function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      var on = y > 260;
      if (on === pctaOn) return;
      pctaOn = on;
      pctaBar.classList.toggle("is-on", on);
    };
    pctaSync();
    window.addEventListener("scroll", pctaSync, { passive: true });
  }

