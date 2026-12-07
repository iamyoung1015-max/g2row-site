  /* ------------------------------------------------ 9) 솔루션·장비 탭 */
  var tabs = $$('.tab[role="tab"]');
  if (tabs.length) {
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });

    function selectTab(i, updateUrl) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        if (panels[k]) panels[k].hidden = !on;
      });
      markNavTab(i);
      if (updateUrl) {
        var hash = i === 1 ? "#hardware" : "#solution";
        if (window.history && history.replaceState) history.replaceState(null, "", hash);
        else window.location.hash = hash;
      }
    }

    /* 상단 메뉴의 「솔루션」·「장비」 현재 위치를 지금 탭에 맞춘다. */
    function markNavTab(i) {
      var key = i === 1 ? "hardware" : "solutions";
      $$(".nav__link[data-nav]").forEach(function (a) {
        var k = a.getAttribute("data-nav");
        if (k !== "solutions" && k !== "hardware") return;
        if (k === key) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
    }

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { selectTab(i, true); });
      t.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        var n = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        selectTab(n, true);
        tabs[n].focus();
      });
    });

    var wantHardware = window.location.hash === "#hardware" ||
      new URLSearchParams(window.location.search).get("tab") === "hardware";
    if (wantHardware) selectTab(1, false);
    else markNavTab(0);

    /* 같은 페이지 안에서 상단 메뉴의 「장비」·「솔루션」을 눌러도 탭이 따라간다. */
    window.addEventListener("hashchange", function () {
      var h = window.location.hash;
      if (h === "#hardware") selectTab(1, false);
      else if (h === "#solution") selectTab(0, false);
    });
  }

