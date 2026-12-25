// 한국어 위키낱말사전 자료(dict 폴더)에서 뜻을 찾습니다. 변화형은 원형으로 되돌려 찾습니다.
const IRREGULAR = Object.fromEntries(`be:am,is,are,was,were,been,being have:has,had,having do:does,did,done go:goes,went,gone see:saw,seen say:said make:made
take:took,taken come:came know:knew,known get:got,gotten give:gave,given find:found think:thought tell:told become:became leave:left feel:felt bring:brought
begin:began,begun keep:kept hold:held write:wrote,written stand:stood hear:heard mean:meant meet:met run:ran pay:paid sit:sat speak:spoke,spoken lie:lay,lain,lying
lead:led grow:grew,grown lose:lost fall:fell,fallen send:sent build:built understand:understood draw:drew,drawn break:broke,broken spend:spent rise:rose,risen
drive:drove,driven buy:bought wear:wore,worn choose:chose,chosen seek:sought throw:threw,thrown catch:caught deal:dealt win:won forget:forgot,forgotten sleep:slept
sell:sold teach:taught fight:fought eat:ate,eaten sing:sang,sung fly:flew,flown shake:shook,shaken arise:arose,arisen bear:bore,borne,born beat:beaten bind:bound
bite:bit,bitten blow:blew,blown drink:drank,drunk forgive:forgave,forgiven freeze:froze,frozen hang:hung hide:hid,hidden lay:laid ride:rode,ridden ring:rang,rung
shine:shone shoot:shot show:shown sink:sank,sunk slide:slid spring:sprang,sprung steal:stole,stolen strike:struck,stricken swear:swore,sworn sweep:swept
swim:swam,swum swing:swung tear:tore,torn wake:woke,woken weep:wept wind:wound bend:bent lend:lent creep:crept flee:fled forbid:forbade,forbidden dig:dug
feed:fed breed:bred bleed:bled cling:clung stick:stuck sting:stung withdraw:withdrew,withdrawn undertake:undertook,undertaken overcome:overcame slay:slew,slain
tread:trod,trodden weave:wove,woven strive:strove,striven die:dying tie:tying man:men woman:women child:children person:people foot:feet tooth:teeth mouse:mice
goose:geese good:better,best bad:worse,worst far:farther,further,farthest little:less,least many:more,most i:me,my,mine he:him,his she:her,hers they:them,their,theirs
we:us,our,ours you:your,yours who:whom,whose this:these that:those crisis:crises phenomenon:phenomena`
  .split(/\s+/).flatMap(row => { const [base, forms] = row.split(':'); return forms.split(',').map(f => [f, base]); }));

export function baseForms(word) {
  const w = word.toLowerCase().replace(/’/g, "'");
  const out = [w];
  const add = (...list) => list.forEach(x => x.length > 1 && !out.includes(x) && out.push(x));
  if (Object.hasOwn(IRREGULAR, w)) add(IRREGULAR[w]);
  const s = w.replace(/'s$|'$/, '');
  add(s);
  const undouble = stem => /([b-df-hj-np-tv-z])\1$/.test(stem) ? [stem.slice(0, -1)] : [];
  const verb = stem => add(...undouble(stem), stem + 'e', stem);
  if (/ies$/.test(s)) add(s.slice(0, -3) + 'y');
  if (/ves$/.test(s)) add(s.slice(0, -3) + 'f', s.slice(0, -3) + 'fe');
  if (/(?:s|x|z|ch|sh|o)es$/.test(s)) add(s.slice(0, -2));
  if (/[^s]s$/.test(s)) add(s.slice(0, -1));
  if (/ied$/.test(s)) add(s.slice(0, -3) + 'y');
  else if (/ed$/.test(s) && s.length > 4) verb(s.slice(0, -2));
  if (/ing$/.test(s) && s.length > 5) verb(s.slice(0, -3));
  if (/i(?:er|est)$/.test(s)) add(s.replace(/i(?:er|est)$/, 'y'));
  else if (/(?:er|est)$/.test(s) && s.length > 4) verb(s.replace(/(?:er|est)$/, ''));
  if (/ily$/.test(s)) add(s.slice(0, -3) + 'y');
  else if (/ly$/.test(s) && s.length > 4) add(s.slice(0, -2), s.slice(0, -1) + 'e');
  return out;
}

const files = new Map();
function file(letter) {
  if (!files.has(letter)) {
    const job = fetch(new URL(`./dict/${letter}.json`, import.meta.url)).then(r => {
      if (!r.ok) throw new Error('request_failed');
      return r.json();
    });
    job.catch(() => files.delete(letter));
    files.set(letter, job);
  }
  return files.get(letter);
}

export async function koreanMeaning(word) {
  const line = ([pos, senses]) => (pos ? `[${pos}] ` : '') + senses.join('; ');
  const entry = async base => {
    const data = await file(/^[a-z]/.test(base) ? base[0] : '0');
    // April 같은 고유명사는 본문에서도 대문자로 시작할 때만 찾습니다.
    const keys = /^[A-Z]/.test(word) ? [base, base[0].toUpperCase() + base.slice(1)] : [base];
    const key = keys.find(k => Object.hasOwn(data, k));
    return key && { key, ipa: data[key][0], groups: data[key][1] };
  };
  const bases = baseForms(word);
  for (const base of bases) {
    const found = await entry(base);
    if (!found) continue;
    const others = found.groups.slice(1).map(line);
    // left, saw, found처럼 그 자체로도 단어이면서 다른 단어의 변화형이면 둘 다 보여 줍니다.
    const root = base === bases[0] && Object.hasOwn(IRREGULAR, base) && await entry(IRREGULAR[base]);
    if (root) others.unshift(`${root.key}의 변화형: ${line(root.groups[0])}`);
    return { lemma: found.key, pos: '', ipa: found.ipa && `/${found.ipa}/`, meaning: line(found.groups[0]),
      others: others.join('\n'), source: '위키낱말사전' };
  }
  return null;
}
