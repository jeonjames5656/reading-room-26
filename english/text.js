// 글을 문단과 문장으로 나누고, PDF에서 글자를 꺼냅니다.
const ABBR = /(?:^|[\s(“"])(?:Mr|Mrs|Ms|Dr|Prof|Rev|St|Jr|Sr|vs|etc|e\.g|i\.e|cf|al|ch|vol|vv?|pp?|no|Gen|Ex|Lev|Num|Deut|Matt|Rom|Cor|Gal|Eph|Phil|Col|Heb|Pet|Ps|Isa|Jer|[A-Z])\.\s*$/;

export function splitSentences(paragraph) {
  const parts = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter('en', { granularity: 'sentence' }).segment(paragraph), x => x.segment)
    : paragraph.match(/.+?(?:[.!?]+["”’)]*(?:\s+|$)|$)/g) || [paragraph];
  const out = [];
  for (const part of parts) {
    if (out.length && (ABBR.test(out.at(-1)) || /^[a-z]/.test(part))) out[out.length - 1] += part;
    else if (part.trim()) out.push(part);
  }
  return out;
}

export function paragraphsFromText(raw) {
  const text = raw.replace(/\r\n?/g, '\n').replace(/\u00ad/g, '').trim();
  // 빈 줄이 있으면 빈 줄 기준, 없으면 줄마다 한 문단으로 봅니다.
  const lines = text.split('\n');
  // PDF나 메일에서 복사해 문장 중간에 줄이 끊긴 글은 줄을 다시 이어 붙입니다.
  const cut = lines.slice(0, -1).filter(l => !/[.!?:]["”’)]*\s*$/.test(l)).length;
  const wrapped = lines.length > 2 && cut / (lines.length - 1) > 0.5 && Math.max(...lines.map(l => l.length)) <= 120;
  const widest = Math.max(...lines.map(l => l.length));
  const blocks = /\n\s*\n/.test(text) ? text.split(/\n\s*\n+/) : !wrapped ? lines
    : lines.reduce((out, line, i) => {
      const before = lines[i - 1] || '';
      if (!i || (/[.!?:]["”’)]*\s*$/.test(before) && before.length < widest * 0.75)) out.push(line);
      else out[out.length - 1] += '\n' + line;
      return out;
    }, []);
  return blocks.map(b => joinLines(b.split('\n'))).filter(Boolean).map(text => ({ text }));
}

function joinLines(lines) {
  return lines.map(l => l.trim()).filter(Boolean)
    .reduce((a, b) => !a ? b : /[a-z]-$/.test(a) && /^[a-z]/.test(b) ? a.slice(0, -1) + b : `${a} ${b}`, '')
    .replace(/\s+/g, ' ');
}

export async function paragraphsFromPdf(data, onProgress = () => {}) {
  const pdfjs = await import('./vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
  const task = pdfjs.getDocument({ data, isEvalSupported: false });
  const pdf = await task.promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    onProgress(n, pdf.numPages);
    const page = await pdf.getPage(n);
    pages.push(linesOf((await page.getTextContent()).items));
    page.cleanup();
  }
  await task.destroy();
  return pagesToParagraphs(pages);
}

function linesOf(items) {
  const lines = [];
  let line = null;
  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    const [x, y] = [item.transform[4], item.transform[5]];
    const h = item.height || (line ? line.h : 10);
    if (item.str.trim()) {
      if (!line || Math.abs(line.y - y) > Math.max(h, line.h) * 0.6) {
        line = { text: '', x, y, h, right: x };
        lines.push(line);
      } else if (x - line.right > h * 0.15 && !line.text.endsWith(' ')) line.text += ' ';
      line.text += item.str;
      line.right = Math.max(line.right, x + item.width);
      line.h = Math.max(line.h, h);
    } else if (item.str && line) line.text += ' ';
  }
  return lines.map(l => ({ ...l, text: l.text.trim() }));
}

const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] || 0;

export function pagesToParagraphs(pages) {
  // 여러 쪽의 맨 위·맨 아래에 반복되는 책 제목과 쪽 번호를 지웁니다.
  const shape = t => t.toLowerCase().replace(/\d+/g, '#').trim();
  const seen = new Map();
  const edges = lines => {
    const byHeight = [...lines].sort((a, b) => b.y - a.y);
    return [...new Set([byHeight[0], byHeight.at(-1)])].filter(Boolean);
  };
  const often = pages.length < 5 ? 2 : 3;
  pages.forEach(lines => edges(lines).forEach(l => seen.set(shape(l.text), (seen.get(shape(l.text)) || 0) + 1)));
  const out = [];
  pages.forEach((all, index) => {
    const edge = new Set(edges(all).filter(l => /^[\divxlc\s\-–—|]+$/i.test(l.text) || seen.get(shape(l.text)) >= often));
    const lines = all.filter(l => !edge.has(l));
    if (!lines.length) return;
    const gap = median(lines.slice(1).map((l, i) => lines[i].y - l.y).filter(g => g > 0));
    const right = Math.max(...lines.map(l => l.right));
    const left = median(lines.map(l => l.x));
    let block = [lines[0]];
    const blocks = [block];
    for (let i = 1; i < lines.length; i++) {
      const [a, b] = [lines[i - 1], lines[i]];
      const jump = a.y - b.y;
      const isNew = jump > gap * 1.45 || Math.abs(a.h - b.h) > Math.min(a.h, b.h) * 0.25
        || (/[.!?:]["”’)]*$/.test(a.text) && (a.right < right - (right - left) * 0.15 || (b.x > a.x + b.h * 0.7 && jump > 0)));
      if (isNew) blocks.push(block = []);
      block.push(b);
    }
    blocks.forEach((b, i) => {
      const text = joinLines(b.map(l => l.text));
      const last = out.at(-1);
      // 문장이 다음 쪽으로 이어지면 한 문단으로 붙입니다.
      if (i === 0 && last && !/[.!?:]["”’)]*$/.test(last.text) && /^[a-z]/.test(text)) last.text = joinLines([last.text, text]);
      else out.push({ text, ...(i === 0 ? { page: index + 1 } : {}) });
    });
  });
  return out.filter(p => p.text);
}
