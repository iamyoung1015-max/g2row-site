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
      "edu-ax-beginner": "교육 · AX 입문(원데이)",
      "edu-data-design": "교육 · 업무 데이터 설계",
      "edu-erp-lims": "교육 · ERP·LIMS 실무",
      "edu-counsel-ai": "교육 · 상담 AI 운영",
      "edu-automation": "교육 · 업무 자동화",
      "edu-ontology": "교육 · 온톨로지 설계",
      "edu-app-launch": "교육 · AI 앱 제작·스토어 출시",
      "edu-industry-testing": "교육 · 업종 실무 · 시험·검사·인증기관",
      "edu-industry-food": "교육 · 업종 실무 · 식품·K-푸드",
      "edu-industry-metal": "교육 · 업종 실무 · 금속·가공",
      "edu-industry-auto": "교육 · 업종 실무 · 자동차부품",
      "edu-industry-logistics": "교육 · 업종 실무 · 수산·물류·콜드체인",
      "edu-industry-service": "교육 · 업종 실무 · B2B 장비·유지관리",
      "ind-testing": "업종 · 시험·검사·인증기관",
      "ind-food": "업종 · 식품·K-푸드 제조",
      "ind-metal": "업종 · 금속·가공 제조",
      "ind-auto": "업종 · 자동차부품 제조",
      "ind-logistics": "업종 · 수산·물류·콜드체인",
      "ind-service": "업종 · B2B 장비·유지관리",
      "ind-none": "업종 · 내 업종 없음(요청)",
      "consulting": "컨설팅 · 업무 진단",
      "build-system": "구축 · 업무 시스템",
      "build-erp": "구축 · ERP·LIMS 연계",
      "build-ai": "구축 · 상담 AI·모바일",
      "maintenance": "유지관리",
      "solution-test-erp": "솔루션 · 시험검사 통합 ERP",
      "solution-edu-crm": "솔루션 · 바우보드 에듀",
      "solution-ai-hub": "솔루션 · AI 기록·자료 허브",
      "solution-counsel": "솔루션 · 상담썬",
      "sol-wms": "솔루션 · 창고관리(WMS)",
      "sol-location": "솔루션 · 로케이션 관리",
      "sol-lims": "솔루션 · LIMS 자동 업로드",
      "sol-erp": "솔루션 · 통합 ERP",
      "sol-mes": "솔루션 · 생산관리(MES)",
      "sol-ontology": "솔루션 · 온톨로지 스튜디오",
      "sol-kakao": "솔루션 · 카카오톡 수집",
      "sol-counsel": "솔루션 · 상담썬",
      "sol-cash": "솔루션 · 자금 대시보드",
      "sol-ai-hub": "솔루션 · AI 허브",
      "sunny-office": "솔루션 · 써니 오피스",
      "hardware-pc-mini": "장비 · 미니PC",
      "hardware-pc-std": "장비 · 보급형",
      "hardware-pc-high": "장비 · 고급형",
      "gear-server-voice": "장비 · 서버 (음성 전용)",
      "gear-server-office": "장비 · 서버 (업무 비서급)",
      "gear-server-large": "장비 · 서버 (대규모)",
      "gear-server-50": "장비 · 서버 (50명 규모)",
      "gear-server-s1": "장비 · 서버 (10만 원대 테스트용)",
      "gear-server-s2": "장비 · 서버 (50만 원대 미니PC)",
      "gear-server-s3": "장비 · 서버 (100만 원 미만)",
      "gear-server-s4": "장비 · 서버 (300만 원대)",
      "gear-server-s5": "장비 · 서버 (음성 전용 GPU)",
      "gear-server-s6": "장비 · 서버 (32B 업무 비서)",
      "gear-server-s7": "장비 · 서버 (70B 대규모)",
      "gear-setup": "장비 · 보유 장비 셋업(설치만)",
      "gear-pc": "장비 · PC·워크스테이션",
      "gear-laptop": "장비 · 노트북",
      "gear-tablet": "장비 · 태블릿·모바일",
      "gear-pda": "장비 · PDA(산업용 단말)",
      "gear-network": "장비 · 네트워크·주변기기",
      "gear-cat-pc": "장비 · PC·워크스테이션",
      "gear-cat-laptop": "장비 · 노트북",
      "gear-cat-tablet": "장비 · 태블릿·모바일",
      "gear-cat-pda": "장비 · PDA",
      "gear-cat-network": "장비 · 네트워크·주변기기",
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
      "sol-wms":           { interest: "sol-wms",           note: "[솔루션 · 창고관리(WMS)] 도입·체험 상담을 신청합니다." },
      "sol-location":      { interest: "sol-location",      note: "[솔루션 · 로케이션 관리] 도입·체험 상담을 신청합니다." },
      "sol-lims":          { interest: "sol-lims",          note: "[솔루션 · LIMS 자동 업로드] 연동 절차 상담을 신청합니다." },
      "sol-erp":           { interest: "sol-erp",           note: "[솔루션 · 통합 ERP] 도입·데모 상담을 신청합니다." },
      "sol-mes":           { interest: "sol-mes",           note: "[솔루션 · 생산관리(MES)] 도입·체험 상담을 신청합니다." },
      "sol-ontology":      { interest: "sol-ontology",      note: "[솔루션 · 온톨로지 스튜디오] 무료 검증·시연 상담을 신청합니다." },
      "sol-kakao":         { interest: "sol-kakao",         note: "[솔루션 · 카카오톡 수집] 수집 범위 상담을 신청합니다." },
      "sol-counsel":       { interest: "sol-counsel",       note: "[솔루션 · 상담썬] 도입·체험 상담을 신청합니다." },
      "sol-cash":          { interest: "sol-cash",          note: "[솔루션 · 자금 대시보드] 데모·도입 상담을 신청합니다." },
      "sol-ai-hub":        { interest: "sol-ai-hub",        note: "[솔루션 · AI 허브] 도입·체험 상담을 신청합니다." },
      "sunny-office":      { interest: "sunny-office",      note: "[써니 오피스] 도입 상담을 신청합니다." },
      "maintenance":       { kind: "other", interest: "maintenance", note: "[유지보수] 서버 운영·백업·장애 대응 상담을 신청합니다." },
      "sunny-edu":         { kind: "education", interest: "edu-unknown", note: "[써니 오피스] 교육 신청 상담을 원합니다." },
      "edu-ax-beginner":   { kind: "education", interest: "edu-ax-beginner", note: "[교육 · AX 입문 원데이] 일정과 비용 상담을 신청합니다." },
      "edu-data-design":   { kind: "education", interest: "edu-data-design", note: "[교육 · 업무 데이터 설계] 일정과 비용 상담을 신청합니다." },
      "edu-erp-lims":      { kind: "education", interest: "edu-erp-lims",    note: "[교육 · ERP·LIMS 실무] 일정과 비용 상담을 신청합니다." },
      "edu-counsel-ai":    { kind: "education", interest: "edu-counsel-ai",  note: "[교육 · 상담 AI 운영] 일정과 비용 상담을 신청합니다." },
      "edu-automation":    { kind: "education", interest: "edu-automation",  note: "[교육 · 업무 자동화] 일정과 비용 상담을 신청합니다." },
      "edu-ontology":     { kind: "education", interest: "edu-ontology",     note: "[교육 · 온톨로지 설계] 일정과 비용 상담을 신청합니다." },
      "edu-app-launch":   { kind: "education", interest: "edu-app-launch",   note: "[교육 · 비전공자 AI 앱 제작·스토어 출시] 일정과 비용 상담을 신청합니다." },
      "edu-industry-testing":   { kind: "education", interest: "edu-industry-testing",   note: "[교육 · 시험·검사·인증기관 실무] 일정과 비용 상담을 신청합니다." },
      "edu-industry-food":      { kind: "education", interest: "edu-industry-food",      note: "[교육 · 식품·K-푸드 스마트해썹 실무] 일정과 비용 상담을 신청합니다." },
      "edu-industry-metal":     { kind: "education", interest: "edu-industry-metal",     note: "[교육 · 금속·가공 MES·설비·불량] 일정과 비용 상담을 신청합니다." },
      "edu-industry-auto":      { kind: "education", interest: "edu-industry-auto",      note: "[교육 · 자동차부품 로트·EDI·품질] 일정과 비용 상담을 신청합니다." },
      "edu-industry-logistics": { kind: "education", interest: "edu-industry-logistics", note: "[교육 · 수산·물류·콜드체인 현장] 일정과 비용 상담을 신청합니다." },
      "edu-industry-service":   { kind: "education", interest: "edu-industry-service",   note: "[교육 · B2B 장비·유지관리 운영] 일정과 비용 상담을 신청합니다." },
      "ind-testing":      { kind: "build", interest: "ind-testing",   note: "[업종 패키지 · 시험·검사·인증기관] 도입·체험 상담을 신청합니다." },
      "ind-food":         { kind: "build", interest: "ind-food",       note: "[업종 패키지 · 식품·K-푸드 제조] 도입·체험 상담을 신청합니다." },
      "ind-metal":        { kind: "build", interest: "ind-metal",      note: "[업종 패키지 · 금속·가공 제조] 도입·체험 상담을 신청합니다." },
      "ind-auto":         { kind: "build", interest: "ind-auto",       note: "[업종 패키지 · 자동차부품 제조] 도입·체험 상담을 신청합니다." },
      "ind-logistics":    { kind: "build", interest: "ind-logistics",  note: "[업종 패키지 · 수산·물류·콜드체인] 도입·체험 상담을 신청합니다." },
      "ind-service":      { kind: "build", interest: "ind-service",    note: "[업종 패키지 · B2B 장비·유지관리] 도입·체험 상담을 신청합니다." },
      "ind-none":         { kind: "build", interest: "ind-none",       note: "[업종 패키지 · 내 업종 없음] 우리 업종 데모를 요청합니다. 업종:" },
      "hardware-pc-mini":  { interest: "hardware-pc-mini",  note: "[서버 장비 · 미니PC MSI Cubi NUC N150] 견적을 신청합니다." },
      "hardware-pc-std":   { interest: "hardware-pc-std",   note: "[서버 장비 · 보급형 HP 280 G9R i5] 견적을 신청합니다." },
      "hardware-pc-high":  { interest: "hardware-pc-high",  note: "[서버 장비 · 고급형 HP 280 G9R i7] 견적을 신청합니다." },
      "gear-server-voice": { interest: "gear-server-voice", note: "[장비 · 서버 음성 전용] 견적을 신청합니다." },
      "gear-server-office":{ interest: "gear-server-office",note: "[장비 · 서버 업무 비서급 32B] 견적을 신청합니다." },
      "gear-server-large": { interest: "gear-server-large", note: "[장비 · 서버 대규모 70B] 견적을 신청합니다." },
      "gear-server-50":    { interest: "gear-server-50",    note: "[장비 · 서버 50명 규모 구성] 견적을 신청합니다." },
      "gear-server-s1":    { interest: "gear-server-s1",    note: "[장비 · 서버 10만 원대 테스트용] 견적과 용도를 상담하고 싶습니다." },
      "gear-server-s2":    { interest: "gear-server-s2",    note: "[장비 · 서버 50만 원대 미니PC] 견적을 신청합니다." },
      "gear-server-s3":    { interest: "gear-server-s3",    note: "[장비 · 서버 100만 원 미만] 견적을 신청합니다." },
      "gear-server-s4":    { interest: "gear-server-s4",    note: "[장비 · 서버 300만 원대] 견적을 신청합니다." },
      "gear-server-s5":    { interest: "gear-server-s5",    note: "[장비 · 서버 음성 전용 GPU] 견적을 신청합니다." },
      "gear-server-s6":    { interest: "gear-server-s6",    note: "[장비 · 서버 32B 업무 비서] 견적을 신청합니다." },
      "gear-server-s7":    { interest: "gear-server-s7",    note: "[장비 · 서버 70B 대규모] 견적을 신청합니다." },
      "gear-setup":        { interest: "gear-setup",        note: "[장비 · 보유 장비 셋업] 지금 쓰는 장비에 설치만 하고 싶습니다." },
      "gear-pc":           { interest: "gear-pc",           note: "[장비 · PC·워크스테이션] 상담을 신청합니다." },
      "gear-laptop":       { interest: "gear-laptop",       note: "[장비 · 노트북] 상담을 신청합니다." },
      "gear-tablet":       { interest: "gear-tablet",       note: "[장비 · 태블릿·모바일] 상담을 신청합니다." },
      "gear-pda":          { interest: "gear-pda",          note: "[장비 · PDA 산업용 단말] 상담을 신청합니다." },
      "gear-network":      { interest: "gear-network",      note: "[장비 · 네트워크·주변기기] 상담을 신청합니다." },
      "gear-cat-pc":       { interest: "gear-cat-pc",       note: "[장비 · PC·워크스테이션] 상담을 신청합니다." },
      "gear-cat-laptop":   { interest: "gear-cat-laptop",   note: "[장비 · 노트북] 상담을 신청합니다." },
      "gear-cat-tablet":   { interest: "gear-cat-tablet",   note: "[장비 · 태블릿·모바일] 상담을 신청합니다." },
      "gear-cat-pda":      { interest: "gear-cat-pda",      note: "[장비 · PDA 산업용 단말] 상담을 신청합니다." },
      "gear-cat-network":  { interest: "gear-cat-network",  note: "[장비 · 네트워크·주변기기] 상담을 신청합니다." }
    };
    // 추천 장비 카드(config.js 의 RECOMMENDED_GEAR) — 구매 링크가 없을 때 「추천 모델 상담」으로 연결
    (CFG.RECOMMENDED_GEAR || []).forEach(function (g) {
      if (!g || !g.id) return;
      if (ITEMS["gear-" + g.id]) return;  // 장비 페이지에서 쓸 코드가 먼저 등록되어 있으면 그대로 둔다
      ITEMS["gear-" + g.id] = {
        interest: "gear-recommend",
        note: "[추천 장비 · " + (g.title || g.id) + "] 추천 모델을 문의합니다."
      };
    });
    var item = params.get("item") || params.get("topic");  // ?topic= 은 업종·교육 페이지에서 쓰는 같은 코드의 다른 이름
    if (item && ITEMS[item]) {
      var it = ITEMS[item];
      var kindSel = form.querySelector('[name="kind"]');
      if (kindSel && !params.get("course")) kindSel.value = "other";
      if (kindSel && it.kind) kindSel.value = it.kind;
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

