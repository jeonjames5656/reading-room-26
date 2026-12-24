(() => {
  'use strict';
  if (window.parent !== window && window.name === 'qt-card-source') return;

  // SETUP.md 4단계에서 배포한 웹 앱의 /exec 주소를 따옴표 안에 넣으세요.
  const QT_API_URL = 'https://script.google.com/macros/s/AKfycbwjFwdd5sZvRuqQXiQr3mEGUryqPjYY4HvzaUauZBXeWE-7vnoerypoVEjec_HklJKy/exec';

  const home = document.getElementById('home');

  function makeReflectionNote() {
    const note = document.createElement('aside');
    note.className = 'qt-reflection-note';
    const title = document.createElement('strong');
    title.textContent = '🔒 하나님과 나만의 묵상';
    note.append(title, '이곳에 기록하신 묵상은 관리자에게도 전송되지 않습니다. 하나님 앞에서 마음을 열고 자유롭게 기록해 주세요.');
    return note;
  }

  if (home) {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(ua);
    const embedded = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER|Line\/|; wv\)/i.test(ua);
    const safari = ios && !embedded && /Version\/.*Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    const standalone = matchMedia('(display-mode: standalone)');
    const link = new URL('./q/', location.href).href;
    const guide = document.createElement('section');
    guide.className = 'section card';
    guide.id = 'ammi-install';
    guide.setAttribute('aria-labelledby','qt-install-title');
    guide.innerHTML = `
      <style>
      #ammi-install{background:linear-gradient(115deg,#fff 55%,#edf2ff);margin-bottom:0}
      #ammi-install h2{display:flex;align-items:center;gap:10px;margin:0;font-size:20px}
      #ammi-install img{width:42px;height:42px;border-radius:12px}
      #ammi-install p{margin:.6rem 0;color:#405376;font-size:15px}
      #ammi-install button{font:700 15px/1.5 var(--sans);padding:11px 15px;border:none;border-radius:12px;cursor:pointer;background:#2147c4;color:white}
      #ammi-install button+button{background:#e5edff;color:#193988}
      #ammi-install .actions{display:flex;flex-wrap:wrap;gap:8px}
      #ammi-install details{font-size:15px;margin-top:12px}
      #ammi-install summary{color:#2147c4;cursor:pointer;font-weight:700}
      #ammi-install ol{padding-left:1.4rem;margin:8px 0}
      #ammi-install input{width:100%;font-size:16px}
      #ammi-install [role=status]:empty{display:none}
      </style>
      <h2 id="qt-install-title"><img src="./icons/ammi-192.png" alt="">청소년 암미큐티 설치</h2>
      <p class="intro"></p>
      <div class="actions"><button type="button" class="start"></button><button type="button" class="copy">주소 복사</button></div>
      <p role="status"></p><input aria-label="설치할 주소" readonly hidden>
      <details class="droid"><summary>안드로이드 설치 방법</summary><ol>
      <li>Chrome에서 청소년 암미큐티를 열어 주세요.</li>
      <li>‘앱 설치하기’를 누르고 설치 창에서 <b>설치</b>를 선택하세요.</li>
      <li>창이 안 뜨면 오른쪽 위 <b>⋮ → 홈 화면에 추가 → 설치</b> 또는 ‘앱 설치’를 눌러 주세요.</li></ol></details>
      <details class="apple"><summary>아이폰 홈 화면에 추가하는 방법</summary><ol>
      <li>Safari에서 청소년 암미큐티를 열어 주세요.</li>
      <li>공유 버튼 <b>□↑</b>을 누르세요. 보이지 않으면 <b>… → 공유</b>를 선택하세요.</li>
      <li>아래로 내려 <b>홈 화면에 추가</b>를 누르세요. 항목이 없으면 ‘동작 편집’에서 추가하세요.</li>
      <li>‘웹 앱으로 열기’가 보이면 켠 뒤 오른쪽 위 <b>추가</b>를 누르세요.</li></ol></details>`;
    const get = s => guide.querySelector(s);
    const start = get('.start'), status = get('[role=status]');
    let pending = window.ammiInstallPrompt, installed = false;
    function refresh() {
      guide.hidden = installed || standalone.matches || navigator.standalone === true;
      const external = embedded || (ios && !safari);
      get('.intro').textContent = external ? '아래 버튼으로 브라우저를 열어 주세요. 이동이 안 되면 주소를 복사해 '+(ios?'Safari':'Chrome')+'에 붙여 넣으세요.' :
        ios ? 'Safari에서 공유 버튼을 눌러 홈 화면에 추가하세요.' :
        '홈 화면에서 아이콘 한 번으로 오늘의 말씀을 열어 보세요.';
      start.textContent = ios ? (safari ? '홈 화면 추가 방법' : 'Safari에서 열기') :
        pending ? '앱 설치하기' : android && embedded ? 'Chrome에서 열기' :
        android ? '앱 설치하기' : '휴대폰 설치 안내';
      get('.apple').hidden = android;
      get('.droid').hidden = ios;
    }
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault(); pending = e; refresh();
    });
    window.addEventListener('appinstalled', () => { installed=true; pending=null; window.ammiInstallPrompt=null; refresh() });
    standalone.addEventListener?.('change',refresh);
    start.onclick = async () => {
      if (ios && !safari) {
        get('.apple').open=true;
        status.textContent='Safari가 열리지 않으면 주소 복사를 눌러 주세요.';
        location.href=link.replace(/^https:/,'x-safari-https:');
        return;
      }
      if (ios) { get('.apple').open=true; return }
      if (pending) {
        const request=pending; pending=null; window.ammiInstallPrompt=null;
        try {
          await request.prompt();
          const result=await request.userChoice;
          status.textContent=result.outcome==='accepted'?'설치를 요청했습니다. 홈 화면을 확인해 주세요.':'나중에 브라우저 메뉴에서 설치할 수 있어요.';
          refresh(); return;
        } catch { status.textContent='브라우저 메뉴에서 직접 설치해 주세요.' }
      }
      get('.droid').open=true;
      if (android && embedded) {
        status.textContent='Chrome이 열리지 않으면 주소 복사를 눌러 주세요.';
        location.href='intent://'+link.slice(8)+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(link)+';end';
      } else if (!android) get('.apple').open=true;
      else status.textContent='지금은 자동 설치 창을 열 수 없어요. 아래 순서로 설치해 주세요.';
    };
    get('.copy').onclick=async()=>{
      try { await navigator.clipboard.writeText(link);status.textContent='주소를 복사했습니다. '+(ios?'Safari':android?'Chrome':'휴대폰 브라우저')+' 주소창에 붙여 넣으세요.' }
      catch {const field=get('input');field.value=link;field.hidden=false;field.select();status.textContent='아래 주소를 길게 눌러 복사하세요.'}
    };
    refresh();
    home.insertBefore(guide, home.querySelector('#archive'));
    guide.after(makeReflectionNote());
  }

  const readingBody = document.getElementById('reading-body');
  const readingTitle = document.getElementById('reading-title');

  function cardLink(inReader) {
    const a = document.createElement('a');
    a.className = 'button ammi-make';
    a.style.cssText = 'display:inline-block;margin:12px 0;padding:10px 18px;background:#2147c4;color:white;border-radius:12px;text-decoration:none;font:700 16px/1.6 system-ui';
    a.textContent = inReader ? '이 말씀으로 카드 만들기' : '큐티 카드 만들기';
    a.href = './cards.html';
    if (inReader) {
      function updateCardDate() {
        const date = location.hash.split('/').pop();
        a.hidden = !/^\d{2}-\d{2}$/.test(date);
        a.style.display = a.hidden ? 'none' : 'inline-block';
        a.href = './cards.html?date=' + encodeURIComponent(date);
      }
      window.addEventListener('hashchange', updateCardDate);
      updateCardDate();
    }
    return a;
  }
  if (home) home.querySelector('#today')?.insertAdjacentElement('afterend', cardLink(false));
  if (readingBody && readingTitle) {
    readingTitle.after(cardLink(true));
    const readerStyle = document.createElement('style');
    readerStyle.textContent = `
      #reading-body button.qt-jump {
        display:block; width:100%; min-height:44px; padding:.35rem 0;
        background:transparent; border:0; color:inherit; text-align:left;
        font:inherit; font-weight:700; cursor:pointer; scroll-margin-top:5rem;
      }
      #reading-body .qt-jump small {
        display:inline-block; margin-inline-start:.5em; padding:.12em .6em;
        border-radius:1em; font:600 .82rem/1.6 system-ui,sans-serif;
        color:#825512; background:#fff3db; white-space:nowrap;
      }
      #reading-body .qt-jump[data-back] small {color:#22578c;background:#e7f2fc}
      #reading-body .qt-jump:focus-visible {outline:2px solid #326eaa}
      #reading-body .qt-jump:hover small {text-decoration:underline}
      #reader #reading-title {
        font-family: "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif;
        font-weight: 800;
        line-height: 1.25;
        word-break: keep-all;
      }
      #reading-body .qt-reading-section-heading {
        margin: 2rem 0 1rem;
        padding: .6rem .85rem;
        border-inline-start: .25rem solid var(--qt-section-accent, #387259);
        border-radius: .25rem;
        background: var(--qt-section-background, #edf4ee);
        color: #2147c4;
        font-family: "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif;
        font-size: clamp(1.1rem, 3vw, 1.35rem);
        font-weight: 800;
        line-height: 1.4;
      }
      #reading-body [data-qt-section="flow"] {
        --qt-section-background: #edf5d9;
        --qt-section-accent: #628536;
      }
      #reading-body [data-qt-section="passage"] {
        --qt-section-background: #e7f2fc;
        --qt-section-accent: #326eaa;
      }
      #reading-body [data-qt-section="commentary"] {
        --qt-section-background: #fff3db;
        --qt-section-accent: #9c6b21;
      }
      :is(#home, #reading-body) .qt-reflection-note {
        margin: .75rem 0 1.5rem; padding: .9rem 1rem; border-radius: .75rem;
        background: #f7f4fc; color: #49385c; font-size: .98rem;
        line-height: 1.7; word-break: keep-all; overflow-wrap: anywhere;
      }
      :is(#home, #reading-body) .qt-reflection-note strong { display: block; margin-bottom: .25rem; }
      #reading-body [data-qt-section="questions"] {
        --qt-section-background: #f0e8f9;
        --qt-section-accent: #7852a0;
      }
    `;
    document.head.append(readerStyle);

    const sectionNames = new Map([
      ['말씀의 흐름', 'flow'],
      ['본문', 'passage'],
      ['해설', 'commentary'],
      ['질문', 'questions'],
    ]);
    const headingText = heading => heading.textContent.replace(/^[📖💡]\s*/u, '').trim();
    function linkSubtitles() {
      const groups = {passage:new Map(), commentary:new Map()};
      let group;
      for (const node of readingBody.children) {
        if (node.dataset.qtSection) {
          group = groups[node.dataset.qtSection];
          continue;
        }
        if (!group || !node.matches('p,h2,h3,h4,h5') || node.querySelector('button,a,br,input,textarea')) continue;
        const key = node.textContent.replace(/\s+/g, '').replace(/[–—~]/g, '-');
        if (!/^\d+[.)]/.test(key)) continue;
        group.set(key, group.has(key) ? null : node);
      }
      function makeJump(node, back) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'qt-jump';
        if (back) button.dataset.back = '';
        button.setAttribute('aria-label', node.textContent.trim() + (back ? ' 본문으로 이동' : ' 해설로 이동'));
        const hint = document.createElement('small');
        hint.textContent = back ? '본문 ↑' : '해설 ↓';
        button.append(...node.childNodes, hint);
        node.append(button);
        return button;
      }
      function jump(target) {
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      }
      for (const [key, passage] of groups.passage) {
        const commentary = groups.commentary.get(key);
        if (!passage || !commentary) continue;
        const down = makeJump(passage, false);
        const up = makeJump(commentary, true);
        down.addEventListener('click', () => jump(up));
        up.addEventListener('click', () => jump(down));
      }
    }

    function labelReadingSections() {
      const children = Array.from(readingBody.children);
      const headings = children.filter(node => /^H[2-5]$/.test(node.tagName));
      const oldCheck = headings.find(heading =>
        headingText(heading).replace(/\s+/g, '') === '아래링크클릭(큐티체크하기!)');
      if (oldCheck) {
        const divider = oldCheck.previousElementSibling;
        if (divider?.tagName === 'HR') divider.remove();
        for (const paragraph of children.slice(children.indexOf(oldCheck) + 1)) {
          if (paragraph.tagName !== 'P') break;
          const link = paragraph.querySelector('a');
          const isOldNote = paragraph.textContent.startsWith('입력할 때 확대가 되는 부분이 있습니다.');
          const isOldLink = link?.getAttribute('href') === 'https://qtqt.my.canva.site/dahoxzfhsb8'
            || (link?.textContent.trim() === '노션으로 보기'
              && link.getAttribute('href')?.startsWith('https://summer-krypton-716.notion.site/'));
          if (!isOldNote && !isOldLink) break;
          paragraph.remove();
        }
        oldCheck.remove();
      }

      const bodyHeading = headings.find(heading => headingText(heading) === '본문');
      const flowHeading = headings.find(heading => headingText(heading) === '말씀의 흐름');

      if (bodyHeading && !flowHeading) {
        const flowList = children.slice(0, children.indexOf(bodyHeading)).find(node => node.tagName === 'UL');
        if (flowList) {
          const label = document.createElement('h2');
          label.textContent = '말씀의 흐름';
          label.className = 'qt-reading-section-heading';
          label.dataset.qtSection = 'flow';
          flowList.before(label);
        }
      }

      for (const heading of headings) {
        const label = headingText(heading);
        const section = sectionNames.get(label);
        if (section) {
          heading.classList.add('qt-reading-section-heading');
          heading.dataset.qtSection = section;
          if (heading.textContent !== label) heading.textContent = label;
        } else if (heading === children[0] && label === readingTitle.textContent.trim()) {
          heading.hidden = true;
        }
      }
      const questions = readingBody.querySelector('[data-qt-section="questions"]');
      if (questions && !readingBody.querySelector('.qt-reflection-note')) {
        questions.after(makeReflectionNote());
      }
      linkSubtitles();
    }

    labelReadingSections();
    new MutationObserver(labelReadingSections).observe(readingBody, { childList: true });
  }

  if (!home || !readingBody) return;

  if (!/^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/.test(QT_API_URL)) return;

  const NAME_KEY = 'maeil-seonggyeong:qt-name';
  const NAME_PATTERN = /^[\p{L}][\p{L}\p{M} .·'’\-]{0,39}$/u;
  let name = '';
  try {
    const saved = localStorage.getItem(NAME_KEY);
    if (saved && NAME_PATTERN.test(saved)) name = saved;
  } catch (error) {
    // 저장이 제한된 브라우저에서도 이 페이지가 열린 동안은 사용할 수 있습니다.
  }
  let busy = false;
  let version = 0;

  const style = document.createElement('style');
  style.textContent = `
    .qt-online-panel{margin:1.5rem 0;padding:1rem;border:1px solid var(--line,#d9e1d6);border-radius:.75rem}
    .qt-online-panel [role=status]{margin:.25rem 0;color:var(--muted,#485951)}
    .qt-online-panel button,.qt-online-dialog button{font:inherit;cursor:pointer}
    .qt-online-panel button:disabled{opacity:.65;cursor:default}
    .qt-online-secondary{margin-left:.65rem;border:0;background:none;text-decoration:underline;color:inherit}
    .qt-online-dialog{width:min(27rem,calc(100% - 2rem));padding:1.25rem;border:1px solid #d9e1d6;border-radius:.85rem;color:#132656}
    .qt-online-dialog::backdrop{background:rgba(15,35,28,.6)}
    .qt-online-dialog input{display:block;box-sizing:border-box;width:100%;padding:.65rem .8rem;font:inherit;border:1px solid #829d8d;border-radius:.45rem}
    .qt-online-dialog [role=alert]{color:#922e24}
  `;
  document.head.append(style);

  const dialog = document.createElement('dialog');
  dialog.className = 'qt-online-dialog';
  dialog.setAttribute('aria-labelledby', 'qt-online-name-title');
  dialog.innerHTML = `
    <h2 id="qt-online-name-title">이름을 입력해 주세요</h2>
    <p>큐티 완료를 누르면 이름과 완료 시각이 비공개 기록표에 남습니다. 홈페이지에는 전체 인원수만 표시됩니다.</p>
    <form>
      <label for="qt-online-name">이름</label>
      <input id="qt-online-name" autocomplete="name" maxlength="40" required>
      <p role="alert"></p>
      <button class="button" type="submit">이름 저장</button>
      <button class="qt-online-secondary" type="button">취소</button>
    </form>
  `;
  document.body.append(dialog);
  const input = dialog.querySelector('input');
  const nameError = dialog.querySelector('[role="alert"]');
  const cancel = dialog.querySelector('button[type="button"]');

  function askName() {
    nameError.textContent = '';
    input.value = name;
    cancel.hidden = !name;
    if (!dialog.open) dialog.showModal();
    input.focus();
  }

  dialog.addEventListener('cancel', event => { if (!name) event.preventDefault(); });
  cancel.addEventListener('click', () => dialog.close());
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const candidate = input.value.normalize('NFC').trim().replace(/\s+/g, ' ');
    if (!NAME_PATTERN.test(candidate)) {
      nameError.textContent = '이름을 다시 확인해 주세요.';
      return;
    }
    name = candidate;
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch (error) {
      setStatus('이 브라우저에서는 다음 방문까지 이름을 저장할 수 없습니다.');
    }
    dialog.close();
  });

  function makePanel(inReader = false) {
    const panel = document.createElement('section');
    panel.className = 'qt-online-panel';
    panel.setAttribute('aria-label', '큐티 완료');
    panel.innerHTML = `
      <p><strong data-qt-count>오늘 완료 인원을 확인 중입니다.</strong></p>
      ${inReader ? '<p>큐티를 마쳤다면 본인 이름으로 아래 ‘큐티 완료’ 버튼을 눌러 주세요.</p>' : ''}
      <button class="button" type="button" data-qt-complete>큐티 완료</button>
      <button class="qt-online-secondary" type="button" data-qt-name>이름 변경</button>
      <p role="status"></p>
    `;
    panel.querySelector('[data-qt-complete]').addEventListener('click', complete);
    panel.querySelector('[data-qt-name]').addEventListener('click', askName);
    return panel;
  }

  const panels = [makePanel(), makePanel(true)];
  const archive = document.getElementById('archive');
  if (archive) archive.before(panels[0]);
  else home.append(panels[0]);
  readingBody.after(panels[1]);

  function setStatus(message) {
    panels.forEach(panel => { panel.querySelector('[role="status"]').textContent = message; });
  }

  function displayCount(count) {
    const message = count === null ? '오늘 완료 인원을 불러오지 못했습니다.' : '오늘 ' + count + '명 큐티 완료';
    panels.forEach(panel => { panel.querySelector('[data-qt-count]').textContent = message; });
  }

  async function request(url, options) {
    const response = await fetch(url, {
      credentials: 'omit',
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
      ...options,
    });
    if (!response.ok) throw new Error('request_failed');
    const result = await response.json();
    if (!result.ok) throw new Error(result.error || 'request_failed');
    if (!Number.isSafeInteger(result.count) || result.count < 0) throw new Error('invalid_count');
    return result;
  }

  async function refreshCount() {
    const id = ++version;
    try {
      const count = new URL(QT_API_URL);
      count.searchParams.set('_', String(Date.now()));
      const result = await request(count);
      if (id === version) displayCount(result.count);
    } catch (error) {
      if (id === version) displayCount(null);
    }
  }

  async function complete() {
    if (!name) {
      askName();
      return;
    }
    if (busy) return;
    busy = true;
    ++version;
    panels.forEach(panel => { panel.querySelector('[data-qt-complete]').disabled = true; });
    setStatus('완료를 기록 중입니다.');
    try {
      const result = await request(QT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ name }),
      });
      displayCount(result.count);
      setStatus(result.duplicate ? '오늘은 이미 완료했습니다.' : '오늘 큐티를 완료했습니다.');
    } catch (error) {
      setStatus(error.message === 'invalid_name' ? '이름을 다시 확인해 주세요.' : '완료 기록을 확인하지 못했습니다. 다시 눌러 주세요.');
      refreshCount();
    } finally {
      busy = false;
      panels.forEach(panel => { panel.querySelector('[data-qt-complete]').disabled = false; });
    }
  }

  refreshCount();
  if (!name) askName();
})();
