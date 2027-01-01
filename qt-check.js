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
    const manual=document.createElement('details');
    manual.id='ammi-how';
    manual.className='section card';
    manual.innerHTML=`<style>
    #ammi-how{padding:0;border:1px solid #d6e1ff;border-radius:20px;background:white;overflow:hidden;color:#142b58;margin-bottom:16px}
    #ammi-how summary{display:flex;align-items:center;gap:12px;padding:18px;cursor:pointer;list-style:none;background:#f0f5ff}
    #ammi-how summary::-webkit-details-marker{display:none}
    #ammi-how summary:after{content:'펼치기 ⌄';margin-left:auto;color:#2147c4;font-size:14px;font-weight:700;white-space:nowrap}
    #ammi-how[open] summary:after{content:'접기 ⌃'}
    #ammi-how summary strong{font-size:20px}
    #ammi-how .steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:22px 18px;padding:18px}
    #ammi-how figure{margin:0;min-width:0}
    #ammi-how figcaption{font-size:15px;line-height:1.65;color:#405376;word-break:keep-all}
    #ammi-how figcaption b{display:block;color:#132d60;font-size:17px;margin:10px 0 3px}
    #ammi-how .shot{margin-top:12px;border-radius:14px;border:1px solid #cfdbef;overflow:hidden;box-shadow:0 3px 10px #1a46880d}
    #ammi-how figure{display:flex;flex-direction:column}
    #ammi-how figcaption{flex:1}
    #ammi-safari{padding:16px;background:#eef5ff;border-radius:16px}
    #ammi-safari small{color:#324a73}
        #ammi-how .close-how{display:block;margin:0 auto 18px;border:0;border-radius:12px;padding:12px 24px;color:#2147c4;background:#edf2ff;font-weight:bold;cursor:pointer}
    #ammi-safari{display:flex;align-items:center;gap:9px;margin:0 0 16px;flex-wrap:wrap}
    #ammi-safari a,#ammi-safari button{font:700 15px/1.5 system-ui;border-radius:12px;padding:12px 15px;text-decoration:none;border:0;background:#e8efff;color:#193988}
    #ammi-safari a{background:#2147c4;color:white}
    #ammi-safari small{width:100%;font-size:14px}
    </style>
    <summary><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="11" fill="#2147c4"/><path d="M6 10q6-2 12 2 6-4 12-2v16q-6-2-12 1-6-3-12-1Z" fill="white"/><path d="M18 12v15" stroke="#2147c4"/></svg><strong>큐티 사용법</strong></summary>
    <p style="margin:16px 18px 0;color:#405376;font-size:15px">아래는 화면 예시입니다. 실제 화면에서 빨간 테두리로 표시한 곳을 눌러 보세요.</p><div class="steps"></div><button type="button" class="close-how">사용법 접기 ↑</button>`;
    const steps=[
      ['이름 저장하기','처음 열면 본인 이름을 입력하고 ‘이름 저장’을 누르세요. 같은 브라우저에서는 다음부터 바로 시작해요.'],
      ['오늘의 말씀 읽기','홈에서 ‘오늘의 큐티 읽기’를 누르세요. 다른 날의 말씀은 ‘날짜별 큐티’에서 찾을 수 있어요.'],
      ['본문과 해설 오가기','본문 소제목을 누르면 해당 해설로 이동해요. 해설 소제목을 누르면 본문으로 돌아와요.'],
      ['글자 크기와 밑줄 긋기','오른쪽 위 − 또는 ＋로 글자 크기를 조절하세요. 원하는 글을 드래그하거나 길게 선택한 뒤 바로 아래에서 ‘밑줄 긋기’ 또는 ‘복사’를 누르세요. 밑줄 친 글을 선택하면 ‘밑줄 지우기’가 나와요.'],
      ['읽다가 메모하기','왼쪽 아래 ‘메모’를 눌러 생각을 적으세요. ‘접기’를 누른 뒤 ‘내 메모’를 열면 이어 쓸 수 있어요.'],
      ['묵상 질문에 답하기','질문 아래 빈칸에 답을 적어 보세요. 답변과 메모는 이 브라우저에만 저장되고 관리자에게 전송되지 않아요.'],
      ['큐티 완료하기','다 읽었다면 맨 아래에서 ‘큐티 완료’를 누르세요. 이름과 완료 시각은 비공개로 기록되고 화면에는 인원만 보여요.'],
      ['큐티 카드 저장하기','‘이 말씀으로 카드 만들기’를 누르고 다운로드하세요. 아이폰 공유 창에서는 ‘이미지 저장’을 선택하세요.'],
      ['홈 화면에 추가하기','아이폰은 Safari에서 공유 → 홈 화면에 추가 → 추가를 누르세요. 안드로이드는 Chrome 메뉴에서 앱 설치 또는 홈 화면에 추가를 선택하세요.'],
    ];
    manual.querySelector('.steps').innerHTML=steps.map(([title,body],i)=>
      '<figure><figcaption><b>'+(i+1)+'. '+title+'</b>'+body+'</figcaption><div class="shot" inert aria-hidden="true"></div></figure>').join('');
    manual.addEventListener('toggle',()=>{
      if(!manual.open)return;
      const today=document.getElementById('today');
      const days=JSON.parse(document.getElementById('site-data').textContent);
      const day=days.find(d=>d.key===today?.hash.split('/').pop())||days[0];
      const raw=document.createElement('template');
      raw.innerHTML=day?.html||'';
      const lines=Array.from(raw.content.querySelectorAll('p,h3,h4,li'),n=>n.textContent.trim());
      const heading=lines.find(t=>/^1[.)]/.test(t)&&t.length<65)||'1) 말씀을 읽어 보세요';
      const verse=lines.find(t=>/^1\s/.test(t))?.slice(0,50)||day.passage;
      const question=lines.find(t=>t.endsWith('?')&&t.length<100)||'오늘 말씀에서 마음에 남은 구절은 무엇인가요?';
      const styles=Array.from(document.querySelectorAll('head style'),el=>el.textContent).join('\n');
      const copy=selector=>{
        const node=document.querySelector(selector)?.cloneNode(true);
        if(!node)return document.createElement('div');
        node.removeAttribute('hidden');
        for(const el of node.querySelectorAll('input,textarea')){el.value='';el.removeAttribute('value');el.textContent=''}
        for(const el of [node,...node.querySelectorAll('[href]')])el.removeAttribute('href');
        return node;
      };
      manual.querySelectorAll('.shot').forEach((host,i)=>{
        const root=host.shadowRoot||host.attachShadow({mode:'open'});
        const css=document.createElement('style');
        css.textContent=styles+`
        :host{display:block;pointer-events:none;font:15px/1.6 system-ui;color:#132656}
        .view{padding:16px;background:white;overflow:hidden;overflow-wrap:anywhere}
        .view *{max-width:100%;box-sizing:border-box}
        .view :is(h2,h3,p){margin:4px 0 10px;line-height:1.55}
        .view h2,.view h3{font-size:18px}
        .view button,.view a{white-space:normal}
        .view .qt-online-dialog,.view #ammi-memo,.view #ammi-install,.view .qt-online-panel{display:block!important;position:static!important;inset:auto!important;margin:0!important;padding:12px!important;width:100%!important;max-width:none!important;box-shadow:none!important;transform:none!important}
        .view textarea{width:100%;min-height:64px!important;height:76px!important;padding:10px;font:15px system-ui;border-radius:10px;border:1px solid #bdc9dd}
        .view .target{outline:3px solid #f24d35!important;outline-offset:3px!important}
        .view .ammi-size{margin-bottom:16px}
        .view .tag{font-weight:bold;color:#50638a;font-size:13px;margin-bottom:8px}
        .view .qt-online-dialog p{font-size:13px}
        .view #reading-body{display:block!important}
        `;
        const view=document.createElement('div');view.className='view';
        root.replaceChildren(css,view);
        const add=(tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;view.append(n);return n};
        const focus=el=>el?.classList.add('target');
        if(i===0){
          const d=copy('.qt-online-dialog');d.setAttribute('open','');
          d.querySelector('input').placeholder='본인 이름';
          d.querySelector('[type=button]').remove();
          view.append(d);focus(d.querySelector('[type=submit]'));
        }else if(i===1){
          add('div',day.label,'tag');add('h2',day.passage);
          const btn=copy('#today');view.append(btn);focus(btn);
          view.append(copy('#home .ammi-make'));
        }else if(i===2||i===3){
          add('div',day.passage,'tag');
          const body=document.createElement('div');body.id='reading-body';
          if(i===2){
            for(const back of [false,true]){
              const h=document.createElement('b');h.textContent=back?'해설':'본문';
              const btn=document.createElement('button');btn.className='qt-jump';btn.textContent=heading;
              if(back)btn.dataset.back='';
              const small=document.createElement('small');small.textContent=back?'본문 ↑':'해설 ↓';
              btn.append(small);body.append(h,btn);focus(small);
            }
          }else{
            const bar=copy('.ammi-size');bar.style.position='static';view.append(bar);bar.querySelectorAll('button').forEach(focus);
            const line=document.createElement('span');line.className='ammi-line';line.textContent=verse+'…';body.append(line);
          }
          view.append(body);
          if(i===3){
            const tools=copy('.ammi-selection');
            tools.style.cssText='position:static;transform:none;white-space:normal;margin:14px auto 0';
            tools.querySelectorAll('button').forEach((button,j)=>button.hidden=j>1);
            focus(tools.querySelector('button'));
            view.append(tools);
          }
        }else if(i===4){
          const closed=copy('#ammi-memo button');closed.textContent='✎ 메모';
          const dock=add('div','');dock.id='ammi-memo';dock.append(closed);focus(closed);
          const m=copy('#ammi-memo');m.classList.add('open');m.querySelector('button').textContent='접기 ⌄';
          m.querySelector('#ammi-note').hidden=false;m.querySelector('strong').textContent=day.passage;
          m.querySelector('small').textContent='이 브라우저에만 자동 저장됩니다.';dock.removeAttribute('id');
          dock.style.cssText='margin:0 0 14px;padding:12px;background:#f6f8fe';closed.style.cssText='background:#163b96;color:white;border-radius:25px;padding:10px 16px;border:0';
          view.append(m);focus(m.querySelector('button'));
        }else if(i===5){
          add('div','질문 1','tag');add('p',question);
          const box=add('textarea','');box.placeholder='나의 답변';focus(box);
        }else if(i===6){
          const panel=copy('#reader .qt-online-panel');panel.querySelector('[role=status]')?.remove();
          view.append(panel);focus(panel.querySelector('[data-qt-complete]'));
        }else if(i===7){
          add('div',day.label,'tag');add('h2',day.passage);
          const btn=copy('#reader .ammi-make');btn.style.display='inline-block';view.append(btn);focus(btn);
          add('p','다운로드하시겠습니까?');focus(add('button','다운로드','button'));
        }else{
          const install=copy('#ammi-install');
          install.querySelectorAll('style,details,input,[role=status],.intro').forEach(n=>n.remove());
          view.append(install);focus(install.querySelector('.start'));
        }
      });
    });
    manual.querySelector('.close-how').onclick=()=>{manual.open=false;manual.querySelector('summary').focus();manual.scrollIntoView({block:'center'})};
    guide.before(manual);
    {
      const quick=document.createElement('div');
      quick.id='ammi-safari';
      quick.innerHTML='<a>Safari로 바로 열기 ↗</a><button type="button">주소 복사</button><small role="status"></small>';
      const launch=quick.querySelector('a'),message=quick.querySelector('small');
      launch.href=ios&&!safari?link.replace(/^https:/,'x-safari-https:'):link;
      message.textContent=safari?'현재 Safari에서 보고 있어요. 공유 → 홈 화면에 추가를 누르세요.':ios?'이동이 안 되면 주소를 복사해 Safari 주소창에 붙여 넣으세요.':'아이폰용 기능입니다. 아이폰에서 이 페이지를 열어 주세요.';
      launch.onclick=e=>{
        if(ios&&!safari)return;
        e.preventDefault();
        if(safari&&!guide.hidden){
          get('.apple').open=true;
          get('.apple').scrollIntoView({block:'center'});
        }else message.textContent=ios?'이미 홈 화면 앱으로 열려 있습니다.':'아이폰에서 이 링크를 열고 ‘Safari로 바로 열기’를 눌러 주세요. 아래 주소를 복사해 아이폰으로 보내셔도 됩니다.';
      };
      quick.querySelector('button').onclick=async()=>{
        await get('.copy').onclick();
        message.textContent=status.textContent;
        if(!get('input').hidden){const field=get('input').cloneNode();field.value=link;quick.querySelector('input')?.remove();quick.append(field);field.select()}
      };
      manual.before(quick);
    }
    guide.after(makeReflectionNote());
  }

  const readingBody = document.getElementById('reading-body');
  const readingTitle = document.getElementById('reading-title');

  async function saveReadingCards(key) {
      let data;
      const settings={ratio:1350,scale:100,brand:'상암교회 고등부',url:new URL('./q/',location.href).href};
      const $=id=>({value:settings[id],selectedIndex:0});
    const colors=[['#2147c4','#bad7ff','#ffdd69','#f6f8ff'],['#12473e','#bde8d4','#f8da86','#f4faf3'],['#752d3f','#ffd3b5','#ffd578','#fff6ed']];
    const panel = document.createElement('dialog');
    panel.style.cssText='width:min(370px,92vw);padding:24px;border:0;border-radius:22px;color:#142651;text-align:center;box-shadow:0 16px 60px #0f204c35';
    panel.setAttribute('aria-label','다운로드하시겠습니까?');
    panel.innerHTML=`<strong style="font-size:20px">다운로드하시겠습니까?</strong>
      <p role="status" style="font-size:15px;margin:12px 0 20px">이미지를 준비하고 있습니다.</p>
      <div style="display:flex;gap:10px">
      <button type="button" style="flex:1;border:0;border-radius:12px;background:#eef2fa;color:#22375d;padding:12px;cursor:pointer">취소</button>
      <button type="button" disabled style="border:0;font:inherit;cursor:pointer;flex:1;border-radius:12px;background:#2147c4;color:white;padding:12px;font-weight:700;text-decoration:none;opacity:.5">다운로드</button></div>`;
    const status=panel.querySelector('p'),ok=panel.querySelector('button:last-child');
    const urls=[];
    panel.querySelector('button').onclick=()=>panel.close();
    panel.onclose=()=>{panel.remove();setTimeout(()=>urls.forEach(u=>URL.revokeObjectURL(u)),60000)};
    document.body.append(panel);panel.showModal();
    try {
      const d=JSON.parse(document.getElementById('site-data').textContent).find(x=>x.key===key);
      if(!d)throw Error('날짜별 큐티에서 말씀을 선택해 주세요.');
      data=parse(d);

      const pictures=await Promise.all(['표지','말씀','묵상','질문'].map((label,i)=>{
        const canvas=document.createElement('canvas');canvas.width=1080;
        const issue=render(i,canvas);
        if(issue)return null;
        return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?
          resolve(new File([blob],'AMMI-'+key+'-0'+(i+1)+'-'+label+'.png',{type:'image/png'})):
          reject(Error('이미지를 다시 만들어 주세요.')),'image/png'));
      })).then(list=>list.filter(Boolean));
      if(!panel.open)return;
      const count=pictures.length;
      if(!count)throw Error('이 날짜에는 저장할 카드 원고가 없습니다.');
      const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
      const share=ios&&navigator.share&&navigator.canShare?.({files:pictures});
      const info=d.label+' · 개별 PNG '+count+'장'+(count<4?' (원고가 있는 카드만)':'');
      status.textContent=info+(share?' · 다음 화면에서 이미지 저장을 누르세요.':'');
      function link(blob,name){
        const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);urls.push(a.href);return a;
      }
      const links=pictures.map(file=>link(file,file.name));
      function direct(){
        ok.disabled=true;
        status.textContent='이미지 '+count+'장 다운로드를 요청했습니다. 여러 파일 다운로드를 묻는 창이 뜨면 허용해 주세요.';
        panel.querySelector('button').textContent='닫기';
        links.forEach((a,i)=>setTimeout(()=>{document.body.append(a);a.click();a.remove()},i*280));
        const backup=document.createElement('p');
        backup.textContent='일부만 저장됐다면 ';
        panel.append(backup);
        zip(pictures).then(blob=>{
          if(!panel.open)return;
          const a=link(blob,'AMMI-'+key+'.zip');a.textContent=count+'장 ZIP 받기';backup.append(a);
        });
      }
      ok.style.opacity='1';ok.disabled=false;
      ok.onclick=async()=>{
        if(!share){direct();return}
        try{await navigator.share({files:pictures});panel.close()}
        catch(err){if(err.name==='AbortError'){panel.close();return}status.textContent='사진 공유가 제한되어 있습니다. 다운로드를 누르면 개별 PNG로 저장합니다.';ok.onclick=direct}
      };
    }catch(e){status.textContent=e.message;ok.hidden=true}
async function zip(files){
 const chunks=[],dir=[],u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
 let offset=0,size=0;
 for(const file of files){
 let bytes=new Uint8Array(await file.arrayBuffer()),name=new TextEncoder().encode(file.name),crc=-1;
 for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 let core=[20,0,0,8,0,0,0,0,33,0,...u32(~crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),0,0];
 let local=new Uint8Array([80,75,3,4,...core,...name]),entry=new Uint8Array([80,75,1,2,20,0,...core,...Array(10).fill(0),...u32(offset),...name]);
 chunks.push(local,bytes);dir.push(entry);offset+=local.length+bytes.length;size+=entry.length
 }
 return new Blob([...chunks,...dir,new Uint8Array([80,75,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(size),...u32(offset),0,0])],{type:'application/zip'})
}

function parse(d){
 const t=document.createElement('template');t.innerHTML=d.html;
 const nodes=[...t.content.children],lines=n=>n.innerHTML.split(/<br\s*\/?>/i).map(x=>{let z=document.createElement('template');z.innerHTML=x;return z.content.textContent.trim()});
 let section='',verses=[],flow=[],qs=[],prayer='',chapter=d.passage.match(/\d+(?=장|편)/)?.[0],book=d.passage.split(/\s*\d+[장편]/)[0],prev=0;
 for(const n of nodes){
 const s=n.textContent.trim().replace(/^[📖💡]\s*/u,'');
 if(/^H/.test(n.tagName)&&['본문','해설','질문','마무리 기도','기도'].includes(s)){section=s;continue}
 if(!section&&n.tagName==='UL')flow.push(...[...n.children].map(x=>x.textContent.trim()));
 if(section==='질문'&&/^[OU]L$/.test(n.tagName))qs.push(...[...n.children].map(x=>x.textContent.trim()));
 if(section.includes('기도')&&!prayer&&n.tagName==='P')prayer=s.split(/(?<=[.!?])\s/)[0];
 if(section==='본문'&&n.tagName==='P')for(const l of lines(n)){
 const m=l.match(/^(\d+)\s+(.+)/);if(!m)continue;
 const num=+m[1];if(num===1&&prev>=1)chapter=+chapter+1;prev=num;
 verses.push({text:m[2],ref:chapter?book+' '+chapter+':'+num:d.passage});
 }}
 const card=d.reflectionCard;
 const selected=verses.find(v=>v.ref===card?.ref) || verses[0];
 return {date:d.label.replace(/\s*큐티$/,''),range:d.passage,cover:d.theme||d.passage,verse:selected?.text||'',ref:selected?.ref||d.passage,topic:'말씀 앞에 잠시 머물며',thought:card?.thought||flow[0]||'',question:card?.question||qs[0]||'',prayer:card?.prayer||prayer,verses,flow,qs,photos:[],edited:false}
}


function render(i,c){
 let g=c.getContext('2d'),h=c.height=+$('ratio').value,[ink,soft,sun,paper]=colors[$('tone').selectedIndex],photo=data.photos[i],dark=!!photo||i===0||i===3,fg=dark?paper:ink,accent=dark?sun:ink;
 let font=$('face').selectedIndex?'"AppleMyungjo","Batang",serif':'"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
 function type(sz,w=700,f=font){g.font=w+' '+sz+'px '+f}
 function label(s,x,y,size,col=fg,align='left',max=885){type(size,700,'system-ui,sans-serif');g.textAlign=align;g.fillStyle=col;g.fillText(s,x,y,max)}
 function dot(x,y,r,col){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()}
 g.fillStyle=dark?ink:paper;g.fillRect(0,0,1080,h);
 if(photo){let k=Math.max(1080/photo.width,h/photo.height);g.drawImage(photo,(1080-photo.width*k)/2,(h-photo.height*k)/2,photo.width*k,photo.height*k);g.fillStyle='rgba(6,18,43,.68)';g.fillRect(0,0,1080,h)}
 else{
 dot(950,h-186,124,dark?soft:sun);dot(850,h-152,72,dark?sun:soft);
 for(let k=0;k<3;k++){g.beginPath();g.moveTo(0,h-155+k*30);g.bezierCurveTo(360,h-340+k*85,620,h+50-k*80,1080,h-235+k*44);g.lineTo(1080,h);g.lineTo(0,h);g.closePath();g.fillStyle=[soft,dark?paper:ink,dark?ink:paper][k];g.fill()}
 }
 label('청소년 암미큐티',82,104,36);label('0'+(i+1)+'   /   04',995,104,30,fg,'right');
 g.fillStyle=fg;g.fillRect(84,142,912,2);
 const section=[data.date+'   ·   오늘의 말씀',data.verse?'오늘의 한 절':'말씀의 흐름',data.topic,data.prayer?'내 마음을 돌아보며':'오늘의 질문'][i];
 label(section,85,232,39,accent);
 let invalid='';
 function block(s,top,bottom,start,weight){
 let sz=Math.round(start*+$('scale').value/100),out,lh;
 s=s.trim();if(!s){invalid='빈 문구를 입력해 주세요.';return}
 for(;sz>=31;sz--){type(sz,weight);lh=sz*1.44;out=[];
 for(let p of s.split('\n')){let line='';for(let word of p.split(/\s+/)){
 let next=line?line+' '+word:word;
 if(g.measureText(next).width>900){if(line)out.push(line);line='';for(let ch of word){if(g.measureText(line+ch).width>900){out.push(line);line=''}line+=ch}}else line=next
 }out.push(line)}
 if(lh*out.length<=bottom-top)break}
 if(sz<31){invalid='문구가 깁니다. 줄이거나 세로형으로 바꿔 주세요.';return}
 g.fillStyle=fg;g.textAlign='left';let y=(top+bottom-lh*out.length)/2+sz;
 out.forEach((l,j)=>g.fillText(l,84,y+j*lh))
 }
 if(i===3&&!data.prayer){block(data.qs.map((q,j)=>(j+1)+'. '+q).join('\n\n'),245,h-165,57,700)}
 else if(i===3){block(data.question,265,h*.51,66,800);label('오늘의 기도',85,h*.51+50,34,accent);block(data.prayer,h*.51+65,h-310,49,600)}
 else {block([data.cover,data.verse||data.flow[1]||'',data.thought][i],265,h-370,[105,70,58][i],i===0?850:650);label(i===1?data.ref:data.range,85,h-310,38,accent)}
 if(!photo){g.fillStyle=dark?ink:paper;g.fillRect(0,h-90,1080,90)}
 label($('brand').value,82,h-44,30,fg,'left',380);label($('url').value.replace(/^https?:\/\//,''),997,h-44,24,fg,'right',505);
 return invalid
}

  }
  function cardLink(inReader) {
    const a = document.createElement('button');
    a.type='button';
    a.className = 'button ammi-make';
    a.style.cssText = 'display:inline-block;margin:12px 0;padding:10px 18px;background:#2147c4;color:white;border-radius:12px;text-decoration:none;font:700 16px/1.6 system-ui';
    a.textContent = inReader ? '이 말씀으로 카드 만들기' : '큐티 카드 만들기';
    a.style.border='1px solid #7798ff';a.style.cursor='pointer';
    a.addEventListener('click', event => {

      event.preventDefault();
      const key=(inReader?location.hash:document.getElementById('today').hash).split('/').pop();
      saveReadingCards(key);
    });
    if (inReader) {
      function updateCardDate() {
        const date = location.hash.split('/').pop();
        a.hidden = !/^\d{2}-\d{2}$/.test(date);
        a.style.display = a.hidden ? 'none' : 'inline-block';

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

    const memo=document.createElement('aside');
    memo.id='ammi-memo';
    memo.setAttribute('aria-label','본문 메모');
    memo.innerHTML=`<button type="button" aria-expanded="false" aria-controls="ammi-note">✎ 메모</button>
      <div id="ammi-note" hidden>
        <strong></strong>
        <textarea rows="4" aria-label="본문 메모 내용" placeholder="마음에 남은 말씀이나 질문을 적어 보세요."></textarea>
        <small role="status"></small>
      </div>`;
    readingBody.before(memo);
    const toggle=memo.querySelector('button'),note=memo.querySelector('textarea'),box=note.parentElement;
    const hint=memo.querySelector('small');
    readerStyle.textContent+=`
      #ammi-memo {position:fixed;z-index:9980;left:16px;bottom:calc(16px + env(safe-area-inset-bottom));max-width:calc(100vw - 32px);text-align:left;color:#152f60}
      #ammi-memo button {background:#163b96;color:white;border:0;border-radius:25px;padding:11px 17px;font:700 15px/1.5 system-ui;box-shadow:0 3px 15px #10235030;cursor:pointer}
      #ammi-memo.open {width:380px;box-sizing:border-box;padding:12px 16px;border-radius:18px;background:#fffdf6;border:1px solid #e6dcc0;box-shadow:0 6px 32px #11245335;bottom:calc(var(--keyboard,0px) + 10px + env(safe-area-inset-bottom));max-height:var(--available,60vh);overflow:auto}
      #ammi-memo.open button {float:right;background:#f6edda;color:#664512;box-shadow:none;padding:8px 13px}
      #ammi-note strong {display:block;font-size:15px;line-height:38px}
      #ammi-note textarea {display:block;box-sizing:border-box;width:100%;clear:both;margin:8px 0;padding:10px 12px;min-height:64px;height:clamp(74px,18vh,180px);background:white;color:#15254b;border:1px solid #ded5c2;border-radius:10px;font:400 16px/1.65 system-ui;resize:vertical}
      #ammi-note small {display:block;color:#645638;font-size:13px;line-height:1.5}
      #reader:has(#ammi-memo.open) {padding-bottom:320px}
      @media print {#ammi-memo{display:none}}
    `;
    let memoKey='';
    const drafts=new Map();
    function positionMemo(){
      const v=window.visualViewport;
      if(!v||box.hidden)return;
      memo.style.setProperty('--keyboard',Math.max(0,innerHeight-v.height-v.offsetTop)+'px');
      memo.style.setProperty('--available',Math.max(100,v.height-36)+'px');
    }
    function showMemo(open){
      box.hidden=!open;
      memo.classList.toggle('open',open);
      toggle.setAttribute('aria-expanded',String(open));
      toggle.textContent=open?'접기 ⌄':(note.value?'✎ 내 메모':'✎ 메모');
      if(open){positionMemo()}
      else note.blur();
    }
    toggle.onclick=()=>showMemo(box.hidden);
    memo.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!e.isComposing){showMemo(false);toggle.focus()}
    });
    window.visualViewport?.addEventListener('resize',positionMemo);
    window.visualViewport?.addEventListener('scroll',positionMemo);
    const privateHint='이 브라우저에만 자동 저장됩니다.';
    const failedHint='저장할 수 없습니다. 창을 닫기 전에 내용을 복사해 주세요.';
    function loadMemo(){
      const date=location.hash.split('/').pop();
      const title=readingTitle.textContent.trim();
      const key='ammi.memo.v1:'+date+':'+title;
      if(memoKey===key)return;
      memoKey=key;
      memo.querySelector('strong').textContent=title||'본문 메모';
      note.value=drafts.get(key)||'';
      try{
        if(!drafts.has(key))note.value=localStorage.getItem(key)||'';
        hint.textContent=drafts.has(key)?failedHint:privateHint;
      }catch{hint.textContent=failedHint}
      showMemo(false);
    }
    note.addEventListener('input',()=>{
      try{
        if(note.value)localStorage.setItem(memoKey,note.value);
        else localStorage.removeItem(memoKey);
        drafts.delete(memoKey);
        hint.textContent='저장됨 · '+privateHint;
      }catch{drafts.set(memoKey,note.value);hint.textContent=failedHint}
    });
    window.addEventListener('hashchange',()=>showMemo(false));
    const sizeBar=document.createElement('div');
    sizeBar.className='ammi-size';
    sizeBar.setAttribute('role','group');
    sizeBar.setAttribute('aria-label','본문 글자 크기');
    sizeBar.innerHTML=`<strong>글자 크기</strong><button type="button" aria-label="글자 작게">−</button><output aria-live="polite"></output><button type="button" aria-label="글자 크게">＋</button>`;
    (readingTitle.closest('article') || readingTitle.parentElement).prepend(sizeBar);
    readerStyle.textContent+=`
      .ammi-size{display:flex;align-items:center;justify-content:flex-end;width:fit-content;max-width:100%;box-sizing:border-box;align-self:flex-end;justify-self:end;gap:6px;background:#eff4ff;color:#183670;border-radius:14px;padding:4px 5px 4px 10px;margin:0 0 8px auto;font:600 15px/1.4 system-ui;position:sticky;top:var(--ammi-top,0px);z-index:8}
      .ammi-size button{cursor:pointer;background:#fff;color:#2147c4;border:1px solid #cfddfa;border-radius:12px;width:44px;height:44px;padding:0;font:700 24px/1 system-ui}
      .ammi-size button:disabled{opacity:.4;cursor:default}
      .ammi-size output{min-width:42px;text-align:center;font-variant-numeric:tabular-nums}
      #reading-body :is(p,li,blockquote,pre,label,textarea,.qt-jump){font-size:var(--ammi-text,18px)!important;line-height:1.8!important;overflow-wrap:anywhere}
      #reading-body [data-pen-block]{user-select:text;-webkit-user-select:text;scroll-margin-top:140px}
      #reading-body button.qt-jump{scroll-margin-top:150px}
      #reading-body .ammi-line{text-decoration:underline 2px #ec8138;text-underline-offset:.22em;cursor:text}
      @media print{.ammi-size{display:none}}
    `;
    const header=document.querySelector('header');
    function alignBar(){
      const h=header&&['fixed','sticky'].includes(getComputedStyle(header).position)?header.offsetHeight:0;
      sizeBar.style.setProperty('--ammi-top',h+'px');
    }
    alignBar();
    window.addEventListener('resize',alignBar);
    const [smaller,larger]=sizeBar.querySelectorAll('button');
    let size=18;
    const sizeKey='ammi.textSize.v1';
    try{size=Number(localStorage.getItem(sizeKey))||18}catch{}
    function resizeText(delta){
      size=Math.max(14,Math.min(36,Math.round(size+delta)));
      readingBody.style.setProperty('--ammi-text',size+'px');
      sizeBar.querySelector('output').textContent=size+'px';
      smaller.disabled=size===14;
      larger.disabled=size===36;
      if(delta)try{localStorage.setItem(sizeKey,String(size))}catch{}
    }
    smaller.onclick=()=>resizeText(-1);
    larger.onclick=()=>resizeText(1);
    resizeText(0);
    const tip=document.createElement('p');
    tip.textContent='글을 길게 누른 채 드래그하면 ‘밑줄 긋기’와 ‘복사’가 나타나요.';
    tip.style.cssText='font-size:14px;color:#465d80;margin:8px 0 16px;line-height:1.6';
    readingBody.before(tip);
    const actions=document.createElement('div');
    actions.className='ammi-selection';
    actions.hidden=true;
    document.body.append(actions);
    readerStyle.textContent+=`
      .ammi-selection button {border:0;border-radius:12px;background:#e7eeff;color:#16377d;padding:11px 15px;white-space:nowrap;font-size:15px;font-weight:600;cursor:pointer}
      .ammi-selection button {color:white;background:#2047ac}
      .ammi-selection {position:fixed;width:max-content;box-sizing:border-box;z-index:10001;user-select:none;-webkit-user-select:none;background:white;padding:6px;border-radius:16px;box-shadow:0 3px 22px #14265140}
      .ammi-selection:not([hidden]){display:flex;align-items:center;flex-wrap:wrap;gap:4px}
      .ammi-selection button{padding:10px;font-size:14px;min-height:42px}
      .ammi-selection button+button {background:#eef2fa;color:#213963}
      #reading-body .ammi-line {text-decoration:underline 2px #ec8138;text-underline-offset:.22em}
      #reading-body [data-pen-block] {user-select:text;-webkit-user-select:text}
    `;
    let blocks=[],marks=[],storageKey='',chosen=[];
    function paint(i){
      const el=blocks[i];
      for(const span of el.querySelectorAll('.ammi-line')) span.replaceWith(...span.childNodes);
      el.normalize();
      const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      let pos=0;
      const nodes=[];
      while(walker.nextNode()){
        const node=walker.currentNode;
        nodes.push([node,pos]);
        pos+=node.length;
      }
      for(const [node,start] of nodes){
        for(const [,a,b] of marks.filter(m=>m[0]===i).sort((x,y)=>y[1]-x[1])){
          const left=Math.max(0,a-start),right=Math.min(node.length,b-start);
          if(left>=right)continue;
          const range=document.createRange();
          range.setStart(node,left);range.setEnd(node,right);
          const span=document.createElement('span');
          span.className='ammi-line';
          range.surroundContents(span);
        }
      }
    }
    function initPen(){
      resetTouch(); chosen=[]; 
      storageKey='ammi.lines.v1:'+location.hash.split('/').pop()+':'+readingTitle.textContent.trim();
      blocks=Array.from(readingBody.querySelectorAll('p,li,blockquote,pre')).filter(el=>
        !el.closest('aside,form,button,[hidden]')&&!el.querySelector('button,input,textarea,p,li,blockquote,pre')&&el.textContent.trim());
      blocks.forEach(el=>el.dataset.penBlock='');
      marks=[];
      try{
        const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');
        for(const [i,a,b,t] of saved){
          if([i,a,b].every(Number.isInteger)&&a>=0&&a<b&&blocks[i]&&b<=blocks[i].textContent.length&&blocks[i].textContent.slice(a,b)===t)marks.push([i,a,b]);
        }
      }catch{}
      blocks.forEach((el,i)=>{if(el.querySelector('.ammi-line')||marks.some(m=>m[0]===i))paint(i)});
    }
    function changeLines(parts,erase){
      resetTouch();
      window.getSelection()?.removeAllRanges();
      for(const [i,a,b] of parts){
        const next=[];
        let lo=a,hi=b;
        for(const [j,x,y] of marks){
          if(i!==j||x>b||y<a)next.push([j,x,y]);
          else if(erase){
            if(x<a)next.push([j,x,a]);
            if(y>b)next.push([j,b,y]);
          }else{lo=Math.min(lo,x);hi=Math.max(hi,y)}
        }
        if(!erase)next.push([i,lo,hi]);
        marks=next;
        paint(i);
      }
      try{
        if(!marks.length)localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey,JSON.stringify(marks.map(([i,a,b])=>[i,a,b,blocks[i].textContent.slice(a,b)])));
      }catch{tip.textContent='이 브라우저에서 밑줄을 저장할 수 없습니다.';alert(tip.textContent)}
    }
    // Keep iOS text selection out of the system edit menu in reading paragraphs only.
    let touchRange=null,hold=0,anchor=null;
    const shade=document.createElement('div');
    shade.setAttribute('aria-hidden','true');
    shade.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden';
    function resetTouch(){
      clearTimeout(hold);anchor=null;touchRange=null;
      shade.replaceChildren();actions.hidden=true;
    }
    function selectionText(){
      if(!touchRange)return window.getSelection()?.toString();
      const fragment=touchRange.cloneContents();
      fragment.querySelectorAll('br').forEach(el=>el.replaceWith('\n'));
      fragment.querySelectorAll('p,li,blockquote,pre,h2,h3,h4,h5').forEach(el=>el.after('\n'));
      return fragment.textContent.replace(/\n+$/,'');
    }
    function drawTouch(){
      if(!touchRange)return;
      const fragment=document.createDocumentFragment();
      for(const r of touchRange.getClientRects()){
        if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)continue;
        const mark=document.createElement('div');
        mark.style.cssText='position:absolute;background:#468aff38;border-radius:3px;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px';
        fragment.append(mark);
      }
      shade.replaceChildren(fragment);
    }
    const appleTouch=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(appleTouch){
      document.body.append(shade);
      readerStyle.textContent+=`
        #reading-body [data-pen-block],#reading-body [data-pen-block] *{-webkit-touch-callout:none!important;-webkit-user-select:none!important;user-select:none!important}
        .ammi-selection{-webkit-touch-callout:none;-webkit-user-select:none}
      `;
      function point(x,y){
        const block=document.elementFromPoint(x,y)?.closest('[data-pen-block]');
        if(!block||!readingBody.contains(block))return null;
        const r=document.caretRangeFromPoint?.(x,y);
        if(r&&r.startContainer.nodeType===3&&block.contains(r.startContainer)&&r.startContainer.length)return r;
        const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
        const probe=document.createRange();
        let best=null,distance=Infinity;
        while(walker.nextNode()){
          const n=walker.currentNode;
          probe.selectNodeContents(n);
          const box=probe.getBoundingClientRect();
          if(y<box.top-12||y>box.bottom+12)continue;
          for(let j=0;j<n.length;j++){
            probe.setStart(n,j);probe.setEnd(n,j+1);
            const b=probe.getBoundingClientRect();
            const d=Math.abs(y-(b.top+b.bottom)/2)*3+Math.abs(x-(b.left+b.right)/2);
            if(d<distance){distance=d;best=probe.cloneRange();best.collapse(x<(b.left+b.right)/2)}
          }
        }
        return best;
      }
      function begin(x,y){
        const r=point(x,y);
        if(!r)return;
        const n=r.startContainer,t=n.data;
        let a=Math.min(r.startOffset,t.length-1);
        if(a>0&&/\s/.test(t[a]))a--;
        anchor=r.cloneRange();
        let b=a+1;
        while(a>0&&!/\s/.test(t[a-1]))a--;
        while(b<t.length&&!/\s/.test(t[b]))b++;
        r.setStart(n,a);r.setEnd(n,b);
        touchRange=r;drawTouch();
      }
      document.addEventListener('touchstart',e=>{
        if(actions.contains(e.target))return;
        if(touchRange||hold)resetTouch();
        if(e.touches.length!==1||!readingBody.contains(e.target)||!e.target.closest('[data-pen-block]')||e.target.closest('a,button,textarea,input'))return;
        const {clientX:x,clientY:y}=e.touches[0];
        startX=x;startY=y;
        hold=setTimeout(()=>{hold=0;begin(x,y)},320);
      },{passive:true});
      let startX=0,startY=0;
      readingBody.addEventListener('touchmove',e=>{
        if(e.touches.length!==1){resetTouch();return}
        const {clientX:x,clientY:y}=e.touches[0];
        if(!anchor){
          if(Math.hypot(x-startX,y-startY)>9){clearTimeout(hold);hold=0}
          return;
        }
        if(e.cancelable)e.preventDefault();
        const end=point(x,y);
        if(!end)return;
        const order=anchor.compareBoundaryPoints(Range.START_TO_START,end);
        if(!order)return;
        const [a,b]=order<0?[anchor,end]:[end,anchor];
        const r=a.cloneRange();r.setEnd(b.startContainer,b.startOffset);
        touchRange=r;drawTouch();
      },{passive:false});
      readingBody.addEventListener('touchend',e=>{
        clearTimeout(hold);hold=0;
        if(!anchor)return;
        if(e.cancelable)e.preventDefault();
        anchor=null;showRange(touchRange);
        if(actions.hidden)resetTouch();
      },{passive:false});
      readingBody.addEventListener('touchcancel',resetTouch);
      readingBody.addEventListener('contextmenu',e=>{
        if(e.target.closest('[data-pen-block]')&&!e.target.closest('a,input,textarea,button'))e.preventDefault();
      });
    }
    actions.setAttribute('role','group');
    actions.setAttribute('aria-label','선택한 글');
    function makeAction(label,handler){
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent=label;
      btn.onpointerdown=btn.onmousedown=e=>e.preventDefault();
      btn.onclick=handler;
      actions.append(btn);
      return btn;
    }
    const underline=makeAction('밑줄 긋기',()=>changeLines(chosen,false));
    const copyBtn=makeAction('복사',async()=>{
      const value=selectionText();
      if(!value)return;
      let ok=false;
      try{await navigator.clipboard.writeText(value);ok=true}
      catch{
        if(touchRange&&selectionText()===value){
          const temp=document.createElement('textarea');temp.readOnly=true;temp.value=value;temp.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px';document.body.append(temp);
          try{temp.select();temp.setSelectionRange(0,value.length);ok=document.execCommand('copy')}catch{}finally{temp.remove()}
        }else if(window.getSelection()?.toString()===value){
          try{ok=document.execCommand('copy')}catch{}
        }
      }
      if(actions.hidden||selectionText()!==value)return;
      if(ok)copyBtn.textContent='복사됨';
      else alert('기기의 기본 복사 메뉴 또는 Ctrl/Cmd+C를 사용해 주세요.');
      positionActions();
    });
    const erase=makeAction('밑줄 지우기',()=>changeLines(chosen,true));
    makeAction('×',()=>{resetTouch();window.getSelection()?.removeAllRanges()}).setAttribute('aria-label','닫기');
    function positionActions(){
      if(actions.hidden)return;
      const sel=window.getSelection();
      if(!touchRange&&(!sel?.rangeCount||sel.isCollapsed)){actions.hidden=true;return}
      drawTouch();
      const v=window.visualViewport;
      const x=v?.offsetLeft||0,y=v?.offsetTop||0;
      const w=v?.width||innerWidth,h=v?.height||innerHeight;
      const rects=Array.from((touchRange||sel.getRangeAt(0)).getClientRects()).filter(r=>r.width>0&&r.height>0&&r.bottom>y&&r.top<y+h&&r.right>x&&r.left<x+w);
      actions.style.visibility=rects.length?'visible':'hidden';
      if(!rects.length)return;
      actions.style.maxWidth=Math.max(1,w-16)+'px';
      const width=actions.offsetWidth,height=actions.offsetHeight;
      const first=rects[0],last=rects[rects.length-1];
      const gap=matchMedia('(pointer:coarse)').matches?22:9;
      const below=last.bottom+gap;
      const above=first.top-height-gap;
      const flip=below+height>y+h-8&&above>=y+8;
      const anchor=flip?first:last;
      const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
      actions.style.left=clamp((anchor.left+anchor.right-width)/2,x+8,x+w-width-8)+'px';
      actions.style.top=clamp(flip?above:below,y+8,y+h-height-8)+'px';
    }
    let frame=0;
    function followSelection(){
      if(!actions.hidden&&!frame)frame=requestAnimationFrame(()=>{frame=0;positionActions()});
    }
    document.addEventListener('scroll',followSelection,{capture:true,passive:true});
    window.addEventListener('resize',followSelection);
    window.visualViewport?.addEventListener('resize',followSelection);
    window.visualViewport?.addEventListener('scroll',followSelection);
    document.addEventListener('selectionchange',()=>{
      if(touchRange)return;
      const sel=window.getSelection();
      actions.hidden=true;
      if(!sel?.rangeCount||sel.isCollapsed||!readingBody.contains(sel.anchorNode)||!readingBody.contains(sel.focusNode))return;
      showRange(sel.getRangeAt(0));
    });
    function showRange(r){
      chosen=[];
      blocks.forEach((el,i)=>{
        if(!r.intersectsNode(el))return;
        function offset(node,n,fallback){
          if(!el.contains(node))return fallback;
          const prefix=document.createRange();
          prefix.selectNodeContents(el);prefix.setEnd(node,n);
          return prefix.toString().length;
        }
        const a=offset(r.startContainer,r.startOffset,0),b=offset(r.endContainer,r.endOffset,el.textContent.length);
        if(el.textContent.slice(a,b).trim())chosen.push([i,a,b]);
      });
      if(!chosen.length)return;
      copyBtn.textContent='복사';
      erase.hidden=!chosen.some(([i,a,b])=>marks.some(([j,x,y])=>i===j&&x<b&&y>a));
      underline.hidden=chosen.every(([i,a,b])=>marks.some(([j,x,y])=>i===j&&x<=a&&y>=b));
      actions.hidden=false;
      positionActions();
    }
    window.addEventListener('hashchange',()=>{resetTouch();chosen=[]});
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
      initPen();
      loadMemo();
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
    lastCheck = count === null ? 0 : Date.now();
    const message = count === null ? '오늘 완료 인원을 불러오지 못했습니다.' : '오늘 ' + count + '명 큐티 완료';
    panels.forEach(panel => { panel.querySelector('[data-qt-count]').textContent = message; });
  }

  async function request(url, options) {
    const response = await fetch(url, {
      credentials: 'omit',
      redirect: 'follow',
      ...(typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? {signal: AbortSignal.timeout(20000)} : {}),
      ...options,
    });
    if (!response.ok) throw new Error('request_failed');
    const result = await response.json();
    if (!result.ok) throw new Error(result.error || 'request_failed');
    if (!Number.isSafeInteger(result.count) || result.count < 0) throw new Error('invalid_count');
    return result;
  }

  let checking = false;
  let lastCheck = 0;
  async function refreshCount() {
    if (checking || busy) return;
    checking = true;
    const id = ++version;
    try {
      if (!lastCheck) panels.forEach(panel => {
        panel.querySelector('[data-qt-count]').textContent = '오늘 완료 인원을 확인 중입니다.';
      });
      for (let attempt=0; attempt<2; attempt++) {
        if (id !== version) return;
        try {
          const count = new URL(QT_API_URL);
          count.searchParams.set('_', String(Date.now()));
          const result = await request(count);
          if (id === version) displayCount(result.count);
          return;
        } catch {
          if (id !== version) return;
          if (!attempt && navigator.onLine !== false) {
            await new Promise(resolve => setTimeout(resolve, 1500));
            continue;
          }
          displayCount(null);
          panels.forEach(panel => {
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.textContent = '다시 불러오기';
            retry.onclick = refreshCount;
            panel.querySelector('[data-qt-count]').append(' ', retry);
          });
          return;
        }
      }
    } finally {
      if (id === version) checking = false;
    }
  }
  function resumeCount() {
    if (!document.hidden && Date.now() - lastCheck > 60000) refreshCount();
  }
  window.addEventListener('online', resumeCount);
  document.addEventListener('visibilitychange', resumeCount);
  window.addEventListener('pageshow', event => { if (event.persisted) resumeCount(); });

  async function complete() {
    if (!name) {
      askName();
      return;
    }
    if (busy) return;
    busy = true;
    checking = false;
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
      setTimeout(refreshCount, 0);
    } finally {
      busy = false;
      panels.forEach(panel => { panel.querySelector('[data-qt-complete]').disabled = false; });
    }
  }

  refreshCount();
  if (!name) askName();
})();
