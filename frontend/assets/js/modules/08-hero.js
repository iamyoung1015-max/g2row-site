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

