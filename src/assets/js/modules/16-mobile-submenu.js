  /* ------------------------------------------- 12) 모바일 하위 메뉴 접기/폴기 */
  $$(".mobile-menu__toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      var sub = document.getElementById(btn.getAttribute("aria-controls"));
      if (sub) sub.hidden = open;
    });
  });

