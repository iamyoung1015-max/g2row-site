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

