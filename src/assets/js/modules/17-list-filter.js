  /* ------------------------------------ 13) 목록 탭·필터 — ?type= 동기화 */
  $$("[data-tabs]").forEach(function (root) {
    var tabs = $$("[data-tab]", root);
    var panels = $$("[data-panel]", root);
    var chips = $$("[data-filter]", root);
    if (!tabs.length || !panels.length) return;

    function filterCards(key) {
      $$(".pcard[data-tags]", root).forEach(function (card) {
        var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
        card.hidden = key !== "all" && tags.indexOf(key) < 0;
      });
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", c.getAttribute("data-filter") === key ? "true" : "false");
      });
    }

    function show(key, push) {
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-tab") === key;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p) {
        p.hidden = p.getAttribute("data-panel") !== key;
      });
      var chipsBox = $(".filters", root);
      var active = panels.filter(function (p) { return p.getAttribute("data-panel") === key; })[0];
      if (chipsBox) chipsBox.hidden = !active || !$$(".pcard[data-tags]", active).length;
      filterCards("all");
      if (push && window.history && history.replaceState) {
        history.replaceState(null, "", location.pathname + "?type=" + key + location.hash);
      }
    }

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(t.getAttribute("data-tab"), true); });
      t.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (!next) return;
        e.preventDefault();
        next.focus();
        show(next.getAttribute("data-tab"), true);
      });
    });

    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        filterCards(c.getAttribute("data-filter"));
      });
    });

    var m = location.search.match(/[?&]type=([a-z-]+)/);
    var initial = (m && m[1]) || root.getAttribute("data-default") || tabs[0].getAttribute("data-tab");
    if (!panels.some(function (p) { return p.getAttribute("data-panel") === initial; })) {
      initial = tabs[0].getAttribute("data-tab");
    }
    show(initial, false);
  });
