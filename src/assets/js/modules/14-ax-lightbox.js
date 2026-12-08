  /* ------------------------------------ 11-4) AX 사례집 내지 확대 보기 (라웆박스) */
  var axModal = $("#ax-modal");
  if (axModal) {
    var axImg = $("#ax-modal-img");
    var axCap = $("#ax-modal-cap");
    var axCount = $("#ax-modal-count");
    var axCloseBtn = $("#ax-modal-close");
    var axPrev = $("#ax-modal-prev");
    var axNext = $("#ax-modal-next");
    var axSlides = [];
    $$("[data-ax-zoom]").forEach(function (b) {
      var page = b.getAttribute("data-ax-zoom");
      if (axSlides.some(function (s) { return s.page === page; })) return;
      axSlides.push({
        page: page,
        src: b.getAttribute("data-ax-full"),
        cap: b.getAttribute("data-ax-cap") || ""
      });
    });
    var axIndex = 0;
    var axLast = null;

    function axIsOpen() { return axModal.classList.contains("is-open"); }
    function axShow(i) {
      if (!axSlides.length) return;
      axIndex = (i + axSlides.length) % axSlides.length;
      var s = axSlides[axIndex];
      axImg.src = s.src;
      axImg.alt = "사례집 " + s.page + "쪽 — " + s.cap;
      axCap.textContent = s.cap;
      axCount.textContent = (axIndex + 1) + " / " + axSlides.length + " · " + s.page + "쪽";
    }
    function axOpen(i, trigger) {
      axLast = trigger || document.activeElement;
      axShow(i);
      axModal.removeAttribute("inert");
      axModal.classList.add("is-open");
      document.body.classList.add("ax-lock");
      window.setTimeout(function () { if (axCloseBtn) axCloseBtn.focus(); }, 60);
    }
    function axClose() {
      axModal.classList.remove("is-open");
      document.body.classList.remove("ax-lock");
      axModal.setAttribute("inert", "");
      if (axLast && axLast.focus) axLast.focus();
    }

    $$("[data-ax-zoom]").forEach(function (b) {
      b.addEventListener("click", function () {
        var page = b.getAttribute("data-ax-zoom");
        var i = 0;
        axSlides.forEach(function (s, k) { if (s.page === page) i = k; });
        axOpen(i, b);
      });
    });
    if (axCloseBtn) axCloseBtn.addEventListener("click", axClose);
    if (axPrev) axPrev.addEventListener("click", function () { axShow(axIndex - 1); });
    if (axNext) axNext.addEventListener("click", function () { axShow(axIndex + 1); });
    axModal.addEventListener("click", function (e) { if (e.target === axModal) axClose(); });
    document.addEventListener("keydown", function (e) {
      if (!axIsOpen()) return;
      if (e.key === "Escape") { e.preventDefault(); axClose(); return; }
      if (e.key === "ArrowLeft") { axShow(axIndex - 1); return; }
      if (e.key === "ArrowRight") { axShow(axIndex + 1); return; }
      if (e.key !== "Tab") return;
      var f = $$("button, [href]", axModal).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

