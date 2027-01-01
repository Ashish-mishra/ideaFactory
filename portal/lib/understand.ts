import { budgets, emptyBrief, type Brief } from '@/lib/intent';

/**
 * Turns "something for my dad who loves gardening, under 1000, by Friday" into a brief.
 * Plain word lists, run in the browser: nothing typed is sent anywhere to be read.
 * Earlier rules win, so put the more specific ones first.
 */
const P = 'unique-gifts-for-';
const who: [string, string][] = [
  [`${P}teacher`, 'teachers?|professor|tutor|madam|guru ?ji'],
  [`${P}newborn-baby`, 'new ?born|newborn baby|baby shower|infant|(?:new )?baby'],
  [`${P}grandparents`, 'grand ?(?:parents?|ma|pa|mother|father|mom|dad)s?|granny|nana ?ji|nani ?ji|dada ?ji|dadi ?ji|nana|nani|dada|dadi'],
  [`${P}parents`, 'parents?|(?:mother|father|mom|dad)[- ]in[- ]law|in[- ]laws|mother|father|mom|mum|mummy|mumma|maa|amma|dad|daddy|papa|appa|saas|sasur'],
  [`${P}wife`, 'wife|biwi|patni'],
  [`${P}girlfriend`, 'girl ?friend|gf|fiancee'],
  [`${P}kids`, 'kids?|child|children|toddler|sons?|daughters?|nephews?|nieces?|beta|beti|bachch?[ae]|little (?:boy|girl)|school ?(?:boy|girl)'],
  [`${P}him`, 'husband|boy ?friend|bf|fiance|brother|bhai|bhaiya|bro|uncle|chacha'],
  [`${P}her`, 'sister|didi|behe?n|aunt|aunty|auntie|mausi|chachi|bua'],
  // pronouns last: "my dad, for his birthday" is about a dad
  [`${P}him`, 'him|his|man|men|guy|male'],
  [`${P}her`, 'her|she|woman|women|lady|ladies|female'],
];
const occasions: [string, string][] = [
  ['unique-anniversary-gifts', '(?:wedding )?anniversary|saalgirah'],
  ['unique-gifts-for-birthday', 'birth ?day|b-?day|janam ?din|turning \\d+'],
  ['unique-wedding-gifts', 'wedding|marriage|shaadi|shadi|getting married|newly ?weds?|bride|groom'],
  ['unique-diwali-gifts', 'diwali|deepavali|deepawali'],
  ['unique-rakhi-gifts', 'rakhi|raksha ?bandhan'],
];
const likes: [string, string][] = [
  ['plants', 'plants?|garden(?:ing|er)?|flowers?|succulents?'],
  ['cooking', 'cook(?:ing|s)?|bak(?:ing|es?|er)|food(?:ie)?|kitchen|coffee|tea|chai|chef'],
  ['books', 'books?|read(?:ing|s|er)?|novels?|writ(?:ing|es?|er)|poetry|journal(?:ing)?'],
  ['music', 'music(?:al|ian)?|songs?|sing(?:ing|s|er)?|guitar|instruments?|bhajans?'],
  ['art', 'art(?:ist|s|y)?|craft(?:s|ing|y)?|paint(?:ing|s|er)?|draw(?:ing|s)?|sketch(?:ing|es)?|pottery|diy'],
  ['fitness', 'fitness|gym|yoga|running|runs|runner|workouts?|exercise|sports?'],
  ['travel', 'travel(?:l?ing|l?er|s)?|trips?|trek(?:king|s)?|hik(?:ing|es?)|road ?trips?'],
  ['tech', 'tech(?:nology|ie)?|gadgets?|electronics?|computers?|phones?'],
  ['fashion', 'fashion|clothes|style|jewell?ery|jewelry|accessories|sarees?'],
  ['spiritual', 'spiritual|pray(?:er|ing|s)?|puja|pooja|religious|temple|meditat(?:ion|es?|ing)'],
  ['learning', 'learn(?:ing|s)?|science|puzzles?|lego|toys?|games?|board ?games?|play(?:ing|s)?'],
  ['home', 'home ?decor|decor(?:ating|ation)?|interiors?|house ?warming|new home'],
];
/** Words that carry no search meaning, including people we have no guide for. */
const filler = new Set(('a an the and or but for from to of in on at by with is are was be am im i me my we our you your it its this that who whom whose which what when how ' +
  'he they them their someone somebody anyone something anything some any very really so too also just only not no dont doesnt ' +
  'gift gifts gifting present presents idea ideas surprise unique best good nice great cool perfect special cute thoughtful personalised personalized ' +
  'want wants need needs needed looking look find buy buying give giving get getting help please suggest show love loves loved like likes liked enjoy enjoys enjoying into fan interested ' +
  'under below within upto max maximum less than around about approx budget price rs inr rupees rupee cheap affordable between ' +
  'old year years yr yrs age aged day days week weeks month next last minute today tomorrow tonight urgent urgently asap soon quickly quick fast party coming up has have had ' +
  'friend friends best colleague coworker boss manager neighbour neighbor cousin couple person people family relative elderly young new boy boys girl girls').split(' '));

const word = (p: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${p})(?:'s)?(?![\\p{L}\\p{N}])`, 'gu');
const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export interface Understood { brief: Brief; rest: string[] }

export function understand(input: string): Understood {
  let s = ` ${input.toLowerCase().normalize('NFKC').replace(/[’‘]/g, "'").replace(/(\d),(?=\d)/g, '$1')} `;
  const brief: Brief = { ...emptyBrief, likes: [] };
  const take = (p: string) => { const re = word(p); const hit = re.test(s); re.lastIndex = 0; if (hit) s = s.replace(re, ' '); return hit; };

  // time, before numbers are read as money
  const inDays = s.match(/(?:in|within|next)\s+(\d{1,2})\s*days?/);
  if (inDays && Number(inDays[1]) <= 7) brief.when = 'week';
  if (take(`today|tonight|tomorrow|asap|urgent(?:ly)?|last[- ]minute|this week(?:end)?|(?:in|within) (?:a|one|1) week|by (?:this )?(?:${dayNames.join('|')})`)) brief.when = 'week';
  s = s.replace(/(?:in|within|next)?\s*\d{1,3}\s*(?:days?|weeks?|months?)(?![\p{L}])/gu, ' ');

  // a young child's age
  const age = s.match(/(\d{1,3})\s*[- ]?\s*(?:years?|yrs?|yr)[- ]*(?:old)?/);
  const months = /months?[- ]old/.test(input.toLowerCase());
  if (age) s = s.replace(age[0], ' ');

  // the highest amount named is the limit
  const amounts: number[] = [];
  const money = /(₹|rs\.?|inr|under|below|within|up ?to|max(?:imum)?|less than|around|about|budget(?: of| is)?|between|and|to|-)?\s*(\d+(?:\.\d+)?)\s*(k|thousand|rs|rupees?|inr|\/-|₹)?(?![\p{L}\p{N}])/gu;
  let between = false;
  s = s.replace(money, (all, before, n, after) => {
    if (before === 'between') between = true;
    const joined = before === 'and' || before === 'to' || before === '-';
    if (!after && (!before || (joined && !between && !amounts.length))) return all;
    amounts.push(Number(n) * (after === 'k' || after === 'thousand' ? 1000 : 1));
    return ' ';
  });
  const limit = Math.max(0, ...amounts);
  // round down to a step we have, so we never go over what they said
  if (limit) brief.budget = [...budgets].reverse().find(([v]) => Number(v) <= limit)?.[0] ?? budgets[0][0];

  for (const [slug, p] of occasions) if (take(p) && !brief.occasion) brief.occasion = slug;
  for (const [slug, p] of who) if (take(p) && !brief.for) brief.for = slug;
  if (months) brief.for = `${P}newborn-baby`;
  else if (age && brief.occasion !== 'unique-anniversary-gifts' && Number(age[1]) <= 12 && (!brief.for || /him|her$/.test(brief.for))) brief.for = `${P}kids`;
  for (const [id, p] of likes) if (take(p)) brief.likes.push(id);

  const rest = [...new Set(s.replace(/'s\b/g, '').replace(/'/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 2 && !/^\d+$/.test(w) && !filler.has(w)))].slice(0, 4);
  return { brief, rest };
}

/** Did we learn anything from it? */
export const gotSomething = (u: Understood) => !!(u.brief.for || u.brief.occasion || u.brief.budget || u.brief.when || u.brief.likes.length);
