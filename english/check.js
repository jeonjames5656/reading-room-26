// AI가 만든 문장 뼈대에 빠진 말이 없는지 검사합니다.
const tokens = text => [...text.toLowerCase().replace(/’/g, "'").matchAll(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu)]
  .map(m => ({ word: m[0], start: m.index, end: m.index + m[0].length }));

// 문장의 단어 가운데 어느 칸에도 없는 부분을 찾습니다. at은 그 부분이 들어갈 칸의 순서입니다.
export function missingParts(sentence, chunks) {
  const all = tokens(sentence);
  const owner = all.map(() => -1);
  chunks.forEach((chunk, c) => {
    for (const piece of chunk.text.split(/…|\.{3}/)) {
      const list = tokens(piece).map(t => t.word);
      if (!list.length) continue;
      const spot = all.findIndex((_, i) => list.every((w, k) => all[i + k]?.word === w && owner[i + k] < 0));
      if (spot >= 0) list.forEach((_, k) => { owner[spot + k] = c; });
      else for (const w of list) {
        const i = all.findIndex((t, n) => t.word === w && owner[n] < 0);
        if (i >= 0) owner[i] = c;
      }
    }
  });
  const out = [];
  for (let i = 0; i < all.length; i++) {
    if (owner[i] >= 0) continue;
    let end = i;
    while (end + 1 < all.length && owner[end + 1] < 0) end++;
    if (all.slice(i, end + 1).some(t => !/^(?:a|an|the)$/.test(t.word))) {
      out.push({ text: sentence.slice(all[i].start, all[end].end), at: i ? Math.max(...owner.slice(0, i)) + 1 : 0 });
    }
    i = end;
  }
  return out;
}

// 한국어로 옮기면 거의 사라지는 말은 길이를 잴 때 세지 않습니다.
const LIGHT = /^(?:an?|the|of|in|on|at|to|for|by|with|from|as|and|or|but|that|which|who|whom|whose|is|are|was|were|be|been|being|am|do|does|did|have|has|had|will|would|shall|should|may|might|can|could|must|it|its|this|these|those|there|he|she|they|we|you|i|his|her|their|our|your|my|him|them|us|me)$/;

// 영어 길이에 비해 한국어 뜻이 지나치게 짧거나 비어 있으면 빠진 말이 있다고 봅니다.
export function tooShort({ text, ko }) {
  const korean = (ko || '').replace(/[^\p{L}\p{N}]/gu, '');
  if (!/[가-힣]/.test(korean)) return true;
  const count = tokens(text).filter(t => !LIGHT.test(t.word)).length;
  return count >= 4 && korean.length / count < 2.5;
}

// 한 칸에 여러 절이 뭉쳐 있으면 안쪽 절의 뜻이 빠지기 쉬우므로 나누어 다시 풉니다.
export function needsWork(chunk) {
  const count = tokens(chunk.text).length;
  return tooShort(chunk) || count > 12
    || (count >= 8 && /\S[,;—]\s*(?:(?:in|of|to|for|by|with|from|on)\s+)?(?:who|whom|whose|which|where|when|that)\b/i.test(chunk.text));
}

export function piecesOk(text, pieces) {
  return Array.isArray(pieces) && pieces.length > 0
    && pieces.every(p => p && typeof p.text === 'string' && p.text.trim() && !tooShort(p)) && !missingParts(text, pieces).length;
}
