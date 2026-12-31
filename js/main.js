/* 국보감정평가법인 — 화면 동작 */
/* 내용 설정(실적·의뢰서 파일·상담 이메일)은 js/site-data.js 에 있고, admin.html 에서 고칩니다. */
const SITE = window.SITE_DATA || {};
const DOWNLOAD_FILES = SITE.downloads || {};
const BOOKING_EMAIL = typeof SITE.bookingEmail === 'string' ? SITE.bookingEmail.trim() : '';

/* ===== 관리자 모드 =====
   하단 「관리자 모드」 버튼 → 비밀번호 입력 → 실적 칸에서 추가·삭제.
   비밀번호는 암호화된 값(site-data.js 의 adminPasswordHash)만 저장되며,
   관리자 모드의 「비밀번호 변경」에서 언제든 바꿀 수 있습니다. 처음 비밀번호는 안내받은 값입니다.
   실제 저장은 GitHub 접근 토큰이 있어야만 됩니다.
   REPO: 실적이 저장될 GitHub 저장소 */
const DEFAULT_ADMIN_HASH = 'a5080256f8f4970b0a8dc82495f608f10dd83d083725031ff0a775ec31f3eb3c';
const REPO = { owner: 'hsyhjk0220', repo: '-', branch: 'main', path: 'js/site-data.js' };

(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const won = n => Math.round(n).toLocaleString('ko-KR');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const toastEl = $('#toast');
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ---------------- 상단 메뉴 ---------------- */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menuBtn = $('.menu-toggle');
  const mobileMenu = $('#mobileMenu');
  function setMenu(open) {
    mobileMenu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    menuBtn.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  menuBtn.addEventListener('click', () => setMenu(mobileMenu.hidden));
  mobileMenu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !mobileMenu.hidden) setMenu(false); });

  // 현재 구역 메뉴 강조
  const navLinks = $$('.gnb a');
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.id;
      navLinks.forEach(a => {
        const match = a.getAttribute('href') === '#' + id &&
          (id !== 'fee' || a.dataset.feeTab === (currentFeeTab === 'partner' ? 'partner' : 'calc'));
        a.classList.toggle('is-current', match);
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['services', 'about', 'fee', 'location', 'booking', 'home'].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });

  /* ---------------- 1. 첫 화면 슬라이드 ---------------- */
  const slides = [
    {
      eyebrow: '국보감정평가법인 · 담보 · 금융 평가',
      title: '대출 심사에 필요한 가치,<br>근거부터 분명하게',
      desc: '금융기관 담보평가와 PF 사업성 검토를 약속한 일정에 맞춰 진행합니다. 숫자보다 먼저 판단의 근거를 보여 드립니다.',
      points: ['담보평가', '사업성 검토', '일정 협의'],
    },
    {
      eyebrow: '국보감정평가법인 · 기업 · 회계 평가',
      title: '장부 속 자산의<br>지금 가치를 확인합니다',
      desc: '자산재평가와 기업가치, 무형자산 평가까지. 회계 기준일과 감사 일정에 맞춰 평가서를 준비합니다.',
      points: ['자산재평가', '기업가치', '무형자산'],
    },
    {
      eyebrow: '국보감정평가법인 · 보상 · 정비사업 평가',
      title: '내 땅과 건물,<br>정당한 평가에서 시작합니다',
      desc: '공익사업 토지보상과 재개발·재건축 종전·종후자산 평가를 사업 단계에 맞춰 수행합니다.',
      points: ['토지보상', '재개발', '재건축'],
    },
    {
      eyebrow: '국보감정평가법인 · 소송 · 세무 평가',
      title: '다툼과 신고 앞에서<br>설명할 수 있는 가격',
      desc: '소송 감정, 상속·증여 신고, 재산분할에 필요한 시가를 기준일과 근거를 갖춰 산정합니다.',
      points: ['소송', '상속·증여', '재산분할'],
    },
  ];
  const DURATION = 6500;
  let cur = 0, playing = !reduceMotion, startT = 0, elapsed = 0, raf;
  const imgs = $$('.hero-img');
  const tabs = $$('.hero-tabs button');
  const copy = $('.hero-copy');
  const bar = $('#heroBar');
  const pauseBtn = $('#heroPause');

  function show(i) {
    i = (i + slides.length) % slides.length;
    if (i === cur) return;
    cur = i;
    const s = slides[i];
    imgs.forEach((im, k) => im.classList.toggle('is-active', k === i));
    tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
    // 탭 줄만 가로로 맞춤(페이지 전체는 움직이지 않게)
    const row = tabs[i].parentElement;
    const tl = tabs[i].offsetLeft - row.offsetLeft;
    if (tl < row.scrollLeft || tl + tabs[i].offsetWidth > row.scrollLeft + row.clientWidth) row.scrollTo({ left: tl - 8, behavior: 'smooth' });
    copy.classList.add('is-out');
    setTimeout(() => {
      $('#heroEyebrow').textContent = s.eyebrow;
      $('#heroTitle').innerHTML = s.title;
      $('#heroDesc').textContent = s.desc;
      $('#heroPoints').innerHTML = s.points.map(p => `<li>${p}</li>`).join('');
      copy.classList.remove('is-out');
    }, 280);
    elapsed = 0; startT = performance.now();
  }
  function tick(now) {
    if (playing) {
      const t = elapsed + (now - startT);
      bar.style.width = Math.min(100, (t / DURATION) * 100) + '%';
      if (t >= DURATION) show(cur + 1);
    }
    raf = requestAnimationFrame(tick);
  }
  function setPlaying(p) {
    if (p) { startT = performance.now(); } else { elapsed += performance.now() - startT; }
    playing = p;
    pauseBtn.querySelector('use').setAttribute('href', p ? '#i-pause' : '#i-play');
    pauseBtn.setAttribute('aria-label', p ? '자동 넘김 멈추기' : '자동 넘김 다시 시작');
  }
  tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
  $('#heroPrev').addEventListener('click', () => show(cur - 1));
  $('#heroNext').addEventListener('click', () => show(cur + 1));
  pauseBtn.addEventListener('click', () => setPlaying(!playing));
  if (reduceMotion) setPlaying(false);
  startT = performance.now();
  raf = requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlaying(false); });
  // 휴대폰 밀어서 넘기기
  let sx = null;
  const hero = $('.hero');
  hero.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    sx = null;
  });

  /* ---------------- 3. 평가업무 ---------------- */
  const CAT = { finance: '금융·기업', renewal: '보상·정비', legal: '소송·세무' };
  const services = [
    { cat: 'finance', title: '담보 감정평가',
      desc: '금융기관 대출을 위한 토지·건물·집합건물의 담보가치를 산정합니다. PF 사업장 준공 전후 가치 검토도 함께 합니다.',
      period: '자료 접수 후 약 3~5영업일',
      docs: ['등기사항증명서', '토지·건축물대장', '임대차 현황(임대차계약서)', '금융기관 의뢰서'],
      criteria: ['인근 거래·임대 사례와의 비교', '선순위 권리와 임대차 관계', '환가성과 시장 상황'] },
    { cat: 'finance', title: '자산재평가·회계 목적 평가',
      desc: '재무제표에 반영할 유형자산과 투자부동산의 공정가치를 회계 기준에 맞춰 평가합니다.',
      period: '자산 규모에 따라 약 2~4주',
      docs: ['자산 명세', '최근 재무제표', '평가 기준일', '감사인 요청 사항(있는 경우)'],
      criteria: ['회계 기준(K-IFRS 등)에서 정한 공정가치', '최고최선의 이용', '자산별 감가와 잔존가치'] },
    { cat: 'finance', title: '기업가치·무형자산 평가',
      desc: 'M&A, 주식 매수청구, 현물출자 등에서 기업 전체 또는 특허·상표 같은 무형자산의 가치를 산정합니다.',
      period: '범위 협의 후 약 3~6주',
      docs: ['최근 3개년 재무제표', '사업계획서', '특허·상표 등 권리 등록 서류'],
      criteria: ['현금흐름 할인법 등 수익 기반 평가', '유사 기업·거래 비교', '할인율과 성장률 가정의 근거'] },
    { cat: 'renewal', title: '토지보상 평가',
      desc: '도로·철도·택지 등 공익사업에 편입된 토지와 지장물, 영업손실의 정당한 보상액을 산정합니다.',
      period: '사업 일정에 따름(협의 시 안내)',
      docs: ['보상계획 안내문', '토지·물건 조서', '소유자 확인 서류'],
      criteria: ['공시지가 기준 보상 원칙', '개발이익 배제와 이용 상황', '지장물·영업손실의 실제 현황'] },
    { cat: 'renewal', title: '재개발·재건축 평가',
      desc: '정비사업의 종전자산·종후자산 평가, 국공유지 처분과 매도청구 소송에 필요한 평가를 수행합니다.',
      period: '사업 단계별 일정 협의',
      docs: ['사업시행 인가 서류', '조합 자료(조합원 명부 등)', '등기사항증명서'],
      criteria: ['도시정비법상 평가 기준', '조합원 간 형평성', '분양 예정 자산의 시장성'] },
    { cat: 'renewal', title: '국공유지·공공자산 매입·매각 평가',
      desc: '국가·지방자치단체·공공기관이 재산을 사고팔거나 대부료를 정할 때 필요한 가격을 산정합니다.',
      period: '자료 접수 후 약 1~2주',
      docs: ['재산 목록', '지적도', '이용 현황 자료'],
      criteria: ['관계 법령의 평가 방법', '현재 이용 상황과 제한 사항', '인근 거래 사례'] },
    { cat: 'legal', title: '소송·경매 평가',
      desc: '법원이 지정하는 소송 감정과 경매 평가, 임대료·보증금 분쟁에 필요한 시가와 임료를 산정합니다.',
      period: '법원 지정 기한 내',
      docs: ['사건번호', '감정 신청 내용(감정사항)', '등기사항증명서'],
      criteria: ['감정사항에 대한 정확한 답변', '기준 시점과 대상 범위', '양측 주장에 대한 중립적 검토'] },
    { cat: 'legal', title: '상속·증여·양도 평가',
      desc: '상속세·증여세·양도세 신고에 필요한 시가를 평가 기준일에 맞춰 산정합니다. 꼬마빌딩·비주거용 부동산 평가도 합니다.',
      period: '자료 접수 후 약 1~2주',
      docs: ['평가 기준일(상속개시일·증여일)', '등기사항증명서', '임대차계약서'],
      criteria: ['세법상 시가 인정 범위', '기준일 전후 거래 사례', '임대 수익과 관리 상태'] },
    { cat: 'legal', title: '매매·시가 참고 평가',
      desc: '부동산을 사고팔기 전, 특수관계인 거래나 내부 의사결정을 위해 적정 시가를 확인합니다.',
      period: '자료 접수 후 약 3~7영업일',
      docs: ['토지·건축물대장', '거래 예정 조건', '사진 등 현황 자료'],
      criteria: ['인근 시세와 거래 사례', '물건의 개별 특성', '거래 목적에 맞는 가격 기준'] },
  ];
  const grid = $('#serviceGrid');
  grid.innerHTML = services.map((s, i) => `
    <article class="svc" data-cat="${s.cat}" data-i="${i}">
      <div class="svc-meta"><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="cat ${s.cat}">${CAT[s.cat]}</span></div>
      <h3>${s.title}</h3>
      <p>${s.desc}</p>
      <div class="svc-foot">
        <button class="svc-more" type="button" data-detail="${i}">준비서류·기준 보기 <svg><use href="#i-arrow-ur"/></svg></button>
        <button class="btn btn-line svc-book" type="button" data-book="${i}">상담 신청</button>
      </div>
    </article>`).join('');

  let activeCat = 'all';
  const search = $('#serviceSearch');
  function filterServices() {
    const q = search.value.trim().replace(/\s+/g, '');
    let n = 0;
    $$('.svc', grid).forEach(card => {
      const s = services[card.dataset.i];
      const text = (s.title + s.desc + CAT[s.cat] + s.docs.join('')).replace(/\s+/g, '');
      const ok = (activeCat === 'all' || s.cat === activeCat) && (!q || text.includes(q));
      card.hidden = !ok;
      if (ok) n++;
    });
    $('#serviceEmpty').hidden = n > 0;
  }
  $$('.chip').forEach(c => c.addEventListener('click', () => {
    $$('.chip').forEach(x => x.classList.toggle('is-active', x === c));
    activeCat = c.dataset.cat;
    filterServices();
  }));
  search.addEventListener('input', filterServices);

  const modal = $('#serviceModal');
  let modalIdx = 0;
  function openDetail(i) {
    const s = services[i];
    modalIdx = i;
    $('#mCat').textContent = `${String(+i + 1).padStart(2, '0')} · ${CAT[s.cat]}`;
    $('#mTitle').textContent = s.title;
    $('#mDesc').textContent = s.desc;
    $('#mPeriod').textContent = s.period;
    $('#mDocs').innerHTML = s.docs.map(d => `<li>${d}</li>`).join('');
    $('#mCriteria').innerHTML = s.criteria.map(d => `<li>${d}</li>`).join('');
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
  }
  const closeModal = () => (modal.close ? modal.close() : modal.removeAttribute('open'));
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) closeModal(); });
  $('#mBook').addEventListener('click', () => { closeModal(); startBooking({ purpose: services[modalIdx].title }); });
  grid.addEventListener('click', e => {
    const d = e.target.closest('[data-detail]');
    const b = e.target.closest('[data-book]');
    if (d) openDetail(d.dataset.detail);
    if (b) startBooking({ purpose: services[b.dataset.book].title });
  });

  /* ---------------- 4. 수수료 ---------------- */
  // 국토교통부공고 제2026-145호(2026.2.9.) 기준 — [구간 상한, 기본액, 초과액 요율(/10,000), 구간 하한]
  const TIERS = [
    [5e7, 250000, 0, 0],
    [5e8, 250000, 11, 5e7],
    [1e9, 745000, 9, 5e8],
    [5e9, 1195000, 8, 1e9],
    [1e10, 4395000, 7, 5e9],
    [5e10, 7895000, 6, 1e10],
    [1e11, 31895000, 5, 5e10],
    [3e11, 56895000, 4, 1e11],
    [6e11, 136895000, 3, 3e11],
    [1e12, 226895000, 2, 6e11],
    [Infinity, 306895000, 1, 1e12],
  ];
  const MIN_FEE = 250000;
  function kor(n) {
    if (!n) return '0원';
    const jo = Math.floor(n / 1e12), eok = Math.floor((n % 1e12) / 1e8), man = Math.floor((n % 1e8) / 1e4);
    const parts = [];
    if (jo) parts.push(jo.toLocaleString() + '조');
    if (eok) parts.push(eok.toLocaleString() + '억');
    if (man) parts.push(man.toLocaleString() + '만');
    return (parts.join(' ') || n.toLocaleString()) + ' 원';
  }
  const tierLabel = t => {
    const f = v => v >= 1e12 ? (v / 1e12) + '조' : v >= 1e8 ? (v / 1e8).toLocaleString() + '억' : (v / 1e4).toLocaleString() + '만';
    if (t[3] === 0) return '5천만 원 이하';
    if (t[0] === Infinity) return '1조 원 초과';
    return `${f(t[3])} 초과 ${f(t[0])} 이하`.replace('5,000만', '5천만');
  };
  function fee(v) {
    const t = TIERS.find(t => v <= t[0]);
    const base = t[1] + Math.max(0, v - t[3]) * t[2] / 10000;
    const r1000 = x => Math.round(x / 1000) * 1000;
    return {
      tier: t,
      base: r1000(base),
      low: r1000(MIN_FEE + (base - MIN_FEE) * 0.8),
      high: r1000(MIN_FEE + (base - MIN_FEE) * 1.2),
    };
  }

  const amountInput = $('#amountInput');
  const range = $('#amountRange');
  let amount = 1.5e9, k = 1, purposeName = '담보·매매 참고';
  const LOG_MIN = 7, LOG_SPAN = 5; // 1천만 ~ 1조
  const toRange = v => Math.round((Math.log10(Math.max(1e7, Math.min(1e12, v))) - LOG_MIN) / LOG_SPAN * 1000);
  const fromRange = r => {
    const raw = Math.pow(10, LOG_MIN + LOG_SPAN * r / 1000);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)) - 1);
    return Math.round(raw / mag) * mag; // 앞 두 자리로 반올림
  };
  let lastFee;
  function renderFee(from) {
    const f = fee(amount);
    const kb = x => Math.round(x * k / 1000) * 1000;
    const base = kb(f.base), low = kb(f.low), high = kb(f.high);
    lastFee = { amount, base, low, high, purposeName };
    if (from !== 'input') amountInput.value = won(amount);
    if (from !== 'range') range.value = toRange(amount);
    range.style.setProperty('--p', (range.value / 10) + '%');
    $('#amountKor').textContent = kor(amount);
    $('#resBase').innerHTML = `${won(base)}<span>원</span>`;
    $('#resLow').textContent = won(low) + '원';
    $('#resHigh').textContent = won(high) + '원';
    $('#resTier').textContent = tierLabel(f.tier);
    $('#resFormula').textContent = f.tier[2] ? `${won(f.tier[1])} + 초과액 × ${f.tier[2]}/10,000` : `${won(f.tier[1])} (정액)`;
    $('#resPurpose').textContent = k > 1 ? `${purposeName} (할증 ×${k})` : `${purposeName} (할증 없음)`;
    $('#resVat').textContent = won(base * 0.1) + '원';
    $('#resTotal').textContent = won(base * 1.1) + '원';
    $$('#quickPicks button').forEach(b => b.classList.toggle('is-active', +b.dataset.v === amount));
  }
  amountInput.addEventListener('input', () => {
    const digits = amountInput.value.replace(/[^\d]/g, '').slice(0, 15);
    amount = +digits || 0;
    const pos = amountInput.value.length - amountInput.selectionStart;
    amountInput.value = digits ? won(amount) : '';
    try { amountInput.setSelectionRange(amountInput.value.length - pos, amountInput.value.length - pos); } catch (_) {}
    renderFee('input');
  });
  amountInput.addEventListener('blur', () => { if (!amount) { amount = 1e8; renderFee(); } });
  range.addEventListener('input', () => { amount = fromRange(+range.value); renderFee('range'); });
  $('#quickPicks').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    amount = +b.dataset.v; renderFee();
  });
  $('#purposeCards').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#purposeCards button').forEach(x => x.classList.toggle('is-active', x === b));
    k = +b.dataset.k; purposeName = b.dataset.name; renderFee();
  });
  renderFee();

  // 요율표
  $('#rateBody').innerHTML = TIERS.map(t => `<tr>
      <td>${tierLabel(t)}</td>
      <td>${won(t[1])}원</td>
      <td>${t[2] ? `초과액 × ${t[2]}/10,000` : '—'}</td>
      <td>${t[0] === Infinity ? '—' : won(fee(t[0]).base) + '원'}</td></tr>`).join('');

  // 탭 전환
  let currentFeeTab = 'calc';
  function setFeeTab(name) {
    currentFeeTab = name;
    $$('#fee .seg button').forEach(b => { const on = b.dataset.tab === name; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    $$('#fee .tab-panel').forEach(p => { const on = p.dataset.panel === name; p.hidden = !on; p.classList.toggle('is-active', on); });
  }
  $$('#fee .seg button').forEach(b => b.addEventListener('click', () => setFeeTab(b.dataset.tab)));
  $$('[data-fee-tab]').forEach(a => a.addEventListener('click', () => setFeeTab(a.dataset.feeTab)));

  const calcMap = { '담보·매매 참고': '담보 감정평가', '상속·증여·세무': '상속·증여·양도 평가', '소송 감정': '소송·경매 평가' };
  $('#calcToBooking').addEventListener('click', () => {
    startBooking({ purpose: calcMap[purposeName] || '', fee: lastFee, memo: purposeName.startsWith('소급') ? '소급평가(기준일 6개월 이상 경과) 문의' : '' });
  });

  /* ---------------- 5. 상담 신청 ---------------- */
  const PURPOSES = services.map(s => s.title).concat(['기관·제휴 문의', '기타 문의']);
  const sel = $('#purposeSelect');
  sel.insertAdjacentHTML('beforeend', PURPOSES.map((p, i) => `<option value="${p}">${String(i + 1).padStart(2, '0')}. ${p}</option>`).join(''));
  const form = $('#bookingForm');
  const state = { purpose: '', method: '', date: '', dateLabel: '', time: '', fee: null };
  let step = 1;

  // 날짜: 달력(한 달 전체). 오늘과 지난 날짜는 막고, 이번 달부터 석 달 뒤까지 넘겨 볼 수 있음
  const d0 = new Date();
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // 공휴일(대체공휴일 포함). 해가 바뀌면 이 목록에 다음 해 날짜를 더해 주세요.
  const HOLIDAYS = {
    '2027-01-01': '신정', '2027-02-06': '설날 연휴', '2027-02-07': '설날', '2027-02-08': '설날 연휴', '2027-02-09': '대체공휴일',
    '2027-03-01': '삼일절', '2027-05-01': '근로자의 날', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-06-06': '현충일',
    '2027-08-15': '광복절', '2027-08-16': '대체공휴일', '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴',
    '2027-10-03': '개천절', '2027-10-04': '대체공휴일', '2027-10-09': '한글날', '2027-10-11': '대체공휴일',
    '2027-12-25': '성탄절', '2027-12-27': '대체공휴일',
    '2028-01-01': '신정', '2028-01-25': '설날 연휴', '2028-01-26': '설날', '2028-01-27': '설날 연휴',
    '2028-03-01': '삼일절', '2028-04-12': '국회의원 선거일', '2028-05-01': '근로자의 날', '2028-05-02': '부처님오신날', '2028-05-05': '어린이날',
    '2028-06-06': '현충일', '2028-08-15': '광복절', '2028-10-02': '추석 연휴', '2028-10-03': '추석·개천절',
    '2028-10-04': '추석 연휴', '2028-10-05': '대체공휴일', '2028-10-09': '한글날', '2028-12-25': '성탄절',
  };
  const isClosed = d => d.getDay() === 0 || d.getDay() === 6 || !!HOLIDAYS[ymd(d)];
  const firstBookable = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + 1);
  const calMin = new Date(firstBookable.getFullYear(), firstBookable.getMonth(), 1);
  const calMax = new Date(calMin.getFullYear(), calMin.getMonth() + 3, 1);
  let calMonth = new Date(calMin);
  function renderCal() {
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    $('#calTitle').textContent = `${y}년 ${m + 1}월`;
    $('#calPrev').disabled = calMonth <= calMin;
    $('#calNext').disabled = calMonth >= calMax;
    const lead = new Date(y, m, 1).getDay();
    const last = new Date(y, m + 1, 0).getDate();
    let html = '<span class="cal-blank"></span>'.repeat(lead);
    for (let day = 1; day <= last; day++) {
      const d = new Date(y, m, day);
      const key = ymd(d);
      const wd = d.getDay();
      const hol = HOLIDAYS[key];
      const cls = [wd === 0 || hol ? 'sun' : wd === 6 ? 'sat' : '', key === state.date ? 'is-active' : '', key === ymd(d0) ? 'today' : ''].join(' ').trim();
      const off = d < firstBookable || isClosed(d);
      const why = hol ? ` (${hol}, 휴무)` : (wd === 0 || wd === 6) ? ' (주말 휴무)' : '';
      html += `<button type="button" class="${cls}" data-d="${key}" data-label="${m + 1}월 ${day}일 (${WD[wd]})" aria-label="${m + 1}월 ${day}일 ${WD[wd]}요일${why}"${hol ? ` title="${hol}"` : ''}${off ? ' disabled' : ''}>${day}${hol ? '<i class="hol-dot"></i>' : ''}</button>`;
    }
    $('#dateRow').innerHTML = html;
  }
  $('#calPrev').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCal(); });
  $('#calNext').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCal(); });
  renderCal();
  form.needBy.min = ymd(d0);

  function pick(container, attr, key, labelKey) {
    $(container).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      $$(container + ' button').forEach(x => x.classList.toggle('is-active', x === b));
      state[key] = b.dataset[attr];
      if (labelKey) state[labelKey] = b.dataset.label;
      summary();
    });
  }
  pick('#methodCards', 'm', 'method');
  pick('#dateRow', 'd', 'date', 'dateLabel');
  pick('#timeRow', 't', 'time');
  sel.addEventListener('change', () => { state.purpose = sel.value; sel.classList.remove('invalid'); summary(); });

  function summary() {
    $('#sumPurpose').textContent = state.purpose || '—';
    $('#sumMethod').textContent = state.method || '—';
    $('#sumWhen').textContent = state.date ? `${state.dateLabel}${state.time ? ' · ' + state.time : ''}` : '—';
    $('#sumFeeRow').hidden = !state.fee;
    if (state.fee) $('#sumFee').textContent = `${won(state.fee.low)}~${won(state.fee.high)}원`;
  }
  function goStep(n) {
    step = n;
    $$('.b-step', form).forEach(s => s.classList.toggle('is-active', +s.dataset.step === n));
    $$('#stepList li').forEach((li, i) => { li.classList.toggle('is-active', i + 1 === n); li.classList.toggle('is-done', i + 1 < n || n === 4); });
    const top = $('#booking .booking').getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * 0.6) $('#booking .booking').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    if (n === 4) $('.b-done').focus({ preventScroll: true });
  }
  function validate(n) {
    if (n === 1) {
      const ok = state.purpose && state.method;
      sel.classList.toggle('invalid', !state.purpose);
      $('#err1').hidden = ok; return ok;
    }
    if (n === 2) { const ok = state.date && state.time; $('#err2').hidden = ok; return ok; }
    if (n === 3) {
      let ok = true;
      let first = null;
      ['name', 'phone', 'org', 'clientAddr', 'kind', 'submitTo', 'address', 'siteName', 'sitePhone', 'siteRel'].forEach(f => {
        const v = form[f].value.trim();
        const bad = !v || ((f === 'phone' || f === 'sitePhone') && v.replace(/\D/g, '').length < 9);
        form[f].classList.toggle('invalid', bad);
        if (bad) { ok = false; first = first || form[f]; }
      });
      if (first) first.focus({ preventScroll: false });
      if (form.email.value && !form.email.checkValidity()) { form.email.classList.add('invalid'); ok = false; } else form.email.classList.remove('invalid');
      if (!form.agree.checked) ok = false;
      $('#err3').hidden = ok; return ok;
    }
    return true;
  }
  form.addEventListener('click', e => {
    if (e.target.closest('[data-next]')) { if (validate(step)) goStep(step + 1); }
    if (e.target.closest('[data-prev]')) goStep(step - 1);
  });
  form.addEventListener('change', () => {
    if (!$('#err3').hidden && form.agree.checked && !$('.b-step[data-step="3"] .invalid')) $('#err3').hidden = true;
  });
  form.addEventListener('input', e => { if (e.target.classList.contains('invalid') && e.target.value.trim()) e.target.classList.remove('invalid'); });
  // 현장조사 연락처: 의뢰인과 같음
  const same = $('#sameAsClient');
  function syncSite() {
    if (!same.checked) return;
    form.siteName.value = form.name.value; form.sitePhone.value = form.phone.value; form.siteRel.value = '본인';
    ['siteName', 'sitePhone', 'siteRel'].forEach(f => form[f].classList.remove('invalid'));
  }
  same.addEventListener('change', () => {
    ['siteName', 'sitePhone', 'siteRel'].forEach(f => { form[f].readOnly = same.checked; if (!same.checked) form[f].value = ''; });
    syncSite();
  });
  form.name.addEventListener('input', syncSite);
  form.phone.addEventListener('input', syncSite);

  const STORE = 'kukbo-bookings';
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch (_) { return []; } };
  const save = list => { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch (_) {} };

  let sending = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending || !validate(3)) return;
    const now = new Date();
    const no = `KB-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const rec = {
      no, purpose: state.purpose, method: state.method, when: `${state.dateLabel} ${state.time}`,
      name: form.name.value.trim(), phone: form.phone.value.trim(), org: form.org.value.trim(), email: form.email.value.trim(),
      clientAddr: form.clientAddr.value.trim(), kind: form.kind.value, submitTo: form.submitTo.value.trim(),
      address: form.address.value.trim(), ownerName: form.ownerName.value.trim(), ownerAddr: form.ownerAddr.value.trim(),
      site: `${form.siteName.value.trim()} · ${form.sitePhone.value.trim()} (${form.siteRel.value.trim()})`,
      needBy: form.needBy.value, memo: form.memo.value.trim(),
      fee: state.fee ? `${won(state.fee.low)}~${won(state.fee.high)}원 (평가액 ${kor(state.fee.amount)}, ${state.fee.purposeName})` : '',
      createdAt: now.toISOString(),
    };
    const list = load(); list.unshift(rec); save(list); updateCount();
    const rows = [['평가 목적', rec.purpose], ['상담 방식', rec.method], ['희망 일시', rec.when],
      ['의뢰인', `${rec.name} (${rec.org})`], ['연락처', rec.phone], rec.email && ['이메일', rec.email], ['의뢰인 주소', rec.clientAddr],
      ['물건 종류', rec.kind], ['소재지', rec.address], ['평가서 제출처', rec.submitTo],
      rec.ownerName && ['소유자(관리자)', rec.ownerName + (rec.ownerAddr ? ` · ${rec.ownerAddr}` : '')],
      !rec.ownerName && rec.ownerAddr && ['소유자(관리자) 주소', rec.ownerAddr],
      ['현장조사 연락처', rec.site], rec.needBy && ['평가 필요일', rec.needBy], rec.fee && ['예상 수수료', rec.fee], rec.memo && ['기타 참고사항', rec.memo]].filter(Boolean);
    $('#doneNo').textContent = no;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    $('#doneTable').innerHTML = rows.map(([a, b]) => `<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join('');
    const body = `[상담 신청] ${no}\n\n` + rows.map(([a, b]) => `${a}: ${b}`).join('\n');
    const subject = `[상담 신청] ${no} ${rec.name}`;
    $('#doneMail').href = `mailto:${BOOKING_EMAIL || 'hjh8887@daum.net'}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    // 담당자 이메일로 자동 전송
    let sent = false;
    if (BOOKING_EMAIL && !form._honey.value) {
      const btn = form.querySelector('button[type="submit"]');
      const label = btn.innerHTML;
      sending = true; btn.disabled = true; btn.textContent = '보내는 중…';
      try {
        const data = { _subject: subject, _template: 'table', _captcha: 'false', 신청번호: no };
        rows.forEach(([a, b]) => { data[a] = b; });
        if (rec.email) data._replyto = rec.email;
        const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 15000);
        const res = await fetch(`https://formsubmit.co/ajax/${BOOKING_EMAIL.trim()}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data), signal: ctrl.signal,
        });
        clearTimeout(tm);
        const j = await res.json().catch(() => ({}));
        sent = res.ok && String(j.success) !== 'false';
      } catch (_) { sent = false; }
      sending = false; btn.disabled = false; btn.innerHTML = label;
    }
    rec.sent = sent;
    list[0] = rec; save(list);
    const done = $('[data-step="4"]');
    done.classList.toggle('is-sent', sent);
    $('#doneMsg').textContent = sent
      ? '담당 감정평가사에게 신청 내용이 전달되었습니다. 확인 후 남겨 주신 연락처로 연락드리겠습니다.'
      : '자동 전송이 되지 않았습니다. 아래 「이메일로 접수 내용 보내기」를 눌러 보내 주시거나 전화 주세요.';
    $('#doneMail').textContent = sent ? '접수 내용 메일로 한 번 더 보내기' : '이메일로 접수 내용 보내기';
    $('#doneMail').className = sent ? 'btn btn-line' : 'btn btn-navy';
    goStep(4);
  });

  function resetBooking() {
    form.reset();
    ['siteName', 'sitePhone', 'siteRel'].forEach(f => (form[f].readOnly = false));
    Object.assign(state, { purpose: '', method: '', date: '', dateLabel: '', time: '', fee: null });
    $$('.is-active', form).forEach(b => { if (b.matches('button')) b.classList.remove('is-active'); });
    $$('.invalid', form).forEach(x => x.classList.remove('invalid'));
    $$('.err', form).forEach(x => (x.hidden = true));
    calMonth = new Date(calMin); renderCal(); summary(); goStep(1);
  }
  $('#doneNew').addEventListener('click', resetBooking);

  function startBooking({ purpose = '', fee = null, memo = '' } = {}) {
    setBookingTab('new');
    if (step === 4) resetBooking();
    if (purpose) { sel.value = purpose; state.purpose = purpose; sel.classList.remove('invalid'); }
    state.fee = fee;
    if (memo && !form.memo.value) form.memo.value = memo;
    summary();
    goStep(1);
    document.getElementById('booking').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    if (purpose) toast(`'${purpose}'(으)로 상담 신청을 시작합니다`);
  }
  $$('a[data-purpose]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); startBooking({ purpose: a.dataset.purpose }); }));

  // 내 신청 확인
  function updateCount() { $('#myCount').textContent = `(${load().length})`; }
  function renderMine() {
    const list = load();
    const box = $('#mineList');
    if (!list.length) {
      box.innerHTML = `<div class="mine-empty"><p>이 기기에서 신청한 상담이 없습니다.</p><button class="btn btn-navy" type="button" data-go-new>새 상담 신청</button></div>`;
      return;
    }
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    box.innerHTML = `<p class="mini-label">이 기기에서 신청한 상담 ${list.length}건</p>` + list.map((r, i) => `
      <div class="mine-item">
        <div class="mine-top"><b>${r.no}</b><span class="badge">접수 · 확인 대기</span></div>
        <p><strong>${esc(r.purpose)}</strong> · ${esc(r.method)}</p>
        <p>${esc(r.when)} · ${esc(r.name)}</p>
        <button class="btn btn-line" type="button" data-cancel="${i}">신청 기록 지우기</button>
      </div>`).join('');
  }
  $('#mineList').addEventListener('click', e => {
    if (e.target.closest('[data-go-new]')) setBookingTab('new');
    const c = e.target.closest('[data-cancel]');
    if (c && confirm('이 기기에서 신청 기록을 지울까요? 이미 연락받으신 일정은 전화로 취소해 주세요.')) {
      const list = load(); list.splice(+c.dataset.cancel, 1); save(list); updateCount(); renderMine();
    }
  });
  function setBookingTab(name) {
    $$('#booking .seg button').forEach(b => { const on = b.dataset.btab === name; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    $$('[data-bpanel]').forEach(p => (p.hidden = p.dataset.bpanel !== name));
    if (name === 'mine') renderMine();
  }
  $$('#booking .seg button').forEach(b => b.addEventListener('click', () => setBookingTab(b.dataset.btab)));
  updateCount();

  /* ---------------- 법인소개 실적 (js/site-data.js) ---------------- */
  const CASE_KEYS = { renewal: '보상·정비 평가', finance: '금융·기업 평가', legal: '소송·세무 평가' };
  let cases = (src => Object.fromEntries(Object.keys(CASE_KEYS).map(k => [k, (Array.isArray(src[k]) ? src[k] : []).filter(c => c && c.title).map(c => ({ date: String(c.date || ''), title: String(c.title), note: String(c.note || '') }))])))(SITE.cases || {});
  const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtCount = n => (n ? n.toLocaleString('ko-KR') : '00');

  function countUp(el, v) {
    if (!v || reduceMotion) { el.textContent = fmtCount(v); return; }
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / 1200);
      el.textContent = Math.round(v * (1 - Math.pow(1 - p, 3))).toLocaleString('ko-KR');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const statEls = $$('[data-stat]');
  statEls.forEach(el => { el.textContent = cases[el.dataset.stat].length ? '0' : '00'; });
  const statOb = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    statOb.disconnect();
    statEls.forEach(el => countUp(el, cases[el.dataset.stat].length));
  }, { threshold: 0.4 });
  statOb.observe($('#stats'));
  if (typeof SITE.casesAsOf === 'string' && SITE.casesAsOf.trim()) $('#statsAsOf').textContent = SITE.casesAsOf.trim() + ' · ';

  const cModal = $('#caseModal');
  let cKey = 'renewal';
  const refreshCounts = () => statEls.forEach(el => { el.textContent = fmtCount(cases[el.dataset.stat].length); });

  /* ----- 관리자 모드 ----- */
  const ADMIN_KEY = 'kukbo-admin-on', CONN_KEY = 'kukbo-admin-conn';
  let admin = sessionStorage.getItem(ADMIN_KEY) === '1';
  const getConn = () => { try { const c = JSON.parse(localStorage.getItem(CONN_KEY)); return c && c.token ? { ...REPO, ...c } : null; } catch (_) { return null; } };
  const b64e = t => { const by = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < by.length; i += 0x8000) s += String.fromCharCode(...by.subarray(i, i + 0x8000)); return btoa(s); };
  const b64d = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
  async function gh(conn, method, body) {
    const url = `https://api.github.com/repos/${encodeURIComponent(conn.owner)}/${encodeURIComponent(conn.repo)}/contents/${REPO.path}` + (method === 'GET' ? `?ref=${encodeURIComponent(conn.branch)}` : '');
    const res = await fetch(url, { method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${conn.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(j.message || res.status); e.status = res.status; throw e; }
    return j;
  }
  const ghErr = e => ({ 401: '토큰이 올바르지 않거나 만료되었습니다.', 403: '이 토큰에는 저장 권한이 없습니다 (Contents: Read and write 필요).', 404: '저장소를 찾을 수 없거나 토큰이 이 저장소에 접근할 수 없습니다.', 409: '그 사이 내용이 바뀌었습니다. 다시 시도해 주세요.' }[e.status] || '저장하지 못했습니다. 인터넷 연결을 확인해 주세요.');
  // 저장소의 최신 site-data.js 를 받아 change(data) 로 고친 뒤 저장
  // 비밀번호 암호화(SHA-256). 보안 연결이 아니어서 crypto.subtle 이 없을 때를 위한 대체 구현 포함
  function sha256js(str) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const bytes = [...new TextEncoder().encode(str)], len = bytes.length * 8;
    bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (len >>> (i * 8)) & 0xff);
    const h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19], w = new Array(64);
    const r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
    }
    return h.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }
  async function hashPw(pw) {
    const str = 'kukbo-admin:' + pw;
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) {}
    return sha256js(str);
  }
  let adminHash = (typeof SITE.adminPasswordHash === 'string' && /^[0-9a-f]{64}$/.test(SITE.adminPasswordHash)) ? SITE.adminPasswordHash : DEFAULT_ADMIN_HASH;

  async function saveCases(change, message = '관리자 모드: 실적 수정') {
    const conn = getConn(); if (!conn) throw Object.assign(new Error('no conn'), { status: 401 });
    const f = await gh(conn, 'GET');
    const text = b64d(f.content), at = text.indexOf('window.SITE_DATA');
    const head = text.slice(0, at), data = JSON.parse(text.slice(text.indexOf('{', at), text.lastIndexOf('}') + 1));
    data.cases = data.cases || {};
    Object.keys(CASE_KEYS).forEach(k => { if (!Array.isArray(data.cases[k])) data.cases[k] = []; });
    change(data);
    Object.keys(CASE_KEYS).forEach(k => data.cases[k].sort((a, b) => String(b.date).localeCompare(String(a.date))));
    await gh(conn, 'PUT', { message, content: b64e(`${head}window.SITE_DATA = ${JSON.stringify(data, null, 2)};\n`), sha: f.sha, branch: conn.branch });
    Object.keys(CASE_KEYS).forEach(k => { cases[k] = data.cases[k].filter(c => c && c.title).map(c => ({ date: String(c.date || ''), title: String(c.title), note: String(c.note || '') })); });
  }
  async function pullLatest() {
    const conn = getConn(); if (!conn) return;
    try {
      const f = await gh(conn, 'GET'); const text = b64d(f.content), at = text.indexOf('window.SITE_DATA');
      const data = JSON.parse(text.slice(text.indexOf('{', at), text.lastIndexOf('}') + 1));
      if (/^[0-9a-f]{64}$/.test(data.adminPasswordHash || '')) adminHash = data.adminPasswordHash;
      Object.keys(CASE_KEYS).forEach(k => { cases[k] = (Array.isArray((data.cases || {})[k]) ? data.cases[k] : []).filter(c => c && c.title).map(c => ({ date: String(c.date || ''), title: String(c.title), note: String(c.note || '') })); });
      refreshCounts(); if (cModal.open) renderCases();
    } catch (_) {}
  }
  function setAdmin(on) {
    admin = on;
    if (on) sessionStorage.setItem(ADMIN_KEY, '1'); else sessionStorage.removeItem(ADMIN_KEY);
    $('#adminBar').hidden = !on;
    document.body.classList.toggle('is-admin', on);
    if (cModal.open) renderCases();
    if (on) pullLatest();
  }

  function renderCases() {
    const list = cases[cKey].map((c, i) => ({ ...c, i })).sort((a, b) => b.date.localeCompare(a.date));
    $('#cTitle').innerHTML = `${CASE_KEYS[cKey]} <span class="c-count">${list.length}건</span>`;
    $('#cList').innerHTML = list.length
      ? list.map(c => `<li><span class="c-date mono">${escH(c.date)}</span><div class="c-body"><b>${escH(c.title)}</b>${c.note ? `<small>${escH(c.note)}</small>` : ''}</div>${admin ? `<button type="button" class="c-del" data-del="${c.i}" aria-label="삭제"><svg><use href="#i-close"/></svg></button>` : ''}</li>`).join('')
      : `<li class="c-empty">${admin ? '아래에서 첫 실적을 추가해 주세요.' : '실적을 정리하고 있습니다. 자세한 내용은 전화로 문의해 주세요.'}</li>`;
    $('#cAdmin').hidden = !admin;
    const connected = !!getConn();
    $('#cConn').hidden = connected; $('#cAdd').hidden = !connected;
  }
  $('#stats').addEventListener('click', e => {
    const b = e.target.closest('[data-cases]'); if (!b) return;
    cKey = b.dataset.cases; renderCases();
    if (typeof cModal.showModal === 'function') cModal.showModal(); else cModal.setAttribute('open', '');
  });
  let busy = false;
  cModal.addEventListener('click', async e => {
    if (e.target === cModal || e.target.closest('[data-close]')) { cModal.close ? cModal.close() : cModal.removeAttribute('open'); return; }
    const d = e.target.closest('[data-del]');
    if (!d || !admin || busy) return;
    const c = cases[cKey][+d.dataset.del];
    if (!confirm(`「${c.title}」 실적을 삭제할까요?`)) return;
    busy = true; d.disabled = true;
    try {
      await saveCases(data => {
        const arr = data.cases[cKey], i = arr.findIndex(x => x.date === c.date && x.title === c.title && (x.note || '') === c.note);
        if (i >= 0) arr.splice(i, 1);
      });
      toast('삭제해서 홈페이지에 저장했습니다');
    } catch (err) { toast(ghErr(err)); }
    busy = false; renderCases(); refreshCounts();
  });
  $('#cConn').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, err = $('#cConnErr'), conn = { ...REPO, token: f.token.value.trim() };
    err.textContent = '확인 중…';
    try {
      await gh(conn, 'GET');
      localStorage.setItem(CONN_KEY, JSON.stringify({ owner: conn.owner, repo: conn.repo, branch: conn.branch, token: conn.token }));
      err.textContent = ''; f.reset(); toast('연결했습니다'); await pullLatest(); renderCases();
    } catch (x) { err.textContent = ghErr(x); }
  });
  $('#cAdd').addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const f = e.target, item = { date: f.date.value.replace('-', '.'), title: f.title.value.trim(), note: f.note.value.trim() };
    if (!item.date || !item.title) return;
    const btn = $('#cAddBtn'); busy = true; btn.disabled = true; btn.textContent = '저장 중…';
    try {
      await saveCases(data => { data.cases[cKey].push(item); });
      f.title.value = ''; f.note.value = '';
      toast(`${CASE_KEYS[cKey]} ${cases[cKey].length}건 · 홈페이지에 저장했습니다`);
    } catch (err) { toast(ghErr(err)); }
    busy = false; btn.disabled = false; btn.textContent = '추가하기';
    renderCases(); refreshCounts();
  });

  const login = $('#adminLogin'), loginForm = $('#adminLoginForm');
  $('#adminOpen').addEventListener('click', () => {
    if (admin) { toast('이미 관리자 모드입니다'); return; }
    loginForm.reset(); $('#alErr').textContent = '';
    if (typeof login.showModal === 'function') login.showModal(); else login.setAttribute('open', '');
    setTimeout(() => loginForm.pw.focus(), 50);
  });
  login.addEventListener('click', e => { if (e.target === login || e.target.closest('[data-close]')) login.close ? login.close() : login.removeAttribute('open'); });
  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (await hashPw(loginForm.pw.value) === adminHash) {
      login.close ? login.close() : login.removeAttribute('open');
      setAdmin(true); toast('관리자 모드입니다. 실적 칸을 눌러 추가·삭제하세요');
      $('#stats').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    } else {
      $('#alErr').textContent = '비밀번호가 맞지 않습니다.'; loginForm.pw.select();
    }
  });
  $('#adminExit').addEventListener('click', () => { setAdmin(false); toast('관리자 모드를 나왔습니다'); });

  // 비밀번호 변경
  const pwDlg = $('#pwChange'), pwForm = $('#pwChangeForm');
  $('#adminPw').addEventListener('click', () => {
    pwForm.reset(); $('#pwErr').textContent = '';
    $('#pwTokenRow').hidden = !!getConn();
    if (typeof pwDlg.showModal === 'function') pwDlg.showModal(); else pwDlg.setAttribute('open', '');
    setTimeout(() => pwForm.cur.focus(), 50);
  });
  pwDlg.addEventListener('click', e => { if (e.target === pwDlg || e.target.closest('[data-close]')) pwDlg.close ? pwDlg.close() : pwDlg.removeAttribute('open'); });
  pwForm.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#pwErr'), f = pwForm, nw = f.nw.value;
    if (await hashPw(f.cur.value) !== adminHash) { err.textContent = '현재 비밀번호가 맞지 않습니다.'; f.cur.select(); return; }
    if (nw.length < 4) { err.textContent = '새 비밀번호는 4자 이상으로 해 주세요.'; f.nw.focus(); return; }
    if (nw !== f.nw2.value) { err.textContent = '새 비밀번호 확인이 일치하지 않습니다.'; f.nw2.select(); return; }
    if (!getConn()) {
      const token = f.token.value.trim();
      if (!token) { err.textContent = '처음 한 번 GitHub 접근 토큰이 필요합니다.'; f.token.focus(); return; }
      try { await gh({ ...REPO, token }, 'GET'); localStorage.setItem(CONN_KEY, JSON.stringify({ owner: REPO.owner, repo: REPO.repo, branch: REPO.branch, token })); }
      catch (x) { err.textContent = ghErr(x); return; }
    }
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = '저장 중…'; err.textContent = '';
    try {
      const h = await hashPw(nw);
      await saveCases(data => { data.adminPasswordHash = h; }, '관리자 모드: 비밀번호 변경');
      adminHash = h;
      pwDlg.close ? pwDlg.close() : pwDlg.removeAttribute('open');
      toast('비밀번호를 바꿨습니다. 다음부터 새 비밀번호로 들어오세요');
    } catch (x) { err.textContent = ghErr(x); }
    btn.disabled = false; btn.textContent = '변경하기';
  });
  setAdmin(admin);

  /* ---------------- 의뢰서 다운로드 ---------------- */
  $$('[data-download]').forEach(a => {
    const file = (DOWNLOAD_FILES[a.dataset.download] || '').trim();
    if (file) {
      a.href = encodeURI(file);
      a.setAttribute('download', file.split('/').pop());
    } else {
      a.classList.add('is-pending');
      a.addEventListener('click', e => {
        e.preventDefault();
        toast('의뢰서 파일을 준비 중입니다. 이메일이나 전화로 요청해 주세요.');
      });
    }
  });

  /* ---------------- 6. 복사 버튼 ---------------- */
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const text = b.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch (_) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (__) {} ta.remove();
    }
    toast('복사했습니다: ' + text);
  }));
})();
