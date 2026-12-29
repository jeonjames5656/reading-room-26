import { splitSentences, paragraphsFromText, paragraphsFromPdf } from './text.js';
import { localPoints } from './syntax.js';
import { koreanMeaning } from './dict.js';
import { missingParts, needsWork, piecesOk } from './check.js';

const $ = id => document.getElementById(id);
const PREFIX = 'english-reader:';
const WORD = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;
const BATCH = 3;
const SAMPLE = `Never had she seen a library in which so many people were reading in silence. Having closed the door behind her, she walked slowly between the shelves, wondering what secrets the old books might hold.

It was the smallest book that caught her attention. Had she arrived a day later, she would never have found it. The more she read, the more she realized that the story was not about a king, but about her own family.`;
const ERRORS = {
  wrong_password: '접속 비밀번호가 맞지 않습니다. 연결 설정을 확인해 주세요.',
  setup_required: 'Apps Script에서 readerSetup을 먼저 실행해 주세요.',
  not_connected: '연결 설정을 마치면 한국어 번역이 나옵니다.',
};
const NOTICES = {
  no_key: 'AI 키가 없어 구글 번역으로 보여 드립니다. 구문은 자동 추정입니다.',
  quota: 'AI 무료 사용 한도에 걸려 구글 번역으로 보여 드립니다. 1분쯤 뒤에 다시 물어보세요. 계속 이러면 오늘 한도를 다 쓴 것일 수 있습니다.',
  ai_error: 'AI가 바빠서 응답하지 않아 구글 번역으로 보여 드립니다. 구문은 자동 추정입니다.',
};

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};

/* 저장 공간: 책과 분석 결과는 이 브라우저의 IndexedDB에만 둡니다. */
const dbReady = new Promise(resolve => {
  try {
    const open = indexedDB.open('english-reader', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => resolve(null);
  } catch { resolve(null); }
});
async function store(mode, run) {
  const db = await dbReady;
  if (!db) return undefined;
  return new Promise(resolve => {
    try {
      const request = run(db.transaction('kv', mode).objectStore('kv'));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(undefined);
    } catch { resolve(undefined); }
  });
}
const load = key => store('readonly', s => s.get(key));
const keep = (key, value) => store('readwrite', s => s.put(value, key));
const setting = (key, value) => {
  try {
    if (value === undefined) return localStorage.getItem(PREFIX + key) || '';
    localStorage.setItem(PREFIX + key, value);
  } catch { /* 저장이 막혀 있어도 읽기는 됩니다. */ }
  return '';
};

/* API */
const connected = () => Boolean(setting('url') && setting('password'));
const SERVER_VERSION = 5;
async function api(payload, timeout = 60000) {
  if (!connected()) throw new Error('not_connected');
  const response = await fetch(setting('url'), {
    method: 'POST', credentials: 'omit', redirect: 'follow',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ ...payload, password: setting('password') }),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error('request_failed');
  const result = await response.json();
  if (!result.ok) throw new Error(result.error || 'request_failed');
  return result;
}
const messageOf = error => ERRORS[error.message] || '연결하지 못했습니다. 잠시 뒤 다시 눌러 주세요.';

/* 문장 분석: 누른 문장은 혼자 먼저 묻고, 뒤 문장들은 따로 묶어 미리 준비합니다. */
let sentences = [];
let version = 0;
const analyses = new Map();
const pending = new Map();

// AI가 바쁘거나 한도에 걸려 번역기로 대신한 결과는 기억하지 않고, 다음에 다시 묻습니다.
const failed = item => item?.mode !== 'ai' && item?.notice !== 'no_key';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function analyze(index) {
  const text = sentences[index].text;
  if (analyses.has(text)) return analyses.get(text);
  if (pending.has(text)) {
    const ready = await pending.get(text).catch(() => null);
    if (ready && !failed(ready)) return ready;
    if (pending.has(text)) return pending.get(text);
  }
  const job = (async () => {
    const saved = await load(savedKey(text));
    if (saved) { analyses.set(text, saved); return saved; }
    const mine = version;
    const first = await requestAnalysis([index])[0].catch(error => ({ error }));
    // 한도 초과는 바로 다시 물으면 더 막히므로, 잠깐 바쁜 경우만 한 번 더 묻습니다.
    const retry = first.error ? !ERRORS[first.error.message] : failed(first) && first.notice !== 'quota';
    if (retry && mine === version) {
      await wait(2500);
      const second = await requestAnalysis([index])[0].catch(error => ({ error }));
      if (!second.error && (first.error || !failed(second))) return second;
    }
    if (first.error) throw first.error;
    return first;
  })().finally(() => pending.delete(text));
  pending.set(text, job);
  return job;
}

// 새 서버가 분석한 결과는 따로 저장해, 뜻이 빠졌을 수 있는 예전 결과를 다시 쓰지 않습니다.
const savedKey = text => (Number(setting('server')) >= 5 ? 'a3:' : 'a2:') + text;

/* 문장 뼈대 검사: 빠진 말이나 지나치게 짧은 뜻이 있으면 그 칸만 다시 풉니다. */
let quotaUntil = 0; // 한도에 걸리면 1분 동안 미리 준비하기를 쉽니다.
const repairs = new Map();
function repair(text, item) {
  if (item.mode !== 'ai' || item.checked || !Array.isArray(item.chunks) || !connected()) return null;
  if (repairs.has(text)) return repairs.get(text);
  const list = item.chunks.map(chunk => ({ ...chunk, bad: needsWork(chunk) }));
  missingParts(text, item.chunks).reverse().forEach(({ text: part, at }) => {
    list.splice(at, 0, { role: '빠진 부분', group: '', text: part, ko: '', bad: true });
  });
  const bad = list.filter(chunk => chunk.bad).slice(0, 8);
  if (!bad.length) { item.checked = true; return null; }
  // AI가 뼈대를 아예 보내지 않았으면 문장 전체의 뼈대를 다시 요청합니다.
  const empty = !item.chunks.length;
  if (empty) item.making = true; else item.chunks = list;
  const mine = version;
  const job = (async () => {
    const parts = bad.map(chunk => chunk.text);
    const started = Date.now();
    const result = await api({ action: 'chunks', parts, sentence: text }).catch(() => ({ parts: [] }));
    logTime(`뼈대 보충 ${parts.length}칸`, started, result);
    const fixed = new Map();
    bad.forEach((chunk, i) => {
      const pieces = result.parts?.[i]?.chunks;
      if (piecesOk(chunk.text, pieces)) fixed.set(chunk, pieces);
    });
    if (empty && !fixed.size) {
      if (mine === version) analyses.delete(text);
      return { ...item, making: false };
    }
    // AI가 또 빠뜨렸거나 예전 서버이면 그 칸 전체를 구글 번역으로 채웁니다.
    const rest = bad.filter(chunk => !fixed.has(chunk));
    if (rest.length) {
      const { translations } = await api({ action: 'translate', sentences: rest.map(chunk => chunk.text) }, 20000).catch(() => ({ translations: [] }));
      rest.forEach((chunk, i) => {
        const role = chunk.role === '빠진 부분' ? '수식어' : chunk.role;
        fixed.set(chunk, [translations[i] ? { ...chunk, role, bad: false, ko: translations[i], by: 'google' } : { ...chunk, role, bad: false, doubt: true }]);
      });
    }
    const chunks = list.flatMap(chunk => fixed.get(chunk) || [{ ...chunk, bad: false }]);
    const done = { ...item, making: false, chunks, checked: !chunks.some(chunk => chunk.doubt) };
    if (mine === version) analyses.set(text, done);
    if (done.checked) keep(savedKey(text), done);
    return done;
  })().finally(() => repairs.delete(text));
  repairs.set(text, job);
  return job;
}

function requestAnalysis(indexes) {
  const mine = version;
  const texts = indexes.map(i => sentences[i].text);
  const context = sentences.slice(Math.max(0, indexes[0] - 2), indexes[0]).map(s => s.text).join(' ');
  const started = Date.now();
  const request = api({ action: 'analyze', sentences: texts, context }, 45000).then(result => {
    logTime(`분석 ${texts.length}문장`, started, result);
    return result;
  });
  return texts.map((text, i) => request.then(result => {
    const item = { ...result.sentences[i], mode: result.mode, notice: result.notice };
    if (result.mode === 'ai') setting('server', String(result.version || 4));
    if (item.notice === 'quota') quotaUntil = Date.now() + 60000;
    if (mine === version && !failed(item)) analyses.set(text, item);
    if (result.mode === 'ai' && chunksOf(item).length) keep(savedKey(text), item);
    repair(text, item);
    return item;
  }));
}

// 다음 문장이 아직 준비되지 않았으면 뒤 문장 3개를 한 번에 받아 둡니다.
async function prepareNext(index) {
  if (!connected() || Date.now() < quotaUntil) return;
  const mine = version;
  const batch = [];
  let size = 0;
  for (let i = index + 1; i < sentences.length && batch.length < BATCH; i++) {
    const text = sentences[i].text;
    if (analyses.has(text) || pending.has(text)) break;
    const saved = await load(savedKey(text));
    if (mine !== version || pending.has(text)) return;
    if (saved) { analyses.set(text, saved); break; }
    if (batch.length && (size += text.length) > 1200) break;
    if (batch.some(k => sentences[k].text === text)) break;
    batch.push(i);
  }
  if (!batch.length) return;
  requestAnalysis(batch).forEach((job, k) => {
    const text = sentences[batch[k]].text;
    const wrapped = job.finally(() => pending.delete(text));
    wrapped.catch(() => {});
    pending.set(text, wrapped);
  });
}

/* 단어 뜻 */
const norm = word => word.toLowerCase().replace(/’/g, "'");
const words = new Map();
async function lookup(word, index) {
  const text = sentences[index].text;
  const inSentence = item => item?.words?.find(w => norm(w.text) === norm(word));
  const ready = inSentence(analyses.get(text));
  if (ready) return ready;
  // 앱에 담긴 영한사전을 먼저 보고, 없는 단어만 서버나 영영사전에 묻습니다.
  const local = await koreanMeaning(word).catch(() => null);
  if (local) return local;
  const key = connected() ? 'w:' + norm(word) + '|' + text : 'en:' + norm(word);
  if (words.has(key)) return words.get(key);
  const job = connected()
    ? load(key).then(saved => saved || api({ action: 'word', word, sentence: text }).then(r => {
      if (r.mode === 'ai') keep(key, r.word);
      return r.word;
    }))
    : englishMeaning(word);
  words.set(key, job);
  job.catch(() => words.delete(key));
  return job;
}
// 영한사전에 없는 단어는 연결 전이면 무료 영영사전(dictionaryapi.dev)을 씁니다.
async function englishMeaning(word) {
  const base = norm(word).replace(/'s$/, '');
  const response = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(base), {
    credentials: 'omit', signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) throw new Error('not_found');
  if (!response.ok) throw new Error('request_failed');
  const entry = (await response.json())[0];
  const [first, ...rest] = entry.meanings;
  return {
    lemma: entry.word, pos: first.partOfSpeech, ipa: entry.phonetic || entry.phonetics?.find(p => p.text)?.text || '',
    meaning: first.definitions[0].definition,
    others: rest.slice(0, 2).map(m => `${m.partOfSpeech}: ${m.definitions[0].definition}`).join(' / '),
    source: '영영사전 · 연결 설정을 마치면 한국어로 나옵니다',
  };
}

/* 단어장: 저장한 단어와 구는 이 브라우저에만 둡니다. 단어마다 따로 저장해 여러 탭에서 써도 덮어쓰지 않습니다. */
let vocab = new Map();
async function loadVocab() {
  const list = await store('readonly', s => s.getAll(IDBKeyRange.bound('v:', 'v:\uffff')));
  if (list) vocab = new Map(list.map(item => [item.id, item]));
  $('tabVocab').textContent = vocab.size ? `단어장 ${vocab.size}` : '단어장';
}
async function addVocab(item) {
  navigator.storage?.persist?.().catch(() => {});
  const saved = await keep(item.id, item) !== undefined;
  await loadVocab();
  if (!$('vocab').hidden) drawVocab();
  return saved;
}
function keepButton(word, found, index) {
  const text = (found.lemma || word).trim();
  const item = { id: 'v:' + norm(text), word: text, pos: found.pos ?? found.kind ?? '', meaning: found.meaning, sentence: sentences[index].text, book: current.name };
  const button = el('button', 'keep');
  button.type = 'button';
  const draw = () => {
    button.disabled = vocab.has(item.id);
    button.textContent = button.disabled ? '✓ 단어장에 있음' : '단어장에 저장 (S 키)';
  };
  button.onclick = async () => {
    if (await addVocab({ ...item, at: Date.now() })) draw();
    else button.textContent = '이 브라우저에 저장하지 못했습니다.';
  };
  draw();
  return button;
}
// 뜻 상자가 떠 있을 때 S 키로 저장합니다. 한글 입력 상태에서도 되도록 자판 위치로 확인합니다.
document.addEventListener('keydown', event => {
  if (event.code !== 'KeyS' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  if ($('reader').hidden || document.querySelector('dialog[open]') || event.target.closest?.('input,textarea')) return;
  const box = [$('phrase'), $('tip')].find(node => !node.hidden);
  box?.querySelector('.keep')?.click();
});
function drawVocab() {
  const list = [...vocab.values()].sort((a, b) => b.at - a.at);
  if (!list.length) {
    $('vocab').replaceChildren(el('p', 'muted', '아직 저장한 단어가 없습니다. 단어에 마우스를 올린 채 S 키를 누르거나, 단어를 더블클릭한 뒤 "단어장에 저장"을 누르세요.'));
    return;
  }
  const file = el('button', '', '파일로 저장');
  file.type = 'button';
  file.onclick = () => saveVocabFile(list);
  const top = el('div', 'vocabTop');
  top.append(el('small', '', '이 브라우저에만 저장됩니다. 가끔 파일로 저장해 두세요.'), file);
  $('vocab').replaceChildren(top, ...list.map(item => {
    const card = el('div', 'entry');
    const remove = el('button', '', '삭제');
    remove.type = 'button';
    remove.onclick = async () => {
      const gone = vocab.has(item.id);
      if (gone) await store('readwrite', s => s.delete(item.id)); else await keep(item.id, item);
      await loadVocab();
      // 잘못 눌러도 되돌릴 수 있게, 단어장을 다시 열기 전까지는 자리에 남겨 둡니다.
      const left = vocab.has(item.id);
      card.classList.toggle('gone', !left);
      remove.textContent = left ? '삭제' : '되돌리기';
    };
    const head = el('div', 'entryHead');
    const name = el('span');
    name.append(el('b', '', item.word), el('small', '', item.pos ? ' ' + item.pos : ''));
    head.append(name, remove);
    card.append(head, el('p', '', item.meaning), el('p', 'src', item.sentence), el('small', '', item.book));
    return card;
  }));
}
function saveVocabFile(list) {
  // 엑셀이 책 속 글을 수식으로 읽지 않게 앞에 작은따옴표를 붙입니다.
  const cell = value => '"' + String(value ?? '').replace(/^(?=[=+\-@])/, "'").replace(/"/g, '""') + '"';
  const rows = [['단어', '품사', '뜻', '문장', '글', '저장한 날'], ...list.filter(item => vocab.has(item.id))
    .map(item => [item.word, item.pos, item.meaning, item.sentence, item.book, new Date(item.at).toLocaleDateString('sv-SE')])];
  const link = el('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  link.download = `vocabulary-${new Date().toLocaleDateString('sv-SE')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
loadVocab();

/* 화면 그리기 */
let current = null;
function render(doc) {
  current = doc;
  $('docName').textContent = doc.name;
  version++;
  analyses.clear(); pending.clear(); words.clear();
  sentences = [];
  const fragment = document.createDocumentFragment();
  const nodes = [];
  for (const paragraph of doc.paragraphs) {
    if (paragraph.page) fragment.append(el('div', 'page', `${paragraph.page}쪽`));
    const p = el('p');
    nodes.push({ text: paragraph.text, node: p, first: sentences.length });
    for (const part of splitSentences(paragraph.text)) {
      const span = el('span', 's', part);
      span.dataset.i = sentences.length;
      sentences.push({ text: part.trim(), node: span });
      p.append(span);
    }
    fragment.append(p);
  }
  $('text').replaceChildren(fragment);
  showReader(true);
  $('detail').replaceChildren(el('p', 'muted', '단어에 마우스를 올리면 뜻이, 문장을 클릭하면 번역과 구문이, 일부를 드래그하면 그 구의 뜻이 나옵니다.'));
  startOverview(nodes);
  document.title = `${doc.name} | 영어책 독서 도우미`;
}

function showReader(on) {
  setting('reading', on ? '1' : '0');
  $('reader').hidden = !on;
  $('start').hidden = on;
  document.querySelectorAll('[data-reading]').forEach(n => { n.hidden = !on; });
  if (!on) $('docName').textContent = '';
  requestAnimationFrame(showProgress);
}
function showProgress() {
  const box = $('text').getBoundingClientRect();
  const all = box.height - innerHeight * 0.6;
  const done = $('reader').hidden ? 0 : all <= 0 ? 1 : Math.min(1, Math.max(0, -box.top / all));
  $('progress').style.transform = `scaleX(${done})`;
}

// 단어 표시는 마우스가 지나간 문장에만 만들어 긴 책도 느려지지 않게 합니다.
function wrapWords(node) {
  if (node.dataset.wrapped) return;
  node.dataset.wrapped = '1';
  const text = node.textContent;
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(WORD)) {
    parts.push(text.slice(end, match.index), el('span', 'w', match[0]));
    end = match.index + match[0].length;
  }
  node.replaceChildren(...parts, text.slice(end));
  if (node.classList.contains('on')) paintRed();
}

let tipTimer = 0;
let tipWord = null;
function hideTip() {
  clearTimeout(tipTimer);
  tipWord?.classList.remove('on');
  tipWord = null;
  $('tip').hidden = true;
}
function showTip(node, delay) {
  if (node === tipWord) return;
  hideTip();
  tipWord = node;
  tipTimer = setTimeout(async () => {
    const word = node.textContent;
    node.classList.add('on');
    const draw = (...children) => {
      if (tipWord !== node) return;
      const tip = $('tip');
      tip.replaceChildren(...children);
      tip.style.left = '8px';
      tip.hidden = false;
      const at = node.getClientRects()[0];
      if (!at) return;
      const box = tip.getBoundingClientRect();
      tip.style.left = Math.max(8, Math.min(at.left, innerWidth - box.width - 8)) + 'px';
      tip.style.top = (at.top - box.height - 8 > 0 ? at.top - box.height - 8 : at.bottom + 8) + 'px';
    };
    draw(el('b', '', word), el('p', 'muted', '뜻을 찾는 중…'));
    try {
      const index = Number(node.closest('.s').dataset.i);
      const fill = found => {
        const lines = [el('b', '', found.lemma && norm(found.lemma) !== norm(word) ? `${word} → ${found.lemma}` : word),
          el('small', '', ' ' + [found.pos, found.ipa].filter(Boolean).join(' ')), el('p', '', found.meaning)];
        if (found.others) lines.push(el('p', 'muted', found.others));
        if (found.source) lines.push(el('small', '', found.source));
        lines.push(keepButton(word, found, index));
        draw(...lines);
      };
      fill(await lookup(word, index));
      // 문장 분석이 진행 중이었다면, 끝난 뒤 문맥에 맞는 뜻으로 바꿉니다.
      const job = pending.get(sentences[index].text);
      if (job && await job.catch(() => null)) fill(await lookup(word, index));
    } catch (error) {
      draw(el('b', '', word), el('p', 'muted', error.message === 'not_found' ? '사전에서 찾지 못했습니다.' : messageOf(error)));
    }
  }, delay);
}

// 고른 문장에서 "주의할 구문"에 해당하는 부분을 본문에 빨간 글씨로 표시합니다.
const redPhrases = new Map();
function phraseSpots(text, phrases) {
  const spots = [];
  for (const phrase of phrases) {
    let from = 0;
    // AI가 "had … seen"처럼 줄여 쓴 구문은 조각마다 찾습니다.
    for (const piece of phrase.split(/\s*(?:…|\.{3}|~)\s*/)) {
      const words = piece.trim().replace(/^["“”']+|["“”'.,;:]+$/g, '').split(/\s+/).filter(Boolean);
      if (!words.length) continue;
      const source = words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]")).join('\\s+');
      const pattern = new RegExp(`(?<![A-Za-z])${source}(?![A-Za-z])`, 'gi');
      pattern.lastIndex = from;
      const match = pattern.exec(text);
      if (!match) continue;
      from = match.index + match[0].length;
      spots.push([match.index, from]);
    }
  }
  return spots;
}
function paintRed() {
  const ranges = [];
  document.querySelectorAll('.w.red').forEach(n => n.classList.remove('red'));
  document.querySelectorAll('.s.on').forEach(node => {
    const spots = phraseSpots(node.textContent, redPhrases.get(node.textContent.trim()) || []);
    if (!spots.length) return;
    // 드래그한 선택이 풀리지 않도록 글자를 바꾸지 않고 색만 입힙니다. 옛 브라우저는 단어별로 색을 넣습니다.
    if (!globalThis.CSS?.highlights) wrapWords(node);
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let at = 0;
    while (walker.nextNode()) {
      const piece = walker.currentNode;
      for (const [start, end] of spots) {
        const [a, b] = [Math.max(start - at, 0), Math.min(end - at, piece.length)];
        if (a >= b) continue;
        if (globalThis.CSS?.highlights) {
          const range = document.createRange();
          range.setStart(piece, a);
          range.setEnd(piece, b);
          ranges.push(range);
        } else piece.parentElement.closest('.w')?.classList.add('red');
      }
      at += piece.length;
    }
  });
  if (globalThis.CSS?.highlights) CSS.highlights.set('syntax', new Highlight(...ranges));
}

// 이전·다음 문장과 복사 버튼
function sentenceBar(indexes) {
  const bar = el('div', 'bar');
  const button = (label, action, disabled) => {
    const node = el('button', '', label);
    node.type = 'button';
    node.disabled = Boolean(disabled);
    node.onclick = () => action(node);
    bar.append(node);
  };
  const [first, last] = [indexes[0], indexes.at(-1)];
  button('← 이전', () => goTo(first - 1), !sentences[first - 1]);
  button('다음 문장 →', () => goTo(last + 1), !sentences[last + 1]);
  button('복사', async node => {
    const items = [...$('detail').querySelectorAll('.item')];
    const text = items.map(item => [item.querySelector('.src'), item.querySelector('.ko')].filter(Boolean).map(n => n.textContent).join('\n')).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      node.textContent = '복사됨';
    } catch { node.textContent = '복사 안 됨'; }
    setTimeout(() => { node.textContent = '복사'; }, 1500);
  });
  return bar;
}
function goTo(index) {
  if (!sentences[index]) return;
  hideTip();
  hidePhrase();
  getSelection().removeAllRanges();
  // 휴대폰에서는 아래쪽 패널에 가리지 않게 화면 위쪽에 둡니다.
  const box = sentences[index].node.getBoundingClientRect();
  if (box.top < 90 || box.bottom > innerHeight * (innerWidth <= 820 ? 0.5 : 0.85)) {
    scrollBy({ top: box.top - innerHeight * 0.2 });
  }
  showSentences([index]);
}

let shown = '';
let shownIds = [];
async function showSentences(indexes) {
  const id = indexes.join(',');
  if (id === shown) { showTab('detail'); return; }
  shown = id;
  shownIds = indexes;
  setting('picked', id);
  redPhrases.clear();
  showTab('detail');
  document.querySelectorAll('.s.on').forEach(n => n.classList.remove('on'));
  indexes.forEach(i => sentences[i].node.classList.add('on'));
  setting('position', String(indexes[0]));
  const items = indexes.map(() => el('div', 'item'));
  $('detail').replaceChildren(sentenceBar(indexes), ...items);
  $('detail').scrollTop = 0;
  indexes.forEach((i, n) => drawItem(items[n], sentences[i].text, null));
  // AI가 늦어도 번역은 먼저 볼 수 있게 구글 번역을 함께 요청합니다.
  const done = new Set();
  const quick = [];
  const fast = new Promise(resolve => setTimeout(resolve, 250)).then(async () => {
    if (!connected() || shown !== id || indexes.every(i => analyses.has(sentences[i].text))) return;
    const { translations } = await api({ action: 'translate', sentences: indexes.map(i => sentences[i].text) }, 20000);
    translations.forEach((translation, n) => {
      quick[n] = translation;
      if (shown === id && !done.has(n)) drawItem(items[n], sentences[indexes[n]].text, { translation, waiting: true });
    });
  }).catch(() => {});
  for (const [n, i] of indexes.entries()) {
    if (shown !== id) return;
    try {
      const result = await analyze(i);
      done.add(n);
      const text = sentences[i].text;
      const fixing = repair(text, result);
      if (shown === id) drawItem(items[n], text, result);
      fixing?.then(better => { if (shown === id) drawItem(items[n], text, better); });
      // 요청이 한꺼번에 몰리지 않게, 지금 문장이 끝난 뒤에 다음 문장을 준비합니다.
      if (n === indexes.length - 1 && !failed(result)) Promise.resolve(fixing).then(() => { if (shown === id) prepareNext(i); });
    } catch (error) {
      await fast;
      if (shown !== id) return;
      indexes.forEach((index, k) => {
        if (done.has(k)) return;
        drawItem(items[k], sentences[index].text, quick[k] ? { translation: quick[k], notice: 'ai_error' } : { error: messageOf(error) });
      });
      shown = ''; // 다시 누르면 재시도합니다.
      return;
    }
  }
}

const ROLES = { 주어: 'subj', 동사: 'verb', 목적어: 'obj', 보어: 'comp', 수식어: 'mod', 종속절: 'clause', 연결어: 'link' };
// 예전 서버는 뼈대를 "주어: … / 동사: …" 한 줄로 보내므로 같은 모양으로 바꿉니다.
function chunksOf(result) {
  if (result?.chunks) return result.chunks;
  return (result?.structure || '').split(/\s+\/\s+/).map(part => part.match(/^([^:]{1,12}):\s*(.+)$/)).filter(Boolean)
    .map(([, role, text]) => ({ role: role.trim(), text }));
}

function drawItem(box, text, result) {
  const nodes = [el('p', 'src', text), el('h3', '', '번역')];
  if (!result) nodes.push(el('p', 'muted', '번역하는 중…'));
  else if (result.error) nodes.push(el('p', 'muted', result.error));
  else nodes.push(el('p', 'ko', result.translation));
  if (result?.waiting) nodes.push(el('small', '', '빠른 번역입니다. AI 분석이 오면 바뀝니다.'));
  const chunks = chunksOf(result);
  if (chunks.length) {
    const row = el('div', 'chunks');
    for (const chunk of chunks) {
      const card = el('div', 'chunk ' + (ROLES[chunk.role] || 'mod'));
      if (chunk.group) card.classList.add('inner');
      card.append(el('b', '', chunk.group ? `${chunk.role} · ${chunk.group}` : chunk.role), el('span', 'en', chunk.text));
      if (chunk.bad) card.append(el('small', '', '빠진 뜻을 채우는 중…'));
      else if (chunk.ko) card.append(el('small', '', chunk.ko));
      if (chunk.by === 'google') card.append(el('small', 'by', '구글 번역으로 채움'));
      if (chunk.doubt) card.append(el('small', 'by', '빠진 뜻이 있을 수 있습니다. 위 번역을 함께 보세요.'));
      row.append(card);
    }
    nodes.push(el('h3', '', '문장 뼈대'), row);
  } else if (result && !result.error && connected() && result.notice !== 'no_key') {
    nodes.push(el('h3', '', '문장 뼈대'), el('p', 'muted', result.waiting || result.making ? 'AI가 만드는 중…' : 'AI에게서 받지 못했습니다. 아래 버튼을 눌러 다시 물어보세요.'));
  }
  const ai = result?.mode === 'ai';
  const points = ai ? result.points : localPoints(text);
  redPhrases.set(text, points.map(p => p.phrase));
  paintRed();
  if (points.length || result) nodes.push(el('h3', '', ai ? '주의할 구문' : '주의할 구문 (자동 추정)'));
  for (const point of points) {
    const card = el('div', 'point');
    card.append(el('b', '', point.title), el('br'), el('q', '', point.phrase), el('p', '', point.explain));
    nodes.push(card);
  }
  if (!points.length && result) nodes.push(el('p', 'muted', '특별히 주의할 구문을 찾지 못했습니다.'));
  if (result?.notice) nodes.push(el('p', 'muted', NOTICES[result.notice] || ''));
  if (connected() && (result?.error || (result?.notice && result.notice !== 'no_key') || (result?.mode === 'ai' && !chunks.length && !result.making))) {
    const again = el('button', '', 'AI에게 다시 묻기');
    again.type = 'button';
    again.onclick = () => {
      const now = $('detail').scrollTop;
      const ids = shownIds;
      analyses.delete(text);
      shown = '';
      showSentences(ids);
      $('detail').scrollTop = now;
    };
    nodes.push(again);
  }
  box.replaceChildren(...nodes);
}

/* 글 개요: 읽기 전에 요약과 구조를 옆에 보여 줍니다. 긴 책은 여러 부분으로 나눕니다. */
const PART_SIZE = 24000;
let parts = [];
let partNow = 0;
let overviewRun = 0;
function showTab(name) {
  for (const [id, tab] of [['overview', 'tabOverview'], ['detail', 'tabDetail'], ['vocab', 'tabVocab']]) {
    $(id).hidden = id !== name;
    $(tab).setAttribute('aria-pressed', String(id === name));
  }
}
$('tabOverview').addEventListener('click', () => { showTab('overview'); $('panel').scrollTop = 0; });
$('tabDetail').addEventListener('click', () => showTab('detail'));
$('tabVocab').addEventListener('click', async () => {
  await loadVocab();
  drawVocab();
  showTab('vocab');
  $('panel').scrollTop = 0;
});

function startOverview(nodes) {
  parts = [];
  let size = Infinity;
  for (const item of nodes) {
    // 한 문단이 지나치게 길면 개요를 만들 때만 앞부분을 씁니다.
    const text = item.text.slice(0, PART_SIZE);
    if (size + text.length > PART_SIZE || parts.at(-1).length >= 900) { parts.push([]); size = 0; }
    parts.at(-1).push({ ...item, text });
    size += text.length;
  }
  const position = Number(setting('position')) || 0;
  partNow = Math.max(0, parts.findLastIndex(p => p[0].first <= position));
  showTab('overview');
  showOverview();
}

async function showOverview() {
  const run = ++overviewRun;
  const part = parts[partNow];
  $('panel').scrollTop = 0;
  drawOverview(part, null);
  let result;
  try {
    if (!connected()) throw new Error('not_connected');
    const texts = part.map(p => p.text);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(texts)));
    const key = 'o:' + Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
    result = await load(key);
    if (!result) {
      const started = Date.now();
      const answer = await api({ action: 'overview', paragraphs: texts });
      logTime('개요', started, answer);
      result = { summary: answer.summary, outline: answer.outline };
      keep(key, result);
    }
  } catch (error) {
    result = { error: OVERVIEW_ERRORS[error.message] || messageOf(error), outline: localOutline(part) };
  }
  if (run === overviewRun) drawOverview(part, result);
}
const OVERVIEW_ERRORS = {
  not_connected: '연결 설정을 마치면 한국어 요약이 나옵니다.',
  invalid_request: 'Apps Script가 예전 코드입니다. 새 Reader.gs로 바꾸고 새 버전으로 배포해 주세요.',
  no_key: 'AI 키가 없어 요약을 만들지 못했습니다.',
  quota: 'AI 사용 한도를 넘어 요약을 만들지 못했습니다. 나중에 다시 시도해 주세요.',
  ai_error: 'AI가 바빠서 요약을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
};

// AI가 없을 때는 소제목이나 각 문단의 첫 문장으로 흐름만 보여 줍니다.
function localOutline(part) {
  const all = part.map((p, start) => ({ start, text: p.text }));
  const heads = all.filter(p => p.text.length < 80 && !/[.!?,;:]["”’)]*$/.test(p.text) && /[A-Za-z]{3}/.test(p.text));
  const list = heads.length >= 2 ? heads : all.filter(p => p.text.length >= 40);
  const step = Math.max(1, Math.ceil(list.length / 12));
  return list.filter((_, i) => i % step === 0).map(p => {
    const first = splitSentences(p.text)[0]?.trim() || p.text;
    return { start: p.start, title: '', gist: first.length > 110 ? first.slice(0, 110) + '…' : first };
  });
}

function drawOverview(part, result) {
  const nodes = [];
  if (parts.length > 1) {
    const row = el('div', 'row');
    const move = (label, by) => {
      const button = el('button', '', label);
      button.type = 'button';
      button.disabled = !parts[partNow + by];
      button.onclick = () => { partNow += by; showOverview(); };
      return button;
    };
    row.append(move('← 이전', -1), el('span', 'muted', `${partNow + 1} / ${parts.length} 부분`), move('다음 →', 1));
    nodes.push(row);
  }
  nodes.push(el('h3', '', '요약'));
  if (!result) nodes.push(el('p', 'muted', '글을 살펴보는 중…'));
  else if (result.error) {
    nodes.push(el('p', 'muted', result.error));
    if (connected()) {
      const retry = el('button', '', '다시 시도');
      retry.type = 'button';
      retry.onclick = showOverview;
      nodes.push(retry);
    }
  } else nodes.push(el('p', 'ko', result.summary));
  if (result?.outline.length) {
    nodes.push(el('h3', '', result.error ? '글의 흐름 (자동 추정)' : '글의 구조'));
    const list = el('ol');
    result.outline.forEach((item, i) => {
      const button = el('button');
      button.type = 'button';
      if (item.title) button.append(el('b', '', `${i + 1}. ${item.title}`));
      button.append(el('span', '', item.gist));
      button.onclick = () => {
        const target = part[Math.max(0, Math.min(item.start, part.length - 1))].node;
        target.scrollIntoView();
        requestAnimationFrame(() => target.scrollIntoView());
      };
      const li = el('li');
      li.append(button);
      list.append(li);
    });
    nodes.push(list, el('small', '', '항목을 누르면 그 부분으로 이동합니다. 문장을 누르면 번역이 나오고, ← → 키로 앞뒤 문장을 볼 수 있습니다.'));
  }
  $('overview').replaceChildren(...nodes);
}

/* 마우스와 터치 */
const article = $('text');
const wordAt = event => {
  const sentence = event.target.closest?.('.s');
  if (!sentence) return null;
  wrapWords(sentence);
  return document.elementFromPoint(event.clientX, event.clientY)?.closest('.w');
};
article.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || event.buttons || !$('phrase').hidden) return;
  const word = wordAt(event);
  if (word) showTip(word, 180); else hideTip();
});
// 손가락으로 누르면 뜻 상자의 저장 버튼도 누를 수 있게 합니다.
addEventListener('pointerdown', event => $('tip').classList.toggle('touch', event.pointerType === 'touch'), true);
article.addEventListener('pointerleave', event => { if (event.pointerType !== 'touch') hideTip(); });
article.addEventListener('pointerdown', event => { if (event.pointerType !== 'touch') hideTip(); });
article.addEventListener('click', event => {
  if (!getSelection().isCollapsed) return;
  const sentence = event.target.closest('.s');
  if (!sentence) { hideTip(); return; }
  const word = wordAt(event);
  showSentences([Number(sentence.dataset.i)]);
  if (word) showTip(word, 0);
});
/* 드래그: 고른 자리 옆 상자에 뜻만 보여 줍니다. 옆 칸의 문장은 클릭할 때만 바뀝니다. */
let selectTimer = 0;
let dragging = false;
article.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' || event.button !== 0) return;
  dragging = true;
  // 이미 고른 글자 위에서 다시 드래그해도 "글자 옮기기"가 되지 않게 이전 선택을 풉니다.
  if (!event.shiftKey) { getSelection().removeAllRanges(); lastSelection = ''; }
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => {
  if (!dragging) return;
  dragging = false;
  selectLater();
});
document.addEventListener('selectionchange', () => { if (!dragging) selectLater(); });
function selectLater() {
  clearTimeout(selectTimer);
  selectTimer = setTimeout(readSelection, 300);
}
let lastSelection = '';
function readSelection() {
  const selection = getSelection();
  if (selection.isCollapsed || !selection.rangeCount) { lastSelection = ''; return; }
  const range = selection.getRangeAt(0);
  if (!article.contains(range.commonAncestorContainer)) return;
  const picked = sentences.flatMap((s, i) => {
    if (!range.intersectsNode(s.node)) return [];
    const part = document.createRange();
    part.selectNodeContents(s.node);
    const before = part.cloneRange();
    if (part.compareBoundaryPoints(Range.START_TO_START, range) < 0) part.setStart(range.startContainer, range.startOffset);
    if (part.compareBoundaryPoints(Range.END_TO_END, range) > 0) part.setEnd(range.endContainer, range.endOffset);
    if (!/\w/.test(part.toString())) return [];
    before.setEnd(part.startContainer, part.startOffset);
    const start = before.toString().length;
    return [{ i, start, end: start + part.toString().length }];
  });
  if (!picked.length) return;
  const id = picked.map(p => `${p.i}:${p.start}:${p.end}`).join();
  if (id === lastSelection) return;
  lastSelection = id;
  const rects = [...range.getClientRects()].filter(r => r.width > 0);
  const box = rects.length ? { left: rects.at(-1).left, top: Math.min(...rects.map(r => r.top)), bottom: Math.max(...rects.map(r => r.bottom)) } : range.getBoundingClientRect();
  showPhrase(picked, box);
}

const phrases = new Map();
let phraseRun = 0;
let phraseScroll = 0;
function hidePhrase() {
  phraseRun++;
  $('phrase').hidden = true;
}
async function showPhrase(picked, at) {
  hidePhrase();
  const { i, start, end } = picked[0];
  const text = sentences[i].node.textContent;
  // 단어 중간에서 끊어 골라도 단어 전체로 넓혀서 찾습니다.
  const all = [...text.matchAll(WORD)].map(m => [m.index, m.index + m[0].length]);
  const chosen = all.filter(([a, b]) => b > start && a < end);
  if (!chosen.length) return;
  // 문장 전체나 여러 문장을 고르면 구 설명 대신 번역만 보여 줍니다.
  const whole = picked.length > 1 || (chosen.length === all.length && all.length > 1);
  const phrase = whole ? picked.map(p => sentences[p.i].node.textContent.slice(p.start, p.end).trim()).join(' ')
    : text.slice(chosen[0][0], chosen.at(-1)[1]).replace(/\s+/g, ' ');
  hideTip();
  phraseScroll = scrollY;
  const run = phraseRun;
  const draw = (...children) => {
    if (run !== phraseRun) return;
    const box = $('phrase');
    box.replaceChildren(el('b', '', phrase.length > 70 ? phrase.slice(0, 70) + '…' : phrase), ...children);
    box.style.left = '8px';
    box.hidden = false;
    const size = box.getBoundingClientRect();
    const floor = innerWidth <= 820 ? $('panel').getBoundingClientRect().top : innerHeight;
    box.style.left = Math.max(8, Math.min(at.left, innerWidth - size.width - 8)) + 'px';
    box.style.top = (at.bottom + size.height + 12 < floor || at.top - size.height < 70 ? at.bottom + 10 : at.top - size.height - 10) + 'px';
  };
  const full = found => {
    const nodes = [el('p', 'ko', found.meaning)];
    if (found.kind) nodes.unshift(el('small', '', ' ' + found.kind));
    if (found.note) nodes.push(el('p', 'muted', found.note));
    nodes.push(keepButton(phrase, found, i));
    draw(...nodes);
  };
  draw(el('p', 'muted', '뜻을 찾는 중…'));
  if (chosen.length === 1) {
    try {
      const word = await lookup(phrase, i);
      full({ lemma: word.lemma, pos: word.pos || '', meaning: word.meaning, kind: [word.lemma && norm(word.lemma) !== norm(phrase) ? '→ ' + word.lemma : '', word.pos, word.ipa].filter(Boolean).join(' '), note: word.others });
    } catch (error) { draw(el('p', 'muted', error.message === 'not_found' ? '사전에서 찾지 못했습니다.' : messageOf(error))); }
    return;
  }
  if (!connected()) { draw(el('p', 'muted', '연결 설정을 마치면 고른 구의 뜻이 나옵니다.')); return; }
  if (whole) {
    const list = picked.slice(0, 8).map(p => sentences[p.i].node.textContent.slice(p.start, p.end).trim());
    try {
      const { translations } = await api({ action: 'translate', sentences: list }, 20000);
      draw(el('p', 'ko', translations.join(' ')), el('small', '', '빠른 번역 · 문장을 클릭하면 자세한 설명이 나옵니다.' + (picked.length > 8 ? ' (앞의 8문장까지)' : '')));
    } catch (error) { draw(el('p', 'muted', messageOf(error))); }
    return;
  }
  const key = 'p:' + phrase + '|' + sentences[i].text;
  const saved = phrases.get(key) || await load(key);
  if (saved) { full(saved); return; }
  // 구글 번역을 먼저 보여 주고 AI 설명이 오면 바꿉니다.
  let answered = false;
  let quick = '';
  const fast = api({ action: 'translate', sentences: [phrase] }, 20000).then(r => {
    quick = r.translations[0];
    if (!answered) draw(el('p', 'ko', quick), el('small', '', '빠른 번역 · AI가 문맥을 살펴보는 중…'));
  }).catch(() => {});
  try {
    const began = Date.now();
    const result = await api({ action: 'phrase', phrase, sentence: sentences[i].text });
    answered = true;
    logTime('구', began, result);
    if (result.mode === 'ai') { phrases.set(key, result.phrase); keep(key, result.phrase); }
    full(result.phrase);
  } catch (error) {
    await fast;
    answered = true;
    const why = error.message === 'invalid_request' ? '새 Reader.gs로 바꾸면 AI 설명도 나옵니다.' : messageOf(error);
    if (quick) draw(el('p', 'ko', quick), el('small', '', why), keepButton(phrase, { meaning: quick }, i)); else draw(el('p', 'muted', why));
  }
}
document.addEventListener('pointerdown', event => { if (!$('phrase').contains(event.target)) hidePhrase(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') hidePhrase(); });

// 문장을 하나 누른 뒤에는 ← → 키로 앞뒤 문장을 볼 수 있습니다.
document.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  if ($('reader').hidden || $('settings').open || event.target.closest?.('input,textarea')) return;
  const forward = event.key === 'ArrowRight';
  const now = sentences[forward ? 'findLastIndex' : 'findIndex'](s => s.node.classList.contains('on'));
  const next = now < 0 ? 0 : now + (forward ? 1 : -1);
  if (!sentences[next]) return;
  event.preventDefault();
  goTo(next);
});

// 창 크기를 바꿔도 읽던 자리가 그대로 보이게 합니다.
let place = null;
let textWidth = 0;
function rememberPlace() {
  const box = article.getBoundingClientRect();
  if ($('reader').hidden || Math.abs(box.width - textWidth) > 1) return; // 크기가 바뀌는 중에는 기억을 유지합니다.
  const top = document.querySelector('header').offsetHeight;
  for (const dy of [20, 45, 70, 95]) {
    const node = document.elementFromPoint(box.left + box.width / 3, top + dy)?.closest('.s');
    if (node) { place = { node, top: node.getBoundingClientRect().top }; setting('top', `${node.dataset.i},${Math.round(place.top)}`); return; }
  }
  place = null;
}
new ResizeObserver(() => {
  const width = article.getBoundingClientRect().width;
  if (!width || Math.abs(width - textWidth) <= 1) return;
  const first = !textWidth;
  textWidth = width;
  if (!first && place?.node.isConnected && scrollY > 0) {
    scrollBy({ top: place.node.getBoundingClientRect().top - place.top, behavior: 'instant' });
  }
  showProgress();
  rememberPlace();
}).observe(article);

// 화면 문제를 찾기 위한 기록입니다. 크기와 위치 숫자만 남기고 책 내용은 남기지 않습니다.
function addLog(line) {
  const time = new Date().toLocaleTimeString('ko-KR', { hour12: false });
  setting('log', [...setting('log').split('\n').slice(-29), `${time} · ${line}`].join('\n').trim());
}
function logTime(name, started, result) {
  addLog(`${name} · 전체 ${((Date.now() - started) / 1000).toFixed(1)}초 · AI ${result.ms ? (result.ms / 1000).toFixed(1) + '초' : '-'} · ${result.model || result.notice || '예전 서버'}`);
}
function note(event) {
  const box = article.getBoundingClientRect();
  const probe = document.elementFromPoint(box.left + box.width / 2, innerHeight * 0.3);
  addLog([event, `창 ${innerWidth}x${innerHeight}`,
    `스크롤 ${Math.round(scrollY)}/${document.documentElement.scrollHeight}`,
    `읽기 ${$('reader').hidden ? '닫힘' : '열림'}`, `문장 ${sentences.length}`,
    `본문 ${[box.left, box.top, box.width, box.height].map(Math.round).join(',')}`,
    `가운데 ${probe ? probe.tagName + (probe.id ? '#' + probe.id : '') + (probe.className ? '.' + probe.className : '') : '없음'}`].join(' · '));
}
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    // 창 크기가 바뀐 뒤 본문을 강제로 다시 그립니다.
    if (!$('reader').hidden) {
      const y = scrollY;
      article.style.display = 'none';
      void article.offsetHeight;
      article.style.display = '';
      void article.offsetHeight;
      scrollTo({ top: y, behavior: 'instant' });
      paintRed();
    }
    note('창 바뀜');
  }, 250);
});
addEventListener('pagehide', () => note('페이지 닫힘'));
$('copyLog').addEventListener('click', async () => {
  note('복사');
  const text = `버전 14\n${navigator.userAgent}\n틀 안: ${window !== window.top}\n${setting('log')}`;
  try {
    await navigator.clipboard.writeText(text);
    $('settingsStatus').textContent = '복사했습니다. 채팅에 붙여 넣어 주세요.';
  } catch { $('settingsStatus').textContent = text; }
});

addEventListener('scroll', () => {
  hideTip();
  // 트랙패드로 드래그할 때 생기는 작은 흔들림에는 구 상자를 닫지 않습니다.
  if (Math.abs(scrollY - phraseScroll) > 120) hidePhrase();
  showProgress();
  rememberPlace();
}, { passive: true });

/* 글 열기 */
const say = text => { $('status').textContent = text; };
let busy = false;
async function open(name, getParagraphs) {
  if (busy) return;
  busy = true;
  try {
    const paragraphs = await getParagraphs();
    if (!paragraphs.some(p => /[A-Za-z]/.test(p.text))) {
      say('영어 글자를 찾지 못했습니다. 사진으로 스캔한 PDF라면 글자를 읽을 수 없습니다.');
      return;
    }
    const doc = { name, paragraphs };
    shown = '';
    setting('position', '0');
    setting('picked', '-');
    setting('top', '-');
    render(doc);
    scrollTo(0, 0);
    say('');
    await keep('doc', doc);
  } catch (error) {
    console.error(error);
    say(error?.name === 'PasswordException' ? '암호가 걸린 PDF는 열 수 없습니다.' : '파일을 열지 못했습니다. 다른 파일인지 확인해 주세요.');
  } finally { busy = false; }
}
function openFile(file) {
  if (!file) return;
  say('파일을 읽는 중…');
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  open(file.name, async () => isPdf
    ? paragraphsFromPdf(new Uint8Array(await file.arrayBuffer()), (n, all) => say(`PDF 읽는 중… ${n} / ${all}쪽`))
    : paragraphsFromText(await file.text()));
}
$('file').addEventListener('change', event => { openFile(event.target.files[0]); event.target.value = ''; });
for (const type of ['dragover', 'dragleave', 'drop']) $('drop').addEventListener(type, event => {
  event.preventDefault();
  $('drop').classList.toggle('over', type === 'dragover');
  if (type === 'drop') openFile(event.dataTransfer.files[0]);
});
$('read').addEventListener('click', () => {
  if (!$('paste').value.trim()) { say('영어 글을 먼저 붙여 넣어 주세요.'); return; }
  open('붙여 넣은 글', () => paragraphsFromText($('paste').value)).then(() => {
    if ($('reader').hidden) return;
    clearTimeout(draftTimer);
    $('paste').value = '';
    keep('draft', '');
  });
});
$('sample').addEventListener('click', () => open('예문', () => paragraphsFromText(SAMPLE)));

/* 이어 붙이기: 읽던 글 끝에 새 글을 더합니다. */
function openAppend(text = '') {
  $('appendText').value = text;
  $('appendStatus').textContent = '';
  $('append').showModal();
  $('appendText').focus();
}
$('openAppend').addEventListener('click', () => openAppend());
// 읽는 화면에서 바로 붙여 넣어도(⌘V) 이어 붙이기 창이 열립니다.
document.addEventListener('paste', event => {
  if ($('reader').hidden || document.querySelector('dialog[open]')) return;
  const text = event.clipboardData?.getData('text/plain') || '';
  if (!/[A-Za-z]/.test(text)) return;
  event.preventDefault();
  openAppend(text);
});
$('appendSave').addEventListener('click', async () => {
  const added = paragraphsFromText($('appendText').value);
  if (!added.some(p => /[A-Za-z]/.test(p.text))) {
    $('appendStatus').textContent = '이어질 영어 글을 붙여 넣어 주세요.';
    return;
  }
  const paragraphs = current.paragraphs.map(p => ({ ...p }));
  const last = paragraphs.at(-1);
  let first = sentences.length;
  // 문장 중간에서 끊긴 글이면 마지막 문단에 바로 붙입니다.
  if (!/[.!?:]["”’)]*$/.test(last.text) && /^[a-z]/.test(added[0].text)) {
    last.text += ' ' + added.shift().text;
    first -= 1;
  }
  const doc = { name: current.name, paragraphs: [...paragraphs, ...added] };
  $('append').close();
  shown = '';
  setting('position', String(first));
  render(doc);
  if (sentences[first]) {
    sentences[first].node.scrollIntoView({ block: 'center' });
    showSentences([first]);
  }
  await keep('doc', doc);
});

async function offerResume() {
  const doc = await load('doc');
  $('resume').hidden = !doc;
  if (!doc) return;
  $('resume').textContent = `이어 읽기: ${doc.name}`;
  $('resume').onclick = () => {
    shown = '';
    render(doc);
    const last = sentences[Number(setting('position'))];
    if (last) { last.node.scrollIntoView({ block: 'center' }); last.node.classList.add('on'); }
  };
}
$('openNew').addEventListener('click', () => {
  hideTip();
  hidePhrase();
  showReader(false);
  scrollTo(0, 0);
  offerResume();
});
offerResume();

// 페이지가 다시 열려도 읽던 글, 고른 문장, 보던 위치를 그대로 되살립니다.
async function restore() {
  if (setting('reading') !== '1') return;
  const [top, picked] = [setting('top'), setting('picked')];
  const doc = await load('doc');
  if (!doc || busy || !$('reader').hidden) return;
  shown = '';
  render(doc);
  const list = picked.split(',').map(Number).filter(i => picked !== '' && sentences[i]);
  if (list.length) showSentences(list);
  const [index, offset] = top.split(',').map(Number);
  if (top && sentences[index]) {
    const move = () => { scrollBy({ top: sentences[index].node.getBoundingClientRect().top - offset, behavior: 'instant' }); };
    move();
    requestAnimationFrame(move);
  }
}
history.scrollRestoration = 'manual';
restore().finally(() => note('페이지 열림'));
// 붙여 넣다가 페이지가 다시 열려도 쓰던 글이 남게 합니다.
let draftTimer = 0;
$('paste').addEventListener('input', () => {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => keep('draft', $('paste').value), 300);
});
load('draft').then(text => { if (text && !$('paste').value) $('paste').value = text; });

/* 연결 설정 */
$('openSettings').addEventListener('click', () => {
  $('apiUrl').value = setting('url');
  $('apiPassword').value = setting('password');
  $('settingsStatus').textContent = '';
  $('settings').showModal();
});
$('save').addEventListener('click', async () => {
  const url = $('apiUrl').value.trim();
  const status = $('settingsStatus');
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) {
    status.textContent = '주소는 https://script.google.com으로 시작하고 /exec로 끝나야 합니다.';
    return;
  }
  setting('url', url);
  setting('password', $('apiPassword').value.trim());
  analyses.clear(); words.clear(); shown = '';
  status.textContent = '확인하는 중…';
  try {
    const result = await api({ action: 'ping' });
    setting('server', String(result.version || 1));
    status.textContent = (result.version || 1) < SERVER_VERSION ? '연결되었지만 Apps Script가 예전 코드입니다. 새 Reader.gs로 바꾸고 새 버전으로 배포해 주세요.' : result.ai ? '연결되었습니다. 번역과 AI 구문 설명을 쓸 수 있습니다.' : '연결되었습니다. AI 키가 없어 번역만 됩니다.';
    if (!$('reader').hidden) showOverview();
  } catch (error) { status.textContent = messageOf(error); }
});
