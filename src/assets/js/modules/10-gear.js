  /* ------------------------------------------- 10) 추천 장비 (제휴 링크)
     섹션(#recommended-gear)은 2026-12-06 /solutions/ 의 「서버 장비 구매」 탭을 없애면서 빠졌다.
     /gear/ 쪽에 다시 넣을 때 이 블록을 그대로 쓴다(섹션이 없으면 아무 일도 하지 않는다). */
  var gearSec = $("#recommended-gear");
  var gearGrid = $("[data-gear-grid]");
  if (gearSec && gearGrid) {
    var GEAR = Array.isArray(CFG.RECOMMENDED_GEAR) ? CFG.RECOMMENDED_GEAR : [];
    var GEAR_CATS = Array.isArray(CFG.RECOMMENDED_GEAR_CATS) ? CFG.RECOMMENDED_GEAR_CATS : [];
    var gearFilterBox = $("[data-gear-filters]");
    var gearPending = $("[data-gear-pending]");

    function gearCatLabel(key) {
      for (var i = 0; i < GEAR_CATS.length; i++) {
        if (GEAR_CATS[i].key === key) return GEAR_CATS[i].label;
      }
      return "";
    }

    function node(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    }

    /* 제휴 링크 — sponsored 표기(검색엔진 유료 링크 고지) + 새 창 */
    function gearLink(g, url, label) {
      var a = node("a", "btn btn--ghost btn--sm", label);
      a.href = /^https:\/\//.test(url) ? url : "#";  // 제휴 링크는 https 주소만 (javascript: 등 차단)
      a.target = "_blank";
      a.rel = "noopener noreferrer sponsored";
      return a;
    }

    function gearCard(g) {
      var card = node("article", "card gear-card");
      card.setAttribute("data-cat", g.cat || "");

      if (gearCatLabel(g.cat)) {
        var tags = node("div", "card__tags");
        tags.appendChild(node("span", "tag", gearCatLabel(g.cat)));
        card.appendChild(tags);
      }

      card.appendChild(node("h4", "card__title mt-12", g.title || ""));
      if (g.reason) card.appendChild(node("p", "card__desc", g.reason));
      if (g.model) card.appendChild(node("p", "gear__model", "추천 모델 — " + g.model));
      if (g.price) {
        var price = node("p", "gear__price", g.price);
        price.appendChild(node("small", "", "부가세 별도 · 모델·판매처에 따라 다름"));
        card.appendChild(price);
      }

      var foot = node("div", "card__foot gear__actions");
      var linked = false;
      if (g.coupangUrl) { foot.appendChild(gearLink(g, g.coupangUrl, "쿠팡에서 보기")); linked = true; }
      if (g.naverUrl) { foot.appendChild(gearLink(g, g.naverUrl, "네이버에서 보기")); linked = true; }
      if (!linked) {
        var ask = node("a", "btn btn--ghost btn--sm", "추천 모델 상담");
        ask.href = "/contact/?item=gear-" + encodeURIComponent(g.id || "");
        foot.appendChild(ask);
      }
      card.appendChild(foot);
      return card;
    }

    if (GEAR.length) {
      GEAR.forEach(function (g) { gearGrid.appendChild(gearCard(g)); });

      /* 필터 — 「전체」 + 카테고리(config.js 의 순서대로) */
      var usedCats = [];
      GEAR.forEach(function (g) {
        if (g.cat && usedCats.indexOf(g.cat) < 0 && gearCatLabel(g.cat)) usedCats.push(g.cat);
      });
      var gearFilters = [{ key: "all", label: "전체" }].concat(
        GEAR_CATS.filter(function (c) { return usedCats.indexOf(c.key) >= 0; })
      );

      function applyGearFilter(key) {
        $$(".gear__filter", gearFilterBox).forEach(function (b) {
          b.setAttribute("aria-pressed", b.getAttribute("data-gear-filter") === key ? "true" : "false");
        });
        $$(".gear-card", gearGrid).forEach(function (c) {
          c.hidden = key !== "all" && c.getAttribute("data-cat") !== key;
        });
      }

      if (gearFilterBox) {
        gearFilters.forEach(function (f) {
          var b = node("button", "gear__filter", f.label);
          b.type = "button";
          b.setAttribute("data-gear-filter", f.key);
          b.setAttribute("aria-pressed", f.key === "all" ? "true" : "false");
          b.addEventListener("click", function () { applyGearFilter(f.key); });
          gearFilterBox.appendChild(b);
        });
      }

      /* 아직 구매 링크가 하나도 없으면 한 줄 안내 */
      var anyLink = GEAR.some(function (g) { return g.coupangUrl || g.naverUrl; });
      if (gearPending && !anyLink) gearPending.hidden = false;

      gearSec.hidden = false;

      /* 페이드 등장 — 목록이 JS로 만들어지므로 여기서 관찰한다 */
      var gearCards = $$(".gear-card", gearGrid);
      if (reduce || !("IntersectionObserver" in window)) {
        /* 모션 최소화·미지원 브라우저는 그대로 표시 */
      } else {
        var gio = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) {
              e.target.classList.add("is-visible");
              gio.unobserve(e.target);
            }
          });
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
        gearCards.forEach(function (c) {
          c.classList.add("reveal");
          gio.observe(c);
        });
      }
    }
  }

