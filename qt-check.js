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
    const guide = document.createElement('section');
    guide.className = 'section card';
    guide.setAttribute('aria-labelledby', 'qt-install-title');
    guide.innerHTML = `
      <h2 id="qt-install-title">홈 화면에 설치 안내</h2>
      <ul>
        <li><strong>안드로이드</strong> 크롬에서 열고 메뉴 → ‘앱 설치’</li>
        <li><strong>아이폰</strong> 사파리에서 열고 공유 버튼 → ‘홈 화면에 추가’</li>
      </ul>
    `;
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
