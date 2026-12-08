  /* --------------------- 11-3) 페이지 안의 'AI 상담' 버튼 (상품 하단 바가 없는 페이지) */
  if (!pctaBar) {
    $$("[data-ai-open]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        if (aiOpenBtn) aiOpenBtn.click();
      });
    });
  }

