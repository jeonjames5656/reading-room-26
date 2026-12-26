// 인터넷 연결이나 AI 없이 글자 모양만 보고 찾는 간단한 구문 힌트입니다. 틀릴 수 있어 "자동 추정"으로 표시합니다.
const PP = '(?:\\w+ed|been|done|gone|seen|made|known|given|taken|written|found|told|thought|come|become|had|said|left|lost|kept|brought)';
const RULES = [
  ['부정어 도치', /(?:^|[.;,—“"]\s*)((?:Never|Seldom|Rarely|Hardly|Scarcely|Little(?= (?:do|does|did)\b)|Nor|Not only|Not until|No sooner|Only (?:then|when|after|by|in))\b.{0,40}?\b(?:do|does|did|have|has|had|is|are|was|were|can|could|will|would|should|may|might)\b\s+\w+)/i, '부정어나 only가 앞에 나와 조동사가 주어보다 먼저 온 어순입니다. 주어를 먼저 찾아 평서문 순서로 읽으세요.'],
  ['if가 생략된 가정법', new RegExp(`(?:^|[,;]\\s*)((?:Had\\s+(?:\\w+\\s+){1,3}${PP}|Were\\s+(?:I|he|she|it|they|we|you|the \\w+)\\b|Should\\s+(?:I|he|she|it|they|we|you)\\s+\\w+)[^,?]*)[^?]*$`, 'i'), 'if를 빼고 Had·Were·Should를 앞으로 보낸 형태일 수 있습니다. "만약 ~라면"으로 읽으세요.'],
  ['가정법 과거완료', new RegExp(`\\b((?:would|could|might|should)(?:n't| not)? have ${PP})\\b`, 'i'), '실제로는 일어나지 않은 과거의 일이나 과거에 대한 추측·후회를 나타냅니다.'],
  ['강조 구문 또는 가주어', /\b(It (?:is|was) (?!so\b|such\b).{2,60}? (?:that|who)\b)/i, 'It을 "그것"으로 옮기기 전에 확인하세요. that 뒤가 진짜 주어이거나, It is와 that 사이를 강조하는 문장일 수 있습니다.'],
  ['가주어 it', /\b(It (?:is|was|seems|would be) (?!an? \w+ (?:day|time|place|way|book)\b)(?:\w+ ){1,3}(?:for .{1,30} )?to \w+)/i, 'It은 자리만 채우고 to부정사 이하가 진짜 주어일 수 있습니다.'],
  ['전치사 + 관계대명사', /\b((?:in|on|at|by|for|from|to|with|of|through|upon|under|about) (?:which|whom)\b)/i, 'which·whom이 앞의 어떤 명사를 가리키는지 찾고, 전치사를 그 명사에 붙여 읽으세요.'],
  ['계속적 관계절', /(,\s*(?:which|who|whose|whom)\b[^,.;]{0,40})/i, '콤마 뒤 관계사는 앞의 명사나 앞 문장 전체를 덧붙여 설명합니다. "그런데 그것은(그 사람은)"으로 이어 읽으세요.'],
  ['so ~ that 구문', /\b((?:so \w+|such .{2,30}?) that\b)/i, '"너무 ~해서 …하다"라는 결과의 뜻일 수 있습니다.'],
  ['상관 접속사', /\b(not only .{2,80}? but(?: also)?|not .{2,50}?,? but|neither .{2,60}? nor|either .{2,60}? or)\b/i, '짝을 이루는 두 부분을 먼저 묶으세요. not A but B는 "A가 아니라 B"입니다.'],
  ['the 비교급, the 비교급', /\b(the (?:more|less|\w+er)\b[^.;]{2,80}?, the (?:more|less|\w+er)\b)/i, '"~할수록 더 …하다"로 읽습니다.'],
  ['분사구문', new RegExp(`^((?:Having ${PP}|(?!(?:During|Nothing|Something|Everything|Anything|King|Spring|Morning|Evening|According|Being|Interesting|Amazing|Surprising|Following|Regarding|Concerning)\\b)[A-Z]\\w{2,}ing)\\b[^,.;]{0,80},\\s)`), '앞부분의 의미상 주어는 보통 콤마 뒤의 주어와 같습니다. 시간·이유·동시 동작 중 어떤 뜻인지 문맥으로 정하세요.'],
  ['what 명사절', /(?:^|\b(?:is|was|of|to|with|by|know|knew|see|understand|believe|say|said|do) )(what (?!(?:is|are|do|does|did|a|an)\b)\w+ \w+)/i, 'what은 "~하는 것"이라는 명사 덩어리를 만듭니다. 덩어리 전체가 주어인지 목적어인지 보세요.'],
];

export function localPoints(sentence) {
  const found = [];
  for (const [title, pattern, explain] of RULES) {
    const match = sentence.trim().match(pattern);
    if (match) found.push({ title, phrase: match[1].replace(/^[,\s]+|[,\s]+$/g, ''), explain });
    if (found.length === 3) break;
  }
  return found;
}
