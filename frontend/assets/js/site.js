/* =========================================================================
   G2ROW 사업 사이트 — 공통 스크립트
   1) 상단바 스크롤 상태  2) 모바일 메뉴  3) 페이드 등장
   4) FAQ 아코디언        5) 옵션·금액 계산기  6) 상담 신청 폼
   7) 홍보 영상 (클릭 시에만 유튜브 iframe 로드)
   모션은 페이드만 사용합니다.
   ========================================================================= */
(function () {
  "use strict";

  var CFG = window.G2ROW_CONFIG || {};
  document.documentElement.classList.add("js");

  /* ---------------------------------------------------------------- util */
  function won(n) {
    return Number(n).toLocaleString("ko-KR") + "원";
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ------------------------------------------------------- 1) 상단바 상태 */
  var header = $(".site-header");
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 8) header.classList.add("is-scrolled");
    else header.classList.remove("is-scrolled");
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ------------------------------------------------------- 2) 모바일 메뉴 */
  var toggle = $(".nav-toggle");
  var menu = $(".mobile-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
      menu.classList.toggle("is-open", !open);
    });
    $$("a", menu).forEach(function (a) {
      a.addEventListener("click", function () {
        toggle.setAttribute("aria-expanded", "false");
        menu.classList.remove("is-open");
      });
    });
  }

  /* --------------------------------------------------------- 3) 페이드 등장 */
  var reveals = $$(".reveal");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reveals.length) {
    /* nothing */
  } else if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------ 4) FAQ */
  $$(".faq__q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      if (panel) panel.classList.toggle("is-open", !open);
    });
  });

  /* --------------------------------------------------- 5) 옵션·금액 계산기 */
  var calc = $("#calc");
  if (calc) {
    var DATA = {
      basic:    { label: "초급 · 4주 기본",   base: 3000000, extra: 1000000 },
      advanced: { label: "고급 · 4주 심화",   base: null,    extra: null }
    };
    var SERVER = {
      none:     { label: "서버 별도 없음 (보유 PC에 설치)", price: 0 },
      mini:     { label: "미니PC", price: 814270 },
      standard: { label: "보급형 (표준 권고)", price: 1749690 },
      high:     { label: "고급형", price: 3086250 }
    };
    var outTotal = $("#calc-total");
    var outBreak = $("#calc-breakdown");
    var outSum = $("#calc-sum");
    var outNote = $("#calc-note-tbd");
    var cta = $("#calc-cta");

    function checked(name) {
      var el = calc.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : null;
    }

    function render() {
      var course = checked("course") || "basic";
      var n = parseInt(checked("headcount") || "1", 10);
      var server = checked("server") || "standard";
      var c = DATA[course];
      var s = SERVER[server];

      var edu = null;
      if (c && c.base !== null) edu = c.base + (n - 1) * c.extra;

      // 합계
      if (edu === null) {
        outTotal.textContent = "상담 후 안내";
        outTotal.classList.add("calc__total--tbd");
        outNote.hidden = false;
      } else {
        outTotal.textContent = won(edu + s.price);
        outTotal.classList.remove("calc__total--tbd");
        outNote.hidden = true;
      }

      // 내역
      outBreak.innerHTML = "";
      function row(label, value, isTbd) {
        var div = document.createElement("div");
        var dt = document.createElement("dt");
        var dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = value;
        if (isTbd) dd.style.color = "#cfe0f8";
        div.appendChild(dt); div.appendChild(dd);
        outBreak.appendChild(div);
      }
      if (edu === null) {
        row("교육비", "상담 후 안내", true);
      } else if (n === 1) {
        row("교육비 1인", won(edu));
      } else {
        row("교육비 " + n + "인", won(edu));
      }
      if (server === "none") {
        row("서버", "없음 · 설치비 상담 후 안내", true);
      } else {
        row("서버 " + s.label, won(s.price));
      }

      // 요약 문구
      outSum.textContent =
        c.label + " · " + n + "명 · " +
        (server === "none" ? "서버 별도 없음" : s.label) +
        (edu === null ? " — 교육비는 상담에서 확정합니다" : "");

      // CTA 파라미터
      if (cta) {
        cta.href = "/contact/?course=" + encodeURIComponent(course) +
                   "&n=" + n + "&server=" + encodeURIComponent(server);
      }
    }

    calc.addEventListener("change", function (e) {
      if (e.target && e.target.name) render();
    });
    render();
  }

  /* ------------------------------------------------------ 6) 상담 신청 폼 */
  var form = $("#lead-form");
  if (form) {
    var startedAt = Date.now();
    var statusEl = $("#form-status");
    var submitBtn = $("#submit-btn");
    var KIND_MAP = {
      education: "교육",
      consulting: "컨설팅",
      build: "구축",
      other: "기타"
    };
    var INTEREST_MAP = {
      "edu-basic": "교육 · 초급 4주 기본",
      "edu-advanced": "교육 · 고급 4주 심화",
      "edu-team": "교육 · 기업 맞춤(5인 이상)",
      "edu-unknown": "교육 · 과정 미정",
      "consulting": "컨설팅 · 업무 진단",
      "build-system": "구축 · 업무 시스템",
      "build-erp": "구축 · ERP·LIMS 연계",
      "build-ai": "구축 · 상담 AI·모바일",
      "maintenance": "유지관리",
      "solution-test-erp": "솔루션 · 시험검사 통합 ERP",
      "solution-edu-crm": "솔루션 · 바우보드 에듀",
      "solution-ai-hub": "솔루션 · AI 기록·자료 허브",
      "solution-counsel": "솔루션 · 상담썬",
      "hardware-pc-mini": "장비 · 미니PC",
      "hardware-pc-std": "장비 · 보급형",
      "hardware-pc-high": "장비 · 고급형",
      "gear-recommend": "장비 · 주변기기 추천 상담",
      "other": "기타"
    };

    // 유입 경로·UTM 수집
    var params = new URLSearchParams(window.location.search);
    var utm = {
      source: params.get("utm_source") || "",
      medium: params.get("utm_medium") || "",
      campaign: params.get("utm_campaign") || ""
    };

    // 계산기에서 넘어온 값 프리필
    var course = params.get("course");
    var n = params.get("n");
    var server = params.get("server");
    if (course) {
      var kindEl = form.querySelector('[name="kind"]');
      if (kindEl) kindEl.value = "education";
      var interest = form.querySelector('[name="interest"]');
      if (interest && (course === "basic" || course === "advanced")) {
        interest.value = course === "basic" ? "edu-basic" : "edu-advanced";
      }
      var note = form.querySelector('[name="message"]');
      if (note && n && !note.value) {
        var sname = { none: "서버 별도 없음", mini: "미니PC", standard: "보급형", high: "고급형" }[server] || "";
        note.value = "계산기에서 확인한 조건: " + (course === "basic" ? "초급" : "고급") +
                     " " + n + "명" + (sname ? " · " + sname : "");
      }
    }

    // 솔루션·장비 카드에서 넘어온 값 프리필 (?item=코드)
    var ITEMS = {
      "solution-test-erp": { interest: "solution-test-erp", note: "[시험검사 통합 ERP] 도입 문의드립니다." },
      "solution-edu-crm":  { interest: "solution-edu-crm",  note: "[바우보드 에듀 · 교육 운영 CRM] 도입 문의드립니다." },
      "solution-ai-hub":   { interest: "solution-ai-hub",   note: "[AI 기록·자료 허브] 도입 문의드립니다." },
      "solution-counsel":  { interest: "solution-counsel",  note: "[상담썬 · AI 상담사] 도입 상담을 신청합니다." },
      "hardware-pc-mini":  { interest: "hardware-pc-mini",  note: "[서버 장비 · 미니PC MSI Cubi NUC N150] 견적을 신청합니다." },
      "hardware-pc-std":   { interest: "hardware-pc-std",   note: "[서버 장비 · 보급형 HP 280 G9R i5] 견적을 신청합니다." },
      "hardware-pc-high":  { interest: "hardware-pc-high",  note: "[서버 장비 · 고급형 HP 280 G9R i7] 견적을 신청합니다." }
    };
    // 추천 장비 카드(config.js 의 RECOMMENDED_GEAR) — 구매 링크가 없을 때 「추천 모델 상담」으로 연결
    (CFG.RECOMMENDED_GEAR || []).forEach(function (g) {
      if (!g || !g.id) return;
      ITEMS["gear-" + g.id] = {
        interest: "gear-recommend",
        note: "[추천 장비 · " + (g.title || g.id) + "] 추천 모델을 문의합니다."
      };
    });
    var item = params.get("item");
    if (item && ITEMS[item]) {
      var it = ITEMS[item];
      var kindSel = form.querySelector('[name="kind"]');
      if (kindSel && !params.get("course")) kindSel.value = "other";
      var interestSel = form.querySelector('[name="interest"]');
      if (interestSel) interestSel.value = it.interest;
      var msgEl = form.querySelector('[name="message"]');
      if (msgEl && !msgEl.value) msgEl.value = it.note;
    }

    function setError(name, msg) {
      var input = form.querySelector('[name="' + name + '"]');
      var err = document.getElementById(name + "-error");
      if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) {
        err.textContent = msg || "";
        err.hidden = !msg;
      }
      return !msg;
    }

    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
    var PHONE_RE = /^[0-9+\-\s()]{8,20}$/;

    function validate() {
      var ok = true;
      var company = form.company.value.trim();
      var name = form.name.value.trim();
      var phone = form.phone.value.trim();
      var email = form.email.value.trim();
      var consent = form.consent.checked;

      if (!company) ok = setError("company", "회사명을 입력해 주세요.") && ok;
      else ok = setError("company", "") && ok;

      if (!name) ok = setError("name", "담당자 이름을 입력해 주세요.") && ok;
      else ok = setError("name", "") && ok;

      if (!phone) ok = setError("phone", "연락처를 입력해 주세요.") && ok;
      else if (!PHONE_RE.test(phone)) ok = setError("phone", "숫자와 - 만으로 입력해 주세요. (예: 010-1234-5678)") && ok;
      else ok = setError("phone", "") && ok;

      if (!email) ok = setError("email", "이메일을 입력해 주세요.") && ok;
      else if (!EMAIL_RE.test(email)) ok = setError("email", "이메일 형식이 올바르지 않습니다. (예: name@company.co.kr)") && ok;
      else ok = setError("email", "") && ok;

      var consentErr = document.getElementById("consent-error");
      if (!consent) {
        ok = false;
        if (consentErr) { consentErr.textContent = "개인정보 수집·이용에 동의해 주세요."; consentErr.hidden = false; }
        form.consent.setAttribute("aria-invalid", "true");
      } else {
        if (consentErr) { consentErr.textContent = ""; consentErr.hidden = true; }
        form.consent.setAttribute("aria-invalid", "false");
      }
      return ok;
    }

    // 입력하면 해당 필드 오류 해제
    ["company", "name", "phone", "email"].forEach(function (f) {
      var el = form.querySelector('[name="' + f + '"]');
      if (el) el.addEventListener("input", function () { setError(f, ""); });
    });
    if (form.consent) {
      form.consent.addEventListener("change", function () {
        var err = document.getElementById("consent-error");
        if (form.consent.checked && err) { err.textContent = ""; err.hidden = true; }
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (statusEl) { statusEl.className = "form__status"; statusEl.textContent = ""; }
      if (!validate()) {
        var firstBad = form.querySelector('[aria-invalid="true"]');
        if (firstBad && firstBad.focus) firstBad.focus();
        if (statusEl) {
          statusEl.className = "form__status is-error";
          statusEl.textContent = "입력하지 않았거나 형식이 맞지 않는 항목이 있습니다. 표시된 곳을 확인해 주세요.";
        }
        return;
      }

      var kind = form.kind.value || "other";
      var interest = form.interest ? form.interest.value : "";
      var payload = {
        kind: kind,
        kind_label: KIND_MAP[kind] || "기타",
        interest: interest,
        interest_label: INTEREST_MAP[interest] || "",
        company: form.company.value.trim(),
        name: form.name.value.trim(),
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        message: form.message.value.trim(),
        consent: form.consent.checked ? 1 : 0,
        hp: form.hp_company ? form.hp_company.value : "",
        elapsed_ms: Date.now() - startedAt,
        utm_source: utm.source,
        utm_medium: utm.medium,
        utm_campaign: utm.campaign,
        page: window.location.pathname,
        referrer: document.referrer || ""
      };

      submitBtn.disabled = true;
      var original = submitBtn.textContent;
      submitBtn.textContent = "보내는 중…";
      if (statusEl) statusEl.textContent = "잠시만 기다려 주세요.";

      fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            return { ok: res.ok, status: res.status, body: body };
          });
        })
        .then(function (r) {
          if (r.ok && r.body && r.body.ok) {
            var no = r.body.id ? String(r.body.id).padStart(4, "0") : "";
            form.reset();
            if (statusEl) {
              statusEl.className = "form__status is-ok";
              statusEl.innerHTML =
                "<strong>접수되었습니다.</strong>" +
                "영업일 기준 1~2일 안에 담당자가 연락드립니다. " +
                (no ? "접수번호 " + no + " · " : "") +
                "급하시면 카카오톡 채널로도 문의하실 수 있습니다.";
            }
            submitBtn.disabled = false;
            submitBtn.textContent = original;
            if (statusEl) statusEl.scrollIntoView({ block: "center", behavior: "smooth" });
            startedAt = Date.now();
          } else {
            var msg = (r.body && r.body.detail) ? r.body.detail : "접수 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.";
            if (r.body && r.body.errors) {
              Object.keys(r.body.errors).forEach(function (k) { setError(k, r.body.errors[k]); });
            }
            throw new Error(msg);
          }
        })
        .catch(function (err) {
          if (statusEl) {
            statusEl.className = "form__status is-error";
            statusEl.textContent = err.message || "네트워크 오류로 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.";
          }
          submitBtn.disabled = false;
          submitBtn.textContent = original;
        });
    });
  }

  /* --------------------------------------------------------- 7) 홍보 영상 */
  var frame = $("#promo-video");
  if (frame) {
    var vid = (CFG.PROMO_VIDEO_ID || "").trim();
    if (vid) {
      frame.innerHTML = "";
      var thumb = document.createElement("img");
      thumb.src = "https://i.ytimg.com/vi/" + encodeURIComponent(vid) + "/hqdefault.jpg";
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.width = 480; thumb.height = 360;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "video__play";
      btn.setAttribute("aria-label", "홍보 영상 재생");
      btn.innerHTML =
        '<span class="video__btn" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>' +
        "<b>" + ((CFG.PROMO_VIDEO_TITLE || "홍보 영상")) + "</b>";
      frame.appendChild(thumb);
      frame.appendChild(btn);
      btn.addEventListener("click", function () {
        var iframe = document.createElement("iframe");
        iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(vid) +
                     "?autoplay=1&rel=0&modestbranding=1";
        iframe.title = CFG.PROMO_VIDEO_TITLE || "G2ROW 홍보 영상";
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        iframe.allowFullscreen = true;
        frame.innerHTML = "";
        frame.appendChild(iframe);
      });
    }
  }
  /* --------------------------------------------------- 8) 히어로 3장 롤링 */
  var hero = $("#hero");
  if (hero) {
    var slides = $$(".hero__slide", hero);
    var dots = $$(".hero__dot", hero);
    var heroStatus = $("#hero-status");
    var prevBtn = $("[data-hero-prev]", hero);
    var nextBtn = $("[data-hero-next]", hero);
    var INTERVAL = 5000;   /* 자동 넘김 간격 */
    var FADE = 950;        /* 배경 페이드가 끝나는 시간(ms) */
    var idx = 0;
    var timer = null;
    var leaveTimer = null;
    var hold = { hover: false, focus: false, hidden: false, offscreen: false };
    var autoplay = !reduce;   /* prefers-reduced-motion 이면 자동 넘김 없음 */

    function label(i) {
      var t = dots[i] ? dots[i].getAttribute("aria-label") || "" : "";
      return t.replace(/^\d+\.\s*/, "");
    }

    function show(n) {
      n = ((n % slides.length) + slides.length) % slides.length;
      var prev = idx;

      slides[n].classList.remove("is-leaving");
      slides.forEach(function (s, k) {
        s.classList.toggle("is-active", k === n);
        if (k === n) s.removeAttribute("inert");
        else s.setAttribute("inert", "");
        s.setAttribute("aria-hidden", k === n ? "false" : "true");
      });

      /* 지난 장은 배경을 남긴 채 새 장이 그 위로 페이드 인 (중간에 어두워지지 않게) */
      if (prev !== n && slides[prev]) {
        var out = slides[prev];
        out.classList.add("is-leaving");
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(function () {
          slides.forEach(function (s) { s.classList.remove("is-leaving"); });
        }, FADE);
      }

      dots.forEach(function (d, k) {
        d.setAttribute("aria-current", k === n ? "true" : "false");
      });
      if (heroStatus) {
        heroStatus.textContent = (n + 1) + " / " + slides.length + " · " + label(n);
      }
      idx = n;
    }

    function stopTimer() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function startTimer() {
      stopTimer();
      if (!autoplay || slides.length < 2) return;
      if (hold.hover || hold.focus || hold.hidden || hold.offscreen) return;
      timer = setInterval(function () { show(idx + 1); }, INTERVAL);
    }

    function go(n) { show(n); startTimer(); }

    dots.forEach(function (d, k) {
      d.addEventListener("click", function () { go(k); });
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { go(idx - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { go(idx + 1); });

    /* 마우스를 올리거나 안에서 조작하는 동안은 멈춘다 */
    hero.addEventListener("mouseenter", function () { hold.hover = true; stopTimer(); });
    hero.addEventListener("mouseleave", function () { hold.hover = false; startTimer(); });
    hero.addEventListener("focusin", function (e) {
      /* 키보드로 들어온 포커스만 멈춤 사유로 본다 — 마우스로 누른 버튼에 포커스가 남아도 계속 돈다 */
      var kb = e.target && e.target.matches && e.target.matches(":focus-visible");
      if (kb) { hold.focus = true; stopTimer(); }
    });
    hero.addEventListener("focusout", function (e) {
      if (e.relatedTarget && hero.contains(e.relatedTarget)) return;
      hold.focus = false; startTimer();
    });

    document.addEventListener("visibilitychange", function () {
      hold.hidden = document.hidden;
      if (hold.hidden) stopTimer(); else startTimer();
    });

    /* 화면 밖으로 내려간 뒤에는 돌리지 않는다 */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          hold.offscreen = !e.isIntersecting;
          if (hold.offscreen) stopTimer(); else startTimer();
        });
      }, { threshold: 0.08 }).observe(hero);
    }

    show(0);
    startTimer();
  }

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

  /* ------------------------------------------- 10) 추천 장비 (제휴 링크) */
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
      a.href = url;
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
        price.appendChild(node("small", "", "부가세 포함 · 모델·판매처에 따라 다름"));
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

  /* ------------------------------------------------ 11) AI 상담 (써니) */
  var aiOpenBtn = $("#ai-open");
  var aiDrawer = $("#ai-drawer");
  var aiBackdrop = $("#ai-backdrop");
  var aiCloseBtn = $("#ai-close");
  if (aiOpenBtn && aiDrawer) {
    var AI_URL = (CFG.AI_COUNSELOR_URL || "").trim();

    if (AI_URL) {
      aiOpenBtn.addEventListener("click", function () {
        window.open(AI_URL, "g2row_ai_counselor", "noopener");
      });
    } else {
      var aiLast = null;
      function aiIsOpen() { return aiDrawer.classList.contains("is-open"); }
      function aiOpen() {
        aiLast = document.activeElement;
        aiStarted = Date.now();
        aiDrawer.removeAttribute("inert");
        aiDrawer.classList.add("is-open");
        if (aiBackdrop) aiBackdrop.classList.add("is-open");
        document.body.classList.add("ai-lock");
        if (!state.started) startChat();
        window.setTimeout(function () {
          var t = state.done ? aiCloseBtn : textEl;
          if (t && t.focus) t.focus();
        }, 60);
      }
      function aiClose() {
        aiDrawer.classList.remove("is-open");
        if (aiBackdrop) aiBackdrop.classList.remove("is-open");
        document.body.classList.remove("ai-lock");
        aiDrawer.setAttribute("inert", "");
        if (aiLast && aiLast.focus) aiLast.focus();
      }

      var aiStarted = Date.now();
      var logEl = $("#sny-log");
      var chipsEl = $("#sny-chips");
      var formEl = $("#sny-form");
      var textEl = $("#sny-text");
      var sendBtn = $("#sny-send");
      var contactEl = $("#sny-contact");
      var contactSubmit = $("#sny-contact-submit");
      var barFill = $("#sny-bar-fill");
      var stepLabel = $("#sny-step-label");

      var STEP_TOTAL = 6;
      var STEP_LABELS = ["", "관심 분야", "하고 싶은 일", "규모", "범위·단가", "연락처", "확인"];
      var state = { session_id: "", step: 0, collected: {}, history: [], done: false, busy: false, started: false };
      var SEND_FAIL = "연결이 잠시 끊겼습니다. 같은 내용을 한 번 더 보내 주세요.";

      function newSessionId() {
        try {
          if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
        } catch (e) {}
        return "sny-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      }

      function scrollLog() {
        if (logEl) logEl.scrollTop = logEl.scrollHeight;
      }

      function bubble(kind, text, who) {
        var wrap = document.createElement("div");
        wrap.className = "sny__msg sny__msg--" + kind;
        if (who) {
          var label = document.createElement("p");
          label.className = "sny__who";
          label.textContent = who;
          wrap.appendChild(label);
        }
        var b = document.createElement("div");
        b.className = "sny__bubble";
        b.textContent = text;
        wrap.appendChild(b);
        logEl.appendChild(wrap);
        scrollLog();
        return wrap;
      }

      var typingEl = null;
      function typing(on) {
        if (on) {
          if (typingEl) return;
          typingEl = document.createElement("div");
          typingEl.className = "sny__msg sny__msg--bot";
          typingEl.setAttribute("aria-label", "써니가 답변을 준비하고 있습니다");
          var b = document.createElement("div");
          b.className = "sny__bubble sny__typing";
          b.innerHTML = "<i></i><i></i><i></i>";
          typingEl.appendChild(b);
          logEl.appendChild(typingEl);
          scrollLog();
        } else if (typingEl) {
          typingEl.parentNode.removeChild(typingEl);
          typingEl = null;
        }
      }

      function setProgress(step, done) {
        var cur = Math.max(1, Math.min(step || 1, STEP_TOTAL));
        if (barFill) barFill.style.width = (done ? 100 : Math.round(cur / STEP_TOTAL * 100)) + "%";
        if (stepLabel) {
          stepLabel.textContent = done
            ? "상담 완료 · 접수 확인"
            : cur + " / " + STEP_TOTAL + " · " + (STEP_LABELS[cur] || "");
        }
      }

      function renderChips(list) {
        state.lastChips = list || [];
        chipsEl.innerHTML = "";
        (list || []).forEach(function (c) {
          var el;
          if (c.href) {
            el = document.createElement("a");
            el.href = c.href;
            el.className = "sny__chip";
            el.textContent = c.label;
            if (c.id) el.id = c.id;
            chipsEl.appendChild(el);
            return;
          }
          el = document.createElement("button");
          el.type = "button";
          el.className = "sny__chip" + (c.strong ? " sny__chip--strong" : "");
          el.textContent = c.label;
          el.addEventListener("click", function () {
            if (state.busy) return;
            onPick(c);
          });
          chipsEl.appendChild(el);
        });
      }

      function onPick(c) {
        if (c.value === "reset") { resetChat(); return; }
        send({ message: "", quick: c.value || c.label, label: c.label });
      }

      function showContact(show, contact) {
        if (!contactEl) return;
        if (aiDrawer) aiDrawer.classList.toggle("is-form", !!show);
        contactEl.hidden = !show;
        if (formEl) formEl.hidden = !!show;
        if (show) {
          if (contact) {
            if (contact.name) $("#sny-name").value = contact.name;
            if (contact.company) $("#sny-company").value = contact.company;
            if (contact.phone) $("#sny-phone").value = contact.phone;
            if (contact.email) $("#sny-email").value = contact.email;
            if (String(contact.consent) === "1" || contact.consent === true) $("#sny-consent").checked = true;
          }
          window.setTimeout(function () { var n = $("#sny-name"); if (n) n.focus(); }, 60);
        }
      }

      function fieldErr(id, msg) {
        var input = document.getElementById(id);
        var err = document.getElementById(id + "-err");
        if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
        if (err) { err.textContent = msg || ""; err.hidden = !msg; }
        return !msg;
      }

      function clearContactErrors() {
        ["sny-name", "sny-company", "sny-phone", "sny-email", "sny-consent"].forEach(function (id) {
          fieldErr(id, "");
        });
      }

      function payload(extra) {
        var qs = new URLSearchParams(window.location.search);
        var body = {
          session_id: state.session_id,
          step: state.step,
          collected: state.collected,
          history: state.history.slice(-40),
          message: "",
          quick: "",
          elapsed_ms: Date.now() - aiStarted,
          page: window.location.pathname,
          referrer: document.referrer || "",
          utm_source: qs.get("utm_source") || "",
          utm_medium: qs.get("utm_medium") || "",
          utm_campaign: qs.get("utm_campaign") || ""
        };
        for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) body[k] = extra[k]; }
        return body;
      }

      function post(body) {
        return fetch("/api/sunny/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }).then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (json) {
            return { status: res.status, body: json };
          });
        });
      }

      function apply(r) {
        if (!r || !r.ok) {
          bubble("bot", (r && r.reply) || SEND_FAIL);
          typing(false);
          return;
        }
        state.step = r.step || state.step;
        if (r.collected_data) state.collected = r.collected_data;
        state.done = !!r.done;
        var lastMsg = bubble("bot", r.reply, "써니");
        if (state.done && lastMsg) lastMsg.classList.add("sny__msg--done");
        setProgress(r.step, state.done);
        renderChips(r.quick_replies || []);
        if (state.done) {
          showContact(false);
          if (formEl) formEl.hidden = true;
          renderChips([
            { label: "처음부터 다시 상담", value: "reset" },
            { label: "30분 상담 신청으로 이동", href: "/contact/" }
          ]);
        } else {
          showContact(!!r.ask_contact, r.contact || null);
        }
        if (r.errors) {
          if (r.errors.name) fieldErr("sny-name", r.errors.name);
          if (r.errors.company) fieldErr("sny-company", r.errors.company);
          if (r.errors.phone) fieldErr("sny-phone", r.errors.phone);
          if (r.errors.email) fieldErr("sny-email", r.errors.email);
          if (r.errors.consent) fieldErr("sny-consent", r.errors.consent);
        }
      }

      function send(extra) {
        if (state.busy) return;
        var msg = "", quick = "", label = "";
        if (extra) { msg = extra.message || ""; quick = extra.quick || ""; label = extra.label || ""; }
        if (msg) {
          bubble("user", msg, "고객");
          state.history.push({ role: "user", text: msg });
        } else if (quick) {
          var chipLabel = label || quick;
          bubble("user", chipLabel, "고객");
          state.history.push({ role: "user", text: chipLabel });
        }
        var prevChips = state.lastChips || [];
        renderChips([]);
        state.busy = true;
        if (sendBtn) sendBtn.disabled = true;
        if (textEl) textEl.value = "";
        typing(true);

        var body = payload({ message: msg, quick: quick });
        if (extra && extra.contact) body.contact = extra.contact;

        post(body)
          .then(function (res) {
            typing(false);
            if (res.status === 429 || res.status === 503) {
              apply(res.body || { ok: false, reply: SEND_FAIL });
              renderChips(prevChips);
              return;
            }
            apply(res.body);
            if (res.body && res.body.reply) state.history.push({ role: "bot", text: res.body.reply });
          })
          .catch(function () {
            typing(false);
            bubble("bot", SEND_FAIL, "써니");
            renderChips(prevChips);
            showContact(state.step === 5 && !state.done);
          })
          .then(function () {
            state.busy = false;
            if (sendBtn) sendBtn.disabled = false;
            aiStarted = Date.now();
          });
      }

      function startChat() {
        state.started = true;
        state.step = 0;
        state.session_id = newSessionId();
        if (logEl) logEl.innerHTML = "";
        showContact(false);
        setProgress(1, false);
        send({ message: "", quick: "" });
      }

      function resetChat() {
        state = { session_id: "", step: 0, collected: {}, history: [], done: false, busy: false, started: true };
        clearContactErrors();
        if (contactEl) contactEl.reset();
        if (logEl) logEl.innerHTML = "";
        renderChips([]);
        if (formEl) formEl.hidden = false;
        showContact(false);
        setProgress(1, false);
        send({ message: "", quick: "" });
      }

      aiOpenBtn.addEventListener("click", aiOpen);
      if (aiCloseBtn) aiCloseBtn.addEventListener("click", aiClose);
      if (aiBackdrop) aiBackdrop.addEventListener("click", aiClose);

      document.addEventListener("keydown", function (e) {
        if (!aiIsOpen()) return;
        if (e.key === "Escape") { aiClose(); return; }
        if (e.key !== "Tab") return;
        var f = $$('a[href],button:not([disabled]),input:not([disabled]),textarea,select,summary,[tabindex]:not([tabindex="-1"])', aiDrawer)
          .filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });

      /* 자유 입력 */
      if (formEl) {
        formEl.addEventListener("submit", function (e) {
          e.preventDefault();
          var v = (textEl.value || "").trim();
          if (!v) return;
          send({ message: v });
        });
      }

      /* 연락처 제출 → 엔진이 검증하고, 통과하면 접수(3960 퍼널 적재)까지 서버가 한다 */
      if (contactEl) {
        contactEl.addEventListener("submit", function (e) {
          e.preventDefault();
          if (state.busy) return;
          clearContactErrors();
          var name = ($("#sny-name").value || "").trim();
          var company = ($("#sny-company").value || "").trim();
          var phone = ($("#sny-phone").value || "").trim();
          var email = ($("#sny-email").value || "").trim();
          var ok = true;
          ok = fieldErr("sny-name", name ? "" : "성함을 입력해 주세요.") && ok;
          ok = fieldErr("sny-company", company ? "" : "회사명을 입력해 주세요. 개인이시면 ‘개인’이라고 적어 주세요.") && ok;
          ok = fieldErr("sny-phone", !phone ? "연락처를 입력해 주세요."
            : (/^[0-9+\-\s()]{8,20}$/.test(phone) ? "" : "숫자와 - 만으로 입력해 주세요. (예: 010-1234-5678)")) && ok;
          if (email && !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) {
            ok = fieldErr("sny-email", "이메일 형식이 올바르지 않습니다.") && ok;
          }
          ok = fieldErr("sny-consent", $("#sny-consent").checked ? "" : "개인정보 수집·이용에 동의해 주세요.") && ok;
          if (!ok) return;

          state.busy = true;
          if (contactSubmit) contactSubmit.disabled = true;
          bubble("user", [company, name, phone].filter(Boolean).join(" / "), "고객");
          state.history.push({ role: "user", text: "연락처: " + [company, name, phone].filter(Boolean).join(" / ") });
          typing(true);
          post(payload({
            contact: { name: name, company: company, phone: phone, email: email, consent: $("#sny-consent").checked ? 1 : 0 }
          }))
            .then(function (res) {
              typing(false);
              apply(res.body || { ok: false, reply: SEND_FAIL });
              if (res.body && res.body.reply) state.history.push({ role: "bot", text: res.body.reply });
            })
            .catch(function () {
              typing(false);
              bubble("bot", SEND_FAIL, "써니");
            })
            .then(function () {
              state.busy = false;
              if (contactSubmit) contactSubmit.disabled = false;
              aiStarted = Date.now();
              if (!state.done && state.step === 5) showContact(true);
            });
        });
      }
    }
  }

  /* ------------------------------------ 12) 교육·솔루션 안내서 받기 (PDF) */
  var brochure = $("#brochure");
  var brBackdrop = $("#brochure-backdrop");
  var brTriggers = $$("[data-brochure-open]");
  if (brochure && brTriggers.length) {
    var brForm = $("#brochure-form");
    var brDone = $("#brochure-done");
    var brStatus = $("#brochure-status");
    var brSubmit = $("#brochure-submit");
    var brDownload = $("#brochure-download");
    var brNo = $("#brochure-no");
    var brCloseBtn = $("#brochure-close");
    var brUrl = (CFG.BROCHURE_URL || "").trim() || "/assets/docs/g2row-ax-guide.pdf";
    var brTitle = (CFG.BROCHURE_TITLE || "").trim();
    var brLast = null;
    var brStarted = Date.now();
    var BR_PHONE_RE = /^[0-9+\-\s()]{8,20}$/;
    var BR_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

    if (brTitle) {
      var brFile = $("#brochure-file");
      if (brFile) brFile.textContent = brTitle;
    }
    // 파일을 새 것으로 바꿔 넣어도 캐시에 걸리지 않게 열 때마다 ?v= 를 새로 붙인다
    function brUrlVersioned() {
      return brUrl + (brUrl.indexOf("?") >= 0 ? "&" : "?") + "v=" + Date.now();
    }
    if (brDownload) brDownload.setAttribute("href", brUrlVersioned());

    function brIsOpen() { return brochure.classList.contains("is-open"); }

    function brFocusTarget() {
      if (brDone && !brDone.hidden && brDownload) return brDownload;
      var nameEl = document.getElementById("br-name");
      if (nameEl && nameEl.offsetParent !== null) return nameEl;
      return brCloseBtn;
    }

    function brOpen() {
      brLast = document.activeElement;
      brStarted = Date.now();
      brochure.removeAttribute("inert");
      brochure.classList.add("is-open");
      if (brBackdrop) brBackdrop.classList.add("is-open");
      document.body.classList.add("ai-lock");
      if (brDownload) brDownload.setAttribute("href", brUrlVersioned());
      window.setTimeout(function () {
        var t = brFocusTarget();
        if (t) t.focus();
      }, 60);
    }

    function brCloseFn() {
      brochure.classList.remove("is-open");
      if (brBackdrop) brBackdrop.classList.remove("is-open");
      document.body.classList.remove("ai-lock");
      brochure.setAttribute("inert", "");
      if (brLast && brLast.focus) brLast.focus();
    }

    brTriggers.forEach(function (t) {
      t.addEventListener("click", function (e) {
        e.preventDefault();
        brOpen();
      });
    });
    if (brCloseBtn) brCloseBtn.addEventListener("click", brCloseFn);
    if (brBackdrop) brBackdrop.addEventListener("click", brCloseFn);

    document.addEventListener("keydown", function (e) {
      if (!brIsOpen()) return;
      if (e.key === "Escape") { brCloseFn(); return; }
      if (e.key !== "Tab") return;
      var f = $$('a[href],button:not([disabled]),input:not([disabled]),textarea,select,summary,[tabindex]:not([tabindex="-1"])', brochure)
        .filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    function brFieldErr(id, msg) {
      var input = document.getElementById(id);
      var err = document.getElementById(id + "-error");
      if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) { err.textContent = msg || ""; err.hidden = !msg; }
      return !msg;
    }

    function brDownloadNow() {
      try {
        var a = document.createElement("a");
        a.href = brUrlVersioned();
        a.setAttribute("download", "");
        a.rel = "noopener";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        window.setTimeout(function () { a.remove(); }, 0);
      } catch (err) { /* 자동 내려받기 실패 시 버튼으로 받는다 */ }
    }

    if (brForm) {
      ["br-name", "br-phone", "br-email"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener("input", function () { brFieldErr(id, ""); });
      });
      var brConsent = $("#br-consent");
      if (brConsent) brConsent.addEventListener("change", function () { brFieldErr("br-consent", ""); });

      brForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = $("#br-name").value.trim();
        var phone = $("#br-phone").value.trim();
        var email = $("#br-email").value.trim();
        var consent = brConsent && brConsent.checked;

        var ok = true;
        ok = brFieldErr("br-name", name ? "" : "성함을 입력해 주세요.") && ok;
        var phoneMsg = !phone && !email ? "연락처나 이메일 중 하나를 입력해 주세요."
          : (phone && !BR_PHONE_RE.test(phone) ? "숫자와 - 만으로 입력해 주세요. (예: 010-1234-5678)" : "");
        ok = brFieldErr("br-phone", phoneMsg) && ok;
        ok = brFieldErr("br-email", !email || BR_EMAIL_RE.test(email) ? "" : "이메일 형식이 올바르지 않습니다.") && ok;
        ok = brFieldErr("br-consent", consent ? "" : "개인정보 수집·이용에 동의해 주세요.") && ok;

        if (brStatus) { brStatus.className = "brochure__status"; brStatus.textContent = ""; }
        if (!ok) {
          var bad = brForm.querySelector('[aria-invalid="true"]');
          if (bad && bad.focus) bad.focus();
          if (brStatus) {
            brStatus.className = "brochure__status is-error";
            brStatus.textContent = "표시된 항목을 확인해 주세요.";
          }
          return;
        }

        var qs = new URLSearchParams(window.location.search);
        var payload = {
          kind: "brochure",
          kind_label: "안내서 받기",
          interest: "brochure",
          interest_label: "교육·솔루션 안내서",
          company: "",
          name: name,
          phone: phone,
          email: email,
          message: "[안내서] 교육·솔루션 안내서 PDF를 내려받았습니다.",
          consent: 1,
          hp: "",
          elapsed_ms: Date.now() - brStarted,
          utm_source: qs.get("utm_source") || "",
          utm_medium: qs.get("utm_medium") || "",
          utm_campaign: qs.get("utm_campaign") || "",
          page: window.location.pathname,
          referrer: document.referrer || ""
        };

        var orig = brSubmit ? brSubmit.textContent : "";
        if (brSubmit) {
          brSubmit.disabled = true;
          brSubmit.textContent = "준비 중…";
        }

        fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (body) {
              return { ok: res.ok, body: body };
            });
          })
          .then(function (r) {
            if (r.ok && r.body && r.body.ok) {
              var no = r.body.id ? String(r.body.id).padStart(4, "0") : "";
              brFieldErr("br-name", ""); brFieldErr("br-phone", ""); brFieldErr("br-email", ""); brFieldErr("br-consent", "");
              if (brNo) brNo.textContent = no || "—";
              if (brForm) brForm.hidden = true;
              if (brDone) brDone.hidden = false;
              brDownloadNow();
              var dl = $("#brochure-download");
              if (dl && dl.focus) window.setTimeout(function () { dl.focus(); }, 80);
            } else {
              var msg = (r.body && r.body.detail) ? r.body.detail : "접수 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.";
              if (r.body && r.body.errors) {
                if (r.body.errors.name) brFieldErr("br-name", r.body.errors.name);
                if (r.body.errors.phone) brFieldErr("br-phone", r.body.errors.phone);
                if (r.body.errors.email) brFieldErr("br-email", r.body.errors.email);
                if (r.body.errors.consent) brFieldErr("br-consent", r.body.errors.consent);
              }
              throw new Error(msg);
            }
          })
          .catch(function (err) {
            if (brStatus) {
              brStatus.className = "brochure__status is-error";
              brStatus.textContent = err.message || "네트워크 오류로 접수하지 못했습니다.";
            }
          })
          .then(function () {
            if (brSubmit) {
              brSubmit.disabled = false;
              brSubmit.textContent = orig;
            }
            brStarted = Date.now();
          });
      });
    }
  }
})();
