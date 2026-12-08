/* =========================================================================
   G2ROW 사이트 설정값 — 이 파일만 고치면 영상·채널·AI 상담·추천 장비가 바뀝니다.
   값이 비어 있으면 해당 영역은 기본 동작(준비 중 / 사이트 내 미니 상담)으로 대체됩니다.
   ========================================================================= */
window.G2ROW_CONFIG = {
  // 교육·솔루션 안내서 PDF 주소. 파일만 바꿔 넣으면 사이트는 그대로 새 파일을 내려준다.
  BROCHURE_URL: "/assets/docs/g2row-ax-guide.pdf",
  // 안내서 이름(모달·다운로드 버튼에 표시)
  BROCHURE_TITLE: "AX 안내서 — 교육 16 · 업종별 솔루션 6 · 장비 7 · 서비스 3",
  // 유튜브 채널 주소 (예: "https://www.youtube.com/@g2row")
  YOUTUBE_CHANNEL_URL: "",
  // 홍보 영상 ID (예: "dQw4w9WgXcQ" — 주소의 watch?v= 뒤 값)
  PROMO_VIDEO_ID: "",
  // 홍보 영상 제목(썸네일 위에 표시)
  PROMO_VIDEO_TITLE: "G2ROW 4주 교육 소개",
  // AI 상담사(상담썬) 상담창 주소. 비어 있으면 사이트 안 미니 상담(FAQ + 연락처 남기기)으로 동작한다.
  AI_COUNSELOR_URL: "",

  /* ------------------------------------------------------------------------
     추천 장비 · 제휴 리워드 링크  (「솔루션·장비」 > 서버 장비 구매 탭 하단)
     ------------------------------------------------------------------------
     · 링크를 채우는 곳은 각 항목의 coupangUrl / naverUrl 두 줄입니다.
       쿠팡파트너스 단축 주소(예: https://link.coupang.com/a/abcdEF),
       네이버 쇼핑커넥트 주소를 그대로 붙여 넣고 저장한 뒤 다시 빌드하면
       카드에 「쿠팡에서 보기」·「네이버에서 보기」 버튼이 그 링크로 열립니다.
     · 두 주소가 모두 비어 있는 카드는 「추천 모델 상담」 버튼만 보이고,
       누르면 상담 신청(관심 분야: 장비 구매 · 주변기기 추천 상담)으로 연결됩니다.
     · model 에 추천 모델명을 적으면 카드에 작게 표시됩니다(비워 두면 표시하지 않음).
     · cat 은 RECOMMENDED_GEAR_CATS 의 key 중 하나입니다(필터 버튼도 여기서 만들어짐).
     ===================================================================== */
  RECOMMENDED_GEAR_CATS: [
    { key: "field", label: "현장 운영 장비" },
    { key: "office", label: "사무·개발 환경" }
  ],

  RECOMMENDED_GEAR: [
    {
      id: "tablet",
      cat: "field",
      title: "태블릿 · 보호 커버",
      model: "",
      reason: "점검표·작업지시를 종이 대신 태블릿으로 바로 입력. 커버는 떨어뜨림과 먼지 대비용.",
      price: "30만~60만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "scanner",
      cat: "field",
      title: "바코드 · 문서 스캐너",
      model: "",
      reason: "입출고·재고를 찍어서 처리하고, 종이 서류는 한 대로 스캔해 보관.",
      price: "5만~30만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "label-printer",
      cat: "field",
      title: "라벨 · 문서 프린터",
      model: "",
      reason: "바코드 라벨과 거래명세서를 현장에서 바로 출력. 감열식은 잉크가 필요 없습니다.",
      price: "20만~60만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "pda",
      cat: "field",
      title: "산업용 PDA",
      model: "",
      reason: "장갑 낀 손, 야외 조도에서도 되는 바코드 스캔. 창고·생산동용 한 손 단말기.",
      price: "70만~120만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "pc",
      cat: "office",
      title: "사무용 PC",
      model: "",
      reason: "서버와 별개로 사무·개발용 PC가 한 대 더 필요할 때. 문서·브라우저·개발 도구 동시 사용.",
      price: "60만~120만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "desk",
      cat: "office",
      title: "높이조절 · 작업 책상",
      model: "",
      reason: "하루 종일 앉아 일하는 자리 — 서서 일하는 시간을 섞어 허리 부담을 나눕니다.",
      price: "20만~50만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "keyboard-mouse",
      cat: "office",
      title: "무선 키보드 · 마우스",
      model: "",
      reason: "케이블 없이 정리된 책상. 기기 여러 대를 오가며 쓰기 좋은 세트.",
      price: "3만~15만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "book-stand",
      cat: "office",
      title: "독서대 · 책받침",
      model: "",
      reason: "서류·태블릿을 눈높이로 올려 고개를 숙이는 시간을 줄입니다.",
      price: "1만~4만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "cooling-pad",
      cat: "office",
      title: "노트북 쿨링팬",
      model: "",
      reason: "노트북 발열과 팬 소음을 줄여 오래, 조용하게 씁니다.",
      price: "2만~5만 원대",
      coupangUrl: "",
      naverUrl: ""
    },
    {
      id: "heater",
      cat: "office",
      title: "미니 히터",
      model: "",
      reason: "겨울 사무실 손 시린 자리 곁에 두는 소형·저소음 난방.",
      price: "2만~5만 원대",
      coupangUrl: "",
      naverUrl: ""
    }
  ]
};
