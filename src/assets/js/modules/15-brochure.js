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

