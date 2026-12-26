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

// 위키낱말사전에 빠진 기본 단어를 직접 채운 것입니다.
const EXTRA = Object.fromEntries(`attention|명사|주의, 주목; 관심; 돌봄
grace|명사|은혜, 은총; 우아함; 식사 기도
whereas|접속사|~인 반면에; (법률 문서) ~이므로
no|한정사·부사|하나도 ~ 없는, 어떤 ~도 아닌; 아니요
yes|부사|네, 예; 맞다
onto|전치사|~ 위로, ~ 쪽으로
versus|전치사|~ 대(對); ~와 대비하여
student|명사|학생; 연구하는 사람
jesus|이름|예수
christ|이름|그리스도
christian|명사·형용사|그리스도인; 기독교의
christianity|명사|기독교
bible|명사|성경; (어떤 분야의) 권위 있는 책
sanctification|명사|성화(聖化), 거룩하게 함
crucifixion|명사|십자가형; (the Crucifixion) 그리스도의 십자가 죽음
sermon|명사|설교; 훈계
parish|명사|교구; 지역 교회 공동체
ministry|명사|사역, 목회, 성직; (정부의) 부, 부처
thesis|명사|논지, 주장; 학위 논문
derive|동사|~에서 얻다, 끌어내다; (from) ~에서 유래하다
much|한정사·부사|많은 (양의); 훨씬, 매우
bad|형용사|나쁜; 상한; 심한; 서투른`.split('\n').map(row => { const [w, pos, gloss] = row.split('|'); return [w, ['', [[pos, gloss.split('; ')]]]]; }));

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
    if (Object.hasOwn(EXTRA, base)) return { key: base, ipa: '', groups: EXTRA[base][1], own: true };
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
      others: others.join('\n'), source: found.own ? '' : '위키낱말사전' };
  }
  return null;
}
