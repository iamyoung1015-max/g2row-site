/* =========================================================================
   G2ROW 3980 — 업종별 체험하기 (/experience/{industry}/)
   2026-12-06 신규. 화면에 생성된 마크업만 조작한다(데이터 생성은 빌드 단계).
   - STEP 1 기능 체크 → STEP 3 견적 요약을 즉시 다시 계산
   - STEP 2 앱 목업: 탭 전환 · 행 선택 · 현장 입력 추가 · AI 비서 시뮬레이션
   - 저장은 하지 않는다(새로고침하면 초기화). 외부 요청 0건.
   ========================================================================= */
(function () {
  "use strict";

  // 체험 데이터는 페이지 안 <script type="application/json" id="exp-data"> 에 있다
  // (실행되는 인라인 스크립트를 쓰지 않는다 — CSP script-src 'self')
  var D = null;
  var dataEl = document.getElementById("exp-data");
  try { D = dataEl ? JSON.parse(dataEl.textContent) : null; } catch (e) { D = null; }
  if (!D) return;

  // 막대 그래프 너비 — 마크업의 data-w(%) 를 적용한다 (인라인 style 대신)
  Array.prototype.forEach.call(document.querySelectorAll(".bar__fill[data-w]"), function (el) {
    var w = parseFloat(el.getAttribute("data-w"));
    if (w >= 0 && w <= 100) el.style.width = w + "%";
  });

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ------------------------------------------------------------ 토스트 */
  var toastEl = $(".toast");
  var toastTimer = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("is-on"); }, 2200);
  }

  /* ------------------------------------------------------- STEP 2 탭 전환 */
  var tabs = $$(".app__tab");
  var sideTabs = $$(".app__sideitem[data-tab]");
  var views = $$(".app__view[data-panel]");

  function showTab(key, focus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === key;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    sideTabs.forEach(function (s) {
      s.setAttribute("aria-selected", s.getAttribute("data-tab") === key ? "true" : "false");
    });
    views.forEach(function (v) {
      var on = v.getAttribute("data-panel") === key;
      if (on) { v.removeAttribute("hidden"); } else { v.setAttribute("hidden", ""); }
    });
  }

  tabs.forEach(function (t) {
    t.addEventListener("click", function () { showTab(t.getAttribute("data-tab")); });
    t.addEventListener("keydown", function (e) {
      var i = tabs.indexOf(t);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var n = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        showTab(tabs[n].getAttribute("data-tab"), true);
      }
    });
  });
  sideTabs.forEach(function (s) {
    s.addEventListener("click", function () { showTab(s.getAttribute("data-tab")); });
  });
  if (tabs.length) showTab(tabs[0].getAttribute("data-tab"));

  /* --------------------------------------------------- STEP 1 기능 체크 */
  var checks = $$(".exp-check__item input[type=checkbox]");
  var quoteRows = $("#quote-rows");
  var quoteNone = $("#quote-none");
  var outBase = $("#q-base");
  var outOpt = $("#q-opt");
  var outDev = $("#q-dev");
  var outWeeks = $("#q-weeks");
  var outTotal = $("#q-total");
  var barCount = $("#bar-count");
  var barFacts = $("#bar-facts");

  function fmt(n) { return Number(n).toLocaleString("ko-KR"); }

  function selected() {
    return checks.filter(function (c) { return c.checked; }).map(function (c) {
      var item = c.closest(".exp-check__item");
      return {
        id: c.value,
        name: item.getAttribute("data-name"),
        group: item.getAttribute("data-group"),
        price: item.getAttribute("data-price"),
        add: Number(item.getAttribute("data-add") || 0),
        weeks: Number(item.getAttribute("data-weeks") || 0)
      };
    });
  }

  var GROUP_LABEL = { base: "기본 포함", opt: "선택 모듈", dev: "추가 개발" };

  function updateSummary() {
    var sel = selected();
    var base = sel.filter(function (s) { return s.group === "base"; }).length;
    var opt = sel.filter(function (s) { return s.group === "opt"; });
    var dev = sel.filter(function (s) { return s.group === "dev"; });

    if (barCount) barCount.textContent = String(sel.length);
    if (barFacts) {
      barFacts.innerHTML = "";
      [["기본 포함", base], ["선택 모듈", opt.length], ["추가 개발", dev.length]].forEach(function (p) {
        var s = document.createElement("span");
        s.className = "chip";
        s.textContent = p[0] + " " + p[1];
        barFacts.appendChild(s);
      });
    }

    if (outBase) outBase.textContent = fmt(D.package.price) + "만 원~";
    if (outOpt) outOpt.textContent = opt.length ? "+" + fmt(opt.reduce(function (a, b) { return a + b.add; }, 0)) + "만 원~" : "—";
    if (outDev) outDev.textContent = dev.length ? dev.length + "건 (맞춤 견적)" : "—";

    var addWeeks = sel.reduce(function (a, b) { return a + b.weeks; }, 0);
    if (outWeeks) outWeeks.textContent = (D.package.weeks[0] + addWeeks) + "~" + (D.package.weeks[1] + addWeeks) + "주";

    var total = D.package.price + opt.reduce(function (a, b) { return a + b.add; }, 0);
    if (outTotal) outTotal.textContent = fmt(total) + "만 원~";

    if (quoteRows) {
      quoteRows.innerHTML = "";
      if (!sel.length) {
        if (quoteNone) quoteNone.removeAttribute("hidden");
      } else {
        if (quoteNone) quoteNone.setAttribute("hidden", "");
        sel.forEach(function (s) {
          var tr = document.createElement("tr");
          var th = document.createElement("td");
          th.setAttribute("data-label", "기능");
          th.textContent = s.name;
          var g = document.createElement("td");
          g.setAttribute("data-label", "구분");
          g.textContent = GROUP_LABEL[s.group] || s.group;
          var p = document.createElement("td");
          p.className = "num";
          p.setAttribute("data-label", "예상 범위");
          p.textContent = s.price;
          tr.appendChild(th); tr.appendChild(g); tr.appendChild(p);
          quoteRows.appendChild(tr);
        });
      }
    }
  }

  checks.forEach(function (c) { c.addEventListener("change", updateSummary); });
  updateSummary();

  var toQuote = $("#bar-quote");
  if (toQuote) {
    toQuote.addEventListener("click", function () {
      var sec = $("#step3");
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  /* ------------------------------------------------ STEP 2 · 현장 입력 */
  var fieldTable = $("#field-table");
  var fieldRows = fieldTable ? $$("tbody tr", fieldTable) : [];
  var filters = $$(".filter[data-filter]");
  var detail = $("#field-detail");
  var detailTitle = $("#field-detail-title");
  var detailChip = $("#field-detail-chip");
  var detailBody = $("#field-detail-body");
  var actWrap = $("#field-acts");

  function statusChip(status) {
    var cls = { "대기": "st--wait", "진행": "st--run", "완료": "st--ok", "보류": "st--bad", "반려": "st--bad" }[status] || "st--mute";
    return 'st ' + cls;
  }

  function selectRow(tr) {
    if (!tr) return;
    fieldRows.forEach(function (r) { r.setAttribute("aria-selected", r === tr ? "true" : "false"); });
    if (!detail) return;
    detail.removeAttribute("hidden");
    if (detailTitle) {
      var firstCell = $("td", tr);
      detailTitle.textContent = tr.getAttribute("data-title") ||
        (firstCell ? firstCell.textContent.trim() : "선택한 건");
    }
    var stCell = $('td[data-col="status"]', tr);
    var st = tr.getAttribute("data-status") || (stCell ? stCell.getAttribute("data-status-text") || stCell.textContent.trim() : "");
    tr.setAttribute("data-status", st);
    if (detailChip) {
      detailChip.className = statusChip(st);
      detailChip.textContent = st;
    }
    if (detailBody) {
      detailBody.innerHTML = "";
      $$("td[data-label]", tr).forEach(function (td) {
        var row = document.createElement("div");
        row.className = "frow";
        var dt = document.createElement("dt");
        dt.textContent = td.getAttribute("data-label");
        var dd = document.createElement("dd");
        dd.textContent = td.textContent.trim();
        if (td.getAttribute("data-strong") === "1") dd.className = "strong";
        row.appendChild(dt); row.appendChild(dd);
        detailBody.appendChild(row);
      });
    }
    if (actWrap) {
      $$("button", actWrap).forEach(function (b) {
        var to = b.getAttribute("data-to");
        b.disabled = !to || to === st;
      });
    }
  }

  function setStatus(tr, to) {
    var cell = $('td[data-col="status"]', tr);
    if (cell) {
      var label = cell.getAttribute("data-status-text") || cell.textContent.trim();
      cell.innerHTML = "";
      var span = document.createElement("span");
      span.className = statusChip(to);
      span.textContent = to;
      cell.appendChild(span);
      cell.setAttribute("data-status-text", to);
    }
    tr.setAttribute("data-status", to);
    var chip = detailChip;
    if (chip) { chip.className = statusChip(to); chip.textContent = to; }
  }

  fieldRows.forEach(function (tr) {
    tr.addEventListener("click", function () { selectRow(tr); });
    var btn = $("button.rowbtn", tr);
    if (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        selectRow(tr);
        tr.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  });

  if (actWrap) {
    $$("button", actWrap).forEach(function (b) {
      b.addEventListener("click", function () {
        var tr = fieldRows.filter(function (r) { return r.getAttribute("aria-selected") === "true"; })[0];
        if (!tr) { toast("먼저 목록에서 한 건을 골라 주세요."); return; }
        var to = b.getAttribute("data-to");
        var label = b.textContent.trim();
        setStatus(tr, to);
        selectRow(tr);
        toast("체험 모드 · " + (tr.getAttribute("data-title") || "선택한 건") + " → " + label + " (저장되지 않습니다)");
      });
    });
  }

  filters.forEach(function (f) {
    f.addEventListener("click", function () {
      var key = f.getAttribute("data-filter");
      filters.forEach(function (o) { o.setAttribute("aria-pressed", o === f ? "true" : "false"); });
      fieldRows.forEach(function (tr) {
        var show = key === "전체" || tr.getAttribute("data-status") === key;
        tr.hidden = !show;
      });
      var first = fieldRows.filter(function (r) { return !r.hidden; })[0];
      if (first) selectRow(first);
    });
  });
  if (fieldRows.length) selectRow(fieldRows[0]);

  /* 현장 입력 폼 — 세션 메모리에만 추가 */
  var addForm = $("#field-form");
  if (addForm && fieldTable) {
    addForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var tbody = $("tbody", fieldTable);
      var heads = $$("thead th", fieldTable);
      var tr = document.createElement("tr");
      var seq = tbody.children.length + 1;
      var title = "신규-" + String(seq).padStart(3, "0");
      heads.forEach(function (th) {
        var key = th.getAttribute("data-key");
        var td = document.createElement("td");
        var label = th.textContent.trim();
        td.setAttribute("data-label", label);
        if (key === "status") {
          td.setAttribute("data-col", "status");
          td.setAttribute("data-status-text", "대기");
          var span = document.createElement("span");
          span.className = statusChip("대기");
          span.textContent = "대기";
          td.appendChild(span);
        } else {
          var input = addForm.querySelector('[name="' + key + '"]');
          td.textContent = input && input.value.trim() ? input.value.trim() : "—";
        }
        tr.appendChild(td);
      });
      tr.setAttribute("data-status", "대기");
      tr.setAttribute("data-title", title);
      tr.className = "is-new";
      tbody.insertBefore(tr, tbody.firstChild);
      tr.addEventListener("click", function () { selectRow(tr); });
      addForm.reset();
      filters.forEach(function (o) { o.setAttribute("aria-pressed", o.getAttribute("data-filter") === "전체" ? "true" : "false"); });
      fieldRows.forEach(function (r) { r.hidden = false; });
      fieldRows.unshift(tr);
      selectRow(tr);
      toast("체험 모드 · 입력 1건이 목록에 추가되었습니다 (저장되지 않습니다)");
    });
  }

  /* ------------------------------------------------ STEP 2 · AI 비서 */
  var aiLog = $("#ai-log");
  var aiForm = $("#ai-form");
  var aiInput = $("#ai-input");
  var aiChips = $$(".ai-chip[data-i]");

  var presetRows = [];
  if (aiLog) {
    // 서버가 그린 초기 인사말은 확인만 하고, 답변 목록은 D.ai.presets 순서대로 둔다
    presetRows = D.ai.presets || [];
  }

  function addMsg(role, text, list, note) {
    if (!aiLog) return null;
    var wrap = document.createElement("div");
    wrap.className = "ai-msg" + (role === "me" ? " ai-msg--me" : "");
    var ava = document.createElement("span");
    ava.className = "ai-chat__ava ai-chat__ava--sm";
    ava.textContent = role === "me" ? "나" : "써";
    var b = document.createElement("div");
    b.className = "ai-msg__b";
    b.appendChild(document.createTextNode(text));
    if (list && list.length) {
      var ul = document.createElement("ul");
      ul.className = "ai-msg__list";
      list.forEach(function (it) {
        var li = document.createElement("li");
        var t = document.createElement("span");
        t.textContent = it[0];
        var v = document.createElement("b");
        v.textContent = it[1];
        li.appendChild(t); li.appendChild(v);
        if (it[2]) {
          var s = document.createElement("span");
          s.textContent = it[2];
          li.appendChild(s);
        }
        ul.appendChild(li);
      });
      b.appendChild(ul);
    }
    if (note) {
      var n = document.createElement("span");
      n.className = "ai-msg__note";
      n.textContent = note;
      b.appendChild(n);
    }
    wrap.appendChild(ava); wrap.appendChild(b);
    aiLog.appendChild(wrap);
    aiLog.scrollTop = aiLog.scrollHeight;
    return wrap;
  }

  function ask(q, preset) {
    addMsg("me", q);
    var box = addMsg("bot", "");
    if (box) {
      var target = box.querySelector(".ai-msg__b");
      target.textContent = "답변을 정리하고 있습니다…";
      window.setTimeout(function () {
        target.textContent = "";
        if (preset) {
          target.appendChild(document.createTextNode(preset.a));
          if (preset.list && preset.list.length) {
            var ul = document.createElement("ul");
            ul.className = "ai-msg__list";
            preset.list.forEach(function (it) {
              var li = document.createElement("li");
              var t = document.createElement("span"); t.textContent = it[0];
              var v = document.createElement("b"); v.textContent = it[1];
              li.appendChild(t); li.appendChild(v);
              if (it[2]) { var s = document.createElement("span"); s.textContent = it[2]; li.appendChild(s); }
              ul.appendChild(li);
            });
            target.appendChild(ul);
          }
          if (preset.note) {
            var n = document.createElement("span");
            n.className = "ai-msg__note";
            n.textContent = preset.note;
            target.appendChild(n);
          }
        } else {
          target.appendChild(document.createTextNode(D.ai.fallback));
        }
        if (aiLog) aiLog.scrollTop = aiLog.scrollHeight;
      }, 260);
    }
  }

  aiChips.forEach(function (c) {
    c.addEventListener("click", function () {
      var i = Number(c.getAttribute("data-i"));
      var p = presetRows[i];
      if (!p) return;
      ask(p.q, p);
    });
  });

  if (aiForm) {
    aiForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = aiInput && aiInput.value.trim();
      if (!v) return;
      var hit = null;
      var keys = (D.ai.keywords || []);
      for (var i = 0; i < keys.length; i++) {
        if (v.indexOf(keys[i].k) > -1) { hit = presetRows[keys[i].i]; break; }
      }
      ask(v, hit);
      if (aiInput) aiInput.value = "";
    });
  }

  /* ------------------------------------------------------------ 초기화 */
  var reset = $("#exp-reset");
  if (reset) {
    reset.addEventListener("click", function () {
      checks.forEach(function (c) { c.checked = c.getAttribute("data-default") === "1"; });
      updateSummary();
      if (fieldTable) {
        $$("tbody tr.is-new", fieldTable).forEach(function (tr) { tr.remove(); });
        fieldRows = $$("tbody tr", fieldTable);
        filters.forEach(function (o) { o.setAttribute("aria-pressed", o.getAttribute("data-filter") === "전체" ? "true" : "false"); });
        fieldRows.forEach(function (r) { r.hidden = false; });
        if (fieldRows.length) selectRow(fieldRows[0]);
      }
      if (aiLog) {
        $$(".ai-msg", aiLog).forEach(function (m, i) { if (i > 0) m.remove(); });
      }
      toast("체험 화면을 처음 상태로 되돌렸습니다.");
    });
  }
})();
