/* 국보감정평가법인 — 관리자 페이지
   js/site-data.js 를 GitHub 저장소에서 읽고, 고친 뒤 다시 저장(커밋)합니다.
   의뢰서 파일은 downloads/ 폴더에 올립니다. 토큰은 GitHub(api.github.com)로만 보냅니다. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const KEYS = { renewal: '보상·정비 평가', finance: '금융·기업 평가', legal: '소송·세무 평가' };
  const DATA_PATH = 'js/site-data.js';
  const CONN_KEY = 'kukbo-admin-conn';
  const DEFAULT_CONN = { owner: 'hsyhjk0220', repo: '-', branch: 'main' };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- 데이터 ---------- */
  function normalize(src) {
    src = src && typeof src === 'object' ? src : {};
    const cases = src.cases || {};
    return {
      ...src, // adminPasswordHash 등 이 화면에서 다루지 않는 값은 그대로 유지
      bookingEmail: typeof src.bookingEmail === 'string' ? src.bookingEmail : '',
      downloads: { appraisal: (src.downloads || {}).appraisal || '', desk: (src.downloads || {}).desk || '' },
      casesAsOf: typeof src.casesAsOf === 'string' ? src.casesAsOf : '',
      cases: Object.fromEntries(Object.keys(KEYS).map(k => [k, (Array.isArray(cases[k]) ? cases[k] : [])
        .filter(c => c && c.title).map(c => ({ date: String(c.date || ''), title: String(c.title), note: String(c.note || '') }))])),
    };
  }
  let data = normalize(window.SITE_DATA);
  let header = ''; // site-data.js 의 맨 위 설명 주석 (저장할 때 그대로 유지)
  let savedJSON = JSON.stringify(data);
  const dirty = () => JSON.stringify(data) !== savedJSON;

  function fileText() {
    const sorted = JSON.parse(JSON.stringify(data));
    Object.keys(KEYS).forEach(k => sorted.cases[k].sort((a, b) => b.date.localeCompare(a.date)));
    const head = header || `/* ================================================================
   홈페이지 내용 설정 — 관리자 페이지(admin.html)에서 저장하면 이 파일이 자동으로 바뀝니다.
   직접 고칠 때는 아래 { } 안의 따옴표·쉼표 형식을 그대로 지켜 주세요.
   ================================================================ */
`;
    return `${head}window.SITE_DATA = ${JSON.stringify(sorted, null, 2)};\n`;
  }
  function parseFile(text) {
    const at = text.indexOf('window.SITE_DATA');
    if (at < 0) throw new Error('site-data.js 형식이 아닙니다');
    header = text.slice(0, at);
    const json = text.slice(text.indexOf('{', at), text.lastIndexOf('}') + 1);
    return normalize(JSON.parse(json));
  }

  /* ---------- GitHub ---------- */
  let conn = null; // { owner, repo, branch, token }
  let dataSha = null;
  const b64FromBytes = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const b64FromText = t => b64FromBytes(new TextEncoder().encode(t));
  const textFromB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const pathURL = p => `https://api.github.com/repos/${encodeURIComponent(conn.owner)}/${encodeURIComponent(conn.repo)}/contents/${p.split('/').map(encodeURIComponent).join('/')}`;

  async function gh(method, path, body) {
    const url = pathURL(path) + (method === 'GET' ? `?ref=${encodeURIComponent(conn.branch)}` : '');
    const res = await fetch(url, {
      method,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${conn.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(j.message || `HTTP ${res.status}`); e.status = res.status; throw e; }
    return j;
  }
  const explain = e => ({
    401: '토큰이 올바르지 않거나 만료되었습니다. 토큰을 다시 확인해 주세요.',
    403: '이 토큰에는 저장 권한이 없습니다. 토큰의 Contents 권한을 Read and write 로 해 주세요.',
    404: '저장소·브랜치를 찾을 수 없거나, 토큰이 이 저장소에 접근할 수 없습니다. 이름과 브랜치(작업 중이면 PR 브랜치)를 확인해 주세요.',
    409: '그 사이 다른 곳에서 파일이 바뀌었습니다. 「연결하고 불러오기」를 다시 눌러 최신 내용을 받은 뒤 고쳐 주세요.',
    422: '저장 형식 오류입니다. 다시 시도해 주세요.',
  }[e.status] || `연결 오류: ${e.message}`);

  function setConnUI() {
    const on = !!conn;
    $('#conn').textContent = on ? `연결됨 · ${conn.owner}/${conn.repo} (${conn.branch})` : '연결 안 됨';
    $('#conn').classList.toggle('on', on);
    $('#disconnect').hidden = !on;
    $$('[data-up]').forEach(i => (i.closest('label').classList.toggle('is-off', !on)));
    refreshSave();
  }

  const connForm = $('#connForm');
  (() => {
    let saved = null; try { saved = JSON.parse(localStorage.getItem(CONN_KEY)); } catch (_) {}
    const v = { ...DEFAULT_CONN, ...(saved || {}) };
    connForm.owner.value = v.owner; connForm.repo.value = v.repo; connForm.branch.value = v.branch;
    if (saved && saved.token) { connForm.token.value = saved.token; connForm.remember.checked = true; }
  })();

  connForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (dirty() && !confirm('저장하지 않은 수정 내용이 있습니다. 저장소에서 다시 불러오면 사라집니다. 계속할까요?')) return;
    const f = connForm;
    conn = { owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim(), token: f.token.value.trim() };
    const msg = $('#connMsg'); msg.className = 'a-msg'; msg.textContent = '불러오는 중…';
    try {
      let text;
      try {
        const j = await gh('GET', DATA_PATH);
        dataSha = j.sha; text = textFromB64(j.content);
      } catch (err) {
        if (err.status !== 404) throw err;
        // 저장소는 있지만 파일이 없는 경우: 저장소 접근만 확인
        await gh('GET', '');
        dataSha = null; text = null;
      }
      if (text) data = parseFile(text);
      savedJSON = text ? JSON.stringify(data) : '';
      if (f.remember.checked) localStorage.setItem(CONN_KEY, JSON.stringify(conn));
      else localStorage.removeItem(CONN_KEY);
      msg.classList.add('ok');
      msg.textContent = text ? '연결되었습니다. 저장소의 최신 내용을 불러왔습니다.' : '연결되었습니다. 이 브랜치에는 아직 site-data.js 가 없어, 저장하면 새로 만들어집니다.';
      renderAll(); setConnUI();
    } catch (err) {
      conn = null; dataSha = null;
      msg.classList.add('err'); msg.textContent = explain(err);
      setConnUI();
    }
  });
  $('#disconnect').addEventListener('click', () => {
    conn = null; dataSha = null; localStorage.removeItem(CONN_KEY);
    connForm.token.value = ''; connForm.remember.checked = false;
    $('#connMsg').className = 'a-msg'; $('#connMsg').textContent = '연결을 끊고, 이 컴퓨터에 기억된 토큰을 지웠습니다.';
    setConnUI();
  });

  /* ---------- 실적 ---------- */
  let tab = 'renewal', editIdx = -1;
  const caseForm = $('#caseForm');
  function renderCases() {
    $$('#caseTabs [role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === tab)));
    $$('[data-n]').forEach(b => (b.textContent = data.cases[b.dataset.n].length));
    const list = data.cases[tab].map((c, i) => ({ ...c, i })).sort((a, b) => b.date.localeCompare(a.date));
    $('#caseList').innerHTML = list.length ? list.map(c => `
      <li class="${c.i === editIdx ? 'is-edit' : ''}">
        <span class="a-date">${esc(c.date)}</span>
        <div class="a-body"><b>${esc(c.title)}</b>${c.note ? `<small>${esc(c.note)}</small>` : ''}</div>
        <div class="a-acts"><button type="button" data-edit="${c.i}">수정</button><button type="button" data-del="${c.i}">삭제</button></div>
      </li>`).join('') : `<li class="a-empty">${KEYS[tab]} 실적이 아직 없습니다. 아래에서 추가해 주세요.</li>`;
  }
  function resetCaseForm() {
    editIdx = -1; caseForm.reset();
    $('#caseFormT').textContent = '실적 추가'; $('#caseSubmit').textContent = '추가하기'; $('#caseCancel').hidden = true;
  }
  $('#caseTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    tab = b.dataset.k; resetCaseForm(); renderCases();
  });
  $('#caseList').addEventListener('click', e => {
    const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
    if (ed) {
      const c = data.cases[tab][+ed.dataset.edit]; editIdx = +ed.dataset.edit;
      caseForm.date.value = c.date.replace('.', '-'); caseForm.title.value = c.title; caseForm.note.value = c.note;
      $('#caseFormT').textContent = '실적 수정'; $('#caseSubmit').textContent = '수정 완료'; $('#caseCancel').hidden = false;
      renderCases(); caseForm.scrollIntoView({ behavior: 'smooth', block: 'center' }); caseForm.title.focus({ preventScroll: true });
    }
    if (del) {
      const c = data.cases[tab][+del.dataset.del];
      if (!confirm(`「${c.title}」 실적을 삭제할까요?`)) return;
      data.cases[tab].splice(+del.dataset.del, 1); resetCaseForm(); renderCases(); refreshSave();
    }
  });
  caseForm.addEventListener('submit', e => {
    e.preventDefault();
    const c = { date: caseForm.date.value.replace('-', '.'), title: caseForm.title.value.trim(), note: caseForm.note.value.trim() };
    if (!c.date || !c.title) return;
    if (editIdx >= 0) { data.cases[tab][editIdx] = c; toast('수정했습니다'); } else { data.cases[tab].push(c); toast(`${KEYS[tab]} ${data.cases[tab].length}건`); }
    resetCaseForm(); renderCases(); refreshSave();
  });
  $('#caseCancel').addEventListener('click', () => { resetCaseForm(); renderCases(); });
  $('#asOf').addEventListener('input', e => { data.casesAsOf = e.target.value.trim(); refreshSave(); });

  /* ---------- 의뢰서 파일 ---------- */
  function renderFiles() {
    $$('.a-file').forEach(box => {
      const p = data.downloads[box.dataset.dl];
      box.querySelector('[data-now]').innerHTML = p ? `연결된 파일: <code>${esc(p)}</code>` : '<span class="a-none">연결된 파일 없음 · 홈페이지에서 「준비 중」 안내가 나옵니다</span>';
      box.querySelector('[data-clear]').hidden = !p;
    });
  }
  $$('.a-file').forEach(box => {
    const key = box.dataset.dl, input = box.querySelector('[data-up]');
    box.querySelector('label.a-upload').addEventListener('click', e => {
      if (!conn) { e.preventDefault(); toast('먼저 1번에서 GitHub에 연결해 주세요'); $('#secConn').scrollIntoView({ behavior: 'smooth' }); }
    });
    input.addEventListener('change', async () => {
      const file = input.files[0]; input.value = '';
      if (!file || !conn) return;
      if (file.size > 20 * 1024 * 1024) { toast('20MB 이하 파일만 올릴 수 있습니다'); return; }
      const name = file.name.replace(/[\\/:*?"<>|#%]+/g, '_').replace(/\s+/g, ' ').trim() || 'file';
      const path = `downloads/${name}`;
      box.classList.add('is-busy'); box.querySelector('[data-now]').textContent = '올리는 중…';
      try {
        let sha;
        try { sha = (await gh('GET', path)).sha; } catch (err) { if (err.status !== 404) throw err; }
        const bytes = new Uint8Array(await file.arrayBuffer());
        await gh('PUT', path, { message: `관리자: ${name} 올림`, content: b64FromBytes(bytes), branch: conn.branch, ...(sha ? { sha } : {}) });
        data.downloads[key] = path;
        toast('파일을 올렸습니다. 「홈페이지에 저장」을 눌러 버튼에 연결해 주세요');
      } catch (err) { toast(explain(err)); }
      box.classList.remove('is-busy'); renderFiles(); refreshSave();
    });
    box.querySelector('[data-clear]').addEventListener('click', () => {
      if (!confirm('다운로드 버튼과 파일의 연결을 해제할까요? (저장소의 파일은 지우지 않습니다)')) return;
      data.downloads[key] = ''; renderFiles(); refreshSave();
    });
  });

  /* ---------- 상담 이메일 ---------- */
  $('#bookingEmail').addEventListener('input', e => { data.bookingEmail = e.target.value.trim(); refreshSave(); });

  /* ---------- 저장 ---------- */
  function refreshSave() {
    const d = dirty();
    $('#saveBar').classList.toggle('is-dirty', d);
    $('#saveBtn').disabled = !d || !conn;
    $('#saveMsg').textContent = !d ? '바뀐 내용이 없습니다.'
      : conn ? '저장하지 않은 수정 내용이 있습니다.'
      : '수정 내용이 있습니다. 홈페이지에 저장하려면 1번에서 GitHub에 연결해 주세요.';
  }
  $('#saveBtn').addEventListener('click', async () => {
    if (!conn || !dirty()) return;
    const em = data.bookingEmail;
    if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast('상담 이메일 주소 형식을 확인해 주세요'); $('#bookingEmail').focus(); return; }
    const btn = $('#saveBtn'); btn.disabled = true; btn.textContent = '저장 중…';
    try {
      const j = await gh('PUT', DATA_PATH, { message: '관리자: 홈페이지 내용 수정', content: b64FromText(fileText()), branch: conn.branch, ...(dataSha ? { sha: dataSha } : {}) });
      dataSha = j.content.sha; savedJSON = JSON.stringify(data);
      toast('저장했습니다. 홈페이지에는 보통 1~2분 안에 반영됩니다');
    } catch (err) { toast(explain(err)); $('#saveMsg').textContent = explain(err); }
    btn.textContent = '홈페이지에 저장'; refreshSave();
  });
  $('#exportBtn').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([fileText()], { type: 'text/javascript;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'site-data.js'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('site-data.js 를 내려받았습니다. 저장소의 js/site-data.js 를 이 파일로 바꾸면 반영됩니다');
  });
  addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

  function renderAll() {
    resetCaseForm(); renderCases(); renderFiles();
    $('#asOf').value = data.casesAsOf; $('#bookingEmail').value = data.bookingEmail;
  }
  renderAll(); setConnUI();
})();
