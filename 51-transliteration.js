/* Search-only Hebrew/Aramaic phoneme index, based on Muse's two-stage design.
   Loose keys find candidates; weighted phonemes rank only those candidates.
   An unpointed spelling encodes possible readings, not one pronunciation. */
(function(root){
'use strict';
const H=/[א-ת]/, V=/^[aeiou]$/;
const FINALS={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'};
const HEB={'א':'ʔ','ב':'b','ג':'g','ד':'d','ה':'h','ו':'W','ז':'z','ח':'X','ט':'t','י':'y','כ':'k','ל':'l','מ':'m','נ':'n','ס':'s','ע':'ʕ','פ':'p','צ':'C','ק':'k','ר':'r','ש':'S','ת':'t'};
const POINT={'ְ':'e','ֱ':'e','ֲ':'a','ֳ':'o','ִ':'i','ֵ':'e','ֶ':'e','ַ':'a','ָ':'a','ֹ':'o','ֺ':'o','ֻ':'u','ׇ':'o'};
const QUOTES=/["'״׳’‘`ʼ]/g;
const ACR=/["'״׳’‘`ʼ]/;
const APOST=/[׳'’ʼ]/;
const PREFIX='והלבכמש';
const COMMON=new Set('a an the of by to in about for from with on what how is are book books meaning and or'.split(' '));
const AMBIGUOUS=new Set('chat case chicken recipes cooking pray prayer fear chair chairs charm share dream dreams faith hope love life work good god king kings law laws joy trust peace power books topic story stories children art music death health illness food money politics history help time truth values anger addiction electric electricity lights custom customs'.split(' '));
const HONORIFIC=new Set(['rav','rabbi','rebbe','admor','harav']);
const LIGHT=new Set(['ha','ve','va','le','li','la','be','bi','ba','shel','et','min']);
const HEB_COMMON=new Set(['של','את','עם','על','מן','אל','או','כל','גם','לא']);
const DIGRAPH={tsh:'J',tch:'J',dzh:'j',sch:'S',sh:'S',ch:'X',kh:'X',tz:'C',ts:'C',ph:'f',th:'t',zh:'Z',dj:'j',ng:'N',ck:'k',x:'ks'};
const VGROUP={ey:'e',ay:'a',oy:'o',ai:'ai',ei:'ei',oi:'o',ou:'o',oo:'u',ee:'i',ea:'e',au:'o'};
const LOOSE={S:'s',X:'k',C:'z',J:'k',Z:'z',N:'n',f:'p',v:'b',w:'b',W:'b',y:'',h:'',t:'s','ʔ':'','ʕ':'',j:'g'};
const fold=s=>Array.from(s,p=>V.test(p)?'':(LOOSE[p]??p)).join('').replace(/(.)\1+/g,'$1');
const spell=(opts)=>opts.map(([p])=>p);
const gap=[['',0],['a',.14],['e',.14],['i',.14],['o',.14],['u',.14]];
function slotsFor(raw){
 const letters=Array.from(raw.matchAll(/([א-ת])([\u0591-\u05c7]*)([׳'’ʼ]?)/gu));
 const pointed=letters.some(l=>Array.from(l[2]).some(m=>POINT[m]));
 const slots=[];
 for(let i=0;i<letters.length;i++){
  const [,rawChar,marks,quote]=letters[i],c=FINALS[rawChar]||rawChar;
  const final=i===letters.length-1,dagesh=marks.includes('ּ');
  const point=Array.from(marks).find(m=>POINT[m]);
  let cons=[[HEB[c],0]],vowel=point?[[POINT[point],0]]:null;
  if(c==='ש')cons=marks.includes('ׂ')?[['s',0]]:marks.includes('ׁ')?[['S',0]]:[['S',0],['s',.32]];
  if(c==='ב')cons=dagesh?[['b',0]]:pointed?[['v',0]]:[['b',0],['v',.10]];
  if(c==='כ')cons=dagesh?[['k',0]]:pointed?[['X',0]]:rawChar==='ך'?[['X',0],['k',.46]]:[['k',0],['X',.10]];
  if(c==='פ')cons=dagesh?[['p',0]]:pointed||rawChar==='ף'?[['f',0]]:[['p',0],['f',.10]];
  if(c==='ת'&&!dagesh&&i>0)cons.push(['s',final?.13:.35]);
  if(c==='א'||c==='ע')cons.push(['',.03]);
  if(c==='ה'&&final&&!dagesh)cons.push(['',.03]); // final mater; interior ה remains meaningful
  if(c==='ה'&&!final&&!pointed&&i>0)cons.push(['',.53]);
  if(c==='ו'){
   if(!point&&dagesh){cons=[['u',0]];vowel=null;}
   else if(point==='ֹ'||point==='ֺ'){cons=[['o',0]];vowel=null;}
   else if(!point&&!pointed)cons=[['W',(i===0||letters[i-1]?.[1]==='ו'||letters[i+1]?.[1]==='ו')?.08:.41],['o',.04],['u',.09],['',.58],['w',.52]];
  }
  if(c==='י'&&point==='ִ'&&i>0&&Array.from(letters[i-1][2]).some(m=>POINT[m]))cons.push(['',.10]);
  if(c==='י'&&!point&&i>0)cons=pointed?[['y',.10],['',.06],['i',.24]]:[['i',.08],['e',.11],['y',.14],['',.47]];
  if(i===0&&c==='י'&&!point&&!pointed)cons.push(['',.39]); // Yisrael / Israel
  if(quote&&APOST.test(quote)&&['ג','ז','צ'].includes(c))cons.unshift([{'ג':'j','ז':'Z','צ':'J'}[c],0]);
  if(point==='ָ')vowel.push(['o',.13]);
  if(point==='ְ')vowel.push(['',.08]);
  if(vowel&&final&&point==='ַ'&&('חע'.includes(c)||(c==='ה'&&dagesh))){slots.push(vowel,cons);continue;}
  slots.push(cons);
  if(vowel)slots.push(vowel);
  else if(!pointed&&!(c==='ו'&&dagesh))slots.push(gap);
 }
 return slots;
}
function coarse(slots){
 let keys=new Set(['']);
 for(const slot of slots){
  const values=new Set(spell(slot).map(fold));
  if(values.size===1&&values.has(''))continue;
  const out=new Set();
  for(const key of keys)for(const v of values)if(out.size<32)out.add(v&&key.endsWith(v)?key:key+v);
  keys=out;
 }
 return keys;
}
const tokenCache=new Map();
function compile(raw){
 if(tokenCache.has(raw))return tokenCache.get(raw);
 const bare=raw.replace(/[\p{Mn}]/gu,'').replace(QUOTES,'');
 const acronym=ACR.test(raw)&&!/^[גזצ][׳'’ʼ]$/.test(raw);
 const letters=raw.match(/[א-ת][\u0591-\u05c7]*[׳'’ʼ]?/gu)||[];
 const vars=[];
 function add(s,p){if(!s||s.length>100)return;const slots=slotsFor(s);vars.push({slots,keys:coarse(slots),p});}
 add(raw,0);
 if(letters.length>=4&&PREFIX.includes(letters[0][0])){
  const removed=letters.slice(1).join('');
  if(!HEB_COMMON.has(removed))add(removed,acronym?.16:.30);
  if(letters.length>=6&&PREFIX.includes(letters[1][0]))add(letters.slice(2).join(''),.52);
 }
 const t={raw,bare,vars,acronym,common:HEB_COMMON.has(bare)};
 if(tokenCache.size>=6000)tokenCache.clear();
 tokenCache.set(raw,t);return t;
}
function initialisms(tokens){
 // Written acronym tokens get full matching; generated initials are deliberately weak.
 if(tokens.length<3||tokens.length>5||tokens.some(t=>t.acronym))return [];
 const sig=tokens.map(t=>t.bare[0]).join('');
 return sig.length>=3?[compile(sig+'״')]:[];
}
function fields(s){
 const text=String(s||'').normalize('NFKD');
 const tokens=(text.match(/[א-ת][א-ת\u0591-\u05c7"'״׳’‘`ʼ]*/gu)||[]).slice(0,24).map(compile);
 const nums=(text.match(/[0-9]+/g)||[]);
 return {tokens,nums,initials:initialisms(tokens)};
}
function build(title,author){return {title:fields(title),author:fields(author)};}
function latin(raw){
 const text=raw.replace(QUOTES,'').replace(/oh(?=r)/g,'o'), out=[];
 for(let i=0;i<text.length;i++){
  const a=text[i],tri=text.slice(i,i+3),duo=text.slice(i,i+2);
  if(tri.length===3&&DIGRAPH[tri]){out.push(DIGRAPH[tri]);i+=2;continue;}
  if(duo.length===2&&DIGRAPH[duo]){out.push(DIGRAPH[duo]);i++;continue;}
  if(duo.length===2&&VGROUP[duo]){out.push(...VGROUP[duo]);i++;continue;}
  const p=a==='q'||a==='c'&& !/[iey]/.test(text[i+1]||'')?'k':a==='c'?'s':a;
  if(p==='x')out.push('k','s');else if((a!==text[i-1]||!out.length)&&a!=='\u02bf')out.push(p);
 }
 const sounds=out.join(''),key=fold(sounds),keys=[...new Set([key,fold(sounds.replace(/h/g,'X')),fold(sounds.replace(/^h|h$/g,'').replace(/h/g,'X'))])];
 return {out,key,keys,word:text};
}
const queryCache=new Map();
function prepare(query,partial){
 const q=String(query||'').normalize('NFKD').toLowerCase().replace(/\p{Mn}/gu,'').trim();
 const id=q+'|'+partial;if(queryCache.has(id))return queryCache.get(id);
 if(q.length<2||q.length>110||H.test(q)||!/^[a-z0-9\s"'’‘`ʼ.\-]+$/.test(q))return null;
 const list=q.match(/[a-z][a-z'’‘`ʼ]*|[0-9]+/g)||[];
 let words=list.filter(w=>/^[a-z]/.test(w));
 const authorIntent=words[0]==='by'||HONORIFIC.has(words[0]);
 if(words.length>1&&authorIntent)words=words.slice(1);
 if(words[0]==='or'&&words.length>1&&words.slice(1).every(w=>!COMMON.has(w)))words[0]='ohr';
 const nums=list.filter(w=>/^\d/.test(w));
 if(!words.length||words.length>9||words.some(w=>w.length>55)||words.some(w=>COMMON.has(w)))return null;
 if(words.length===1&&AMBIGUOUS.has(words[0]))return null;
 const raw=words.map(latin);
 if(raw.some(x=>!x.out.length))return null;
 const data={raw,nums,partial,authorIntent,pairs:new WeakMap()};
 if(queryCache.size>=48)queryCache.clear();queryCache.set(id,data);return data;
}
function confusable(a,b){
 if(a===b)return 0;
 if('Xkh'.includes(a)&&'Xkh'.includes(b))return a==='X'||b==='X'?.35:.70;
 if((a==='b'&&b==='v')||(a==='v'&&b==='b'))return .31;
 if(b==='W')return a==='v'?0:a==='w'?.13:a==='b'?.46:9;
 if((a==='w'&&b==='v')||(b==='w'&&a==='v'))return .31;
 if((a==='C'&&b==='z')||(a==='z'&&b==='C'))return .32;
 if((a==='f'&&b==='p')||(a==='p'&&b==='f'))return .46;
 if((a==='S'&&b==='s')||(a==='s'&&b==='S'))return .45;
 if(V.test(a)&&V.test(b))return .50;
 return 9;
}
function oneEdit(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)[a,b]=[b,a];
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(i===a.length)return b.length===a.length+1;
 if(a.length<b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function distance(query,slots,partial,fuzzy){
 const {out,key}=query,n=out.length,inf=30;
 let prev=new Float32Array(n+1),next=new Float32Array(n+1);
 prev.fill(inf);prev[0]=0;
 if(V.test(out[0]))prev[1]=.63;
 let prefix=inf;
 for(let s=0;s<slots.length;s++){
  next.fill(inf);
  for(const [phoneme,cost] of slots[s]){
   if(!phoneme){for(let j=0;j<=n;j++)next[j]=Math.min(next[j],prev[j]+cost);continue;}
   const vowel=V.test(phoneme);
   const drop=vowel?.72:(fuzzy?1.38:inf);
   for(let j=0;j<=n;j++){
    let x=prev[j]+cost+drop;
    if(j){
     const c=confusable(out[j-1],phoneme);
     x=Math.min(x,prev[j-1]+cost+(c===9&&fuzzy?1.16:c));
    }
    if(x<next[j])next[j]=x;
   }
  }
  for(let j=1;j<=n;j++){
   // Matres and rough spelling are not free. An unencoded vowel near another
   // vowel is less surprising than adding a consonant to the query.
   if(V.test(out[j-1]))next[j]=Math.min(next[j],next[j-1]+.63);
   else if(fuzzy)next[j]=Math.min(next[j],next[j-1]+1.38);
  }
  if(partial&&s+3<slots.length&&key.length>=2&&query.word.length>=4)prefix=Math.min(prefix,next[n]+.88);
  [prev,next]=[next,prev];
 }
 return Math.min(prev[n],prefix,n>2&&out[n-1]==='h'&&V.test(out[n-2])?prev[n-1]+.07:inf);
}
function distanceTo(data,q,target,partial,anchored){
 let memo=data.pairs.get(target); if(!memo){memo=new Map();data.pairs.set(target,memo);}
 const id=q.word+'|'+partial+'|'+anchored;
 if(memo.has(id))return memo.get(id);
 // Distinguish, for example, רשי (Rashi) from ראש (Rosh). Silent h is
 // allowed; an unmarked final i is not a normal Hebrew spelling.
 if(target.acronym&&q.out.includes('b')&&!target.bare.includes('ב')){memo.set(id,null);return null;}
 if(!partial&&q.out.at(-1)==='i'&&!/[יהאעו]$/.test(target.bare)&&!target.raw?.includes('ִ')){memo.set(id,null);return null;}
 let best=30;
 for(const {slots,keys,p} of target.vars){
  const [relaxed]=q.keys;
  let potential=q.keys.some(k=>keys.has(k));
  if(!potential&&partial&&q.word.length>=4)potential=[...keys].some(k=>q.keys.some(r=>r.length>=2&&k.startsWith(r)&&k.length>r.length));
  // Only use one-edit candidate retrieval on long, multi-word searches.
  const fuzzy=!potential&&anchored&&!target.acronym&&relaxed.length>=4&&q.word.length>=6&&[...keys].some(k=>k[0]===relaxed[0]&&oneEdit(k,relaxed));
  if(!potential&&!fuzzy)continue;
  best=Math.min(best,distance(q,slots,partial,fuzzy)+p+(fuzzy?.22:0));
 }
 // Weak one-consonant classes (יד, ים, אש) need vowels or another solid word.
 // Written acronyms survive the stricter short-query rules.
 if(q.key.length<2){
  if(!q.key.length||(!anchored&&q.word.length<3)||(!anchored&&!target.acronym&&target.bare.length<2))best=30;
  else if(!anchored&&best>.55)best=30;
  else best+=anchored?.12:.29;
 }
 const max=q.key.length<2?1.15:Math.min(2.15,(anchored||partial?.76:.56)+q.out.length*.14);
 const result=best>max?null:best;memo.set(id,result);return result;
}
function align(data,queries,tokens){
 if(!tokens.length||queries.length>tokens.length)return null;
 const hard=queries.some(q=>q.key.length>=2);
 const rows=queries.map((q,i)=>tokens.map(t=>distanceTo(data,q,t,data.partial&&i===queries.length-1,queries.length>1&&hard)));
 if(rows.some(row=>row.every(x=>x===null)))return null;
 let ordered=rows[0].map((c,j)=>c===null?30:c+.017*j);
 for(let i=1;i<rows.length;i++){
  const prev=ordered;
  ordered=rows[i].map((c,j)=>c===null?30:c+Math.min(30,...prev.slice(0,j).map((p,k)=>p+.12*(j-k-1))));
 }
 let cost=Math.min(...ordered);
 // Allow reversed title order at a penalty; cap search work.
 if(queries.length>=2&&queries.length<=4){
  let tries=0;
  const visit=(i,used,sum)=>{if(tries++>90||sum+.47>=cost)return;if(i===rows.length){cost=sum+.47;return;}
   for(let j=0;j<tokens.length;j++)if(!(used&(1<<j))&&rows[i][j]!==null)visit(i+1,used|(1<<j),sum+rows[i][j]);};
  visit(0,0,0);
 }
 return cost>=30?null:cost;
}
const joinedCache=new WeakMap();
function joined(tokens){
 if(joinedCache.has(tokens))return joinedCache.get(tokens);
 const out=[];
 for(let j=0;j<tokens.length;j++)for(let len=2;len<=3&&j+len<=tokens.length;len++){
  const part=tokens.slice(j,j+len);
  out.push({vars:[{slots:part.flatMap(t=>t.vars[0].slots),keys:coarse(part.flatMap(t=>t.vars[0].slots)),p:.16}],bare:part.map(t=>t.bare).join(''),acronym:false});
 }
 joinedCache.set(tokens,out);return out;
}
function fieldScore(data,field,author){
 const {tokens,initials,nums}=field;
 if(!tokens?.length||data.nums.some(n=>!nums.includes(n)))return 0;
 const queries=data.raw;
 let result=0;
 function record(c,used,penalty=0){if(c===null)return;const norm=Math.sqrt(used);result=Math.max(result,Math.min(.99,.95-(c/norm)*.17-penalty-(author&&!data.authorIntent?.09:!author&&data.authorIntent?.08:0)-Math.min(.095,Math.max(0,tokens.length-used)*.018)));}
 record(align(data,queries,tokens),queries.length);
 if(queries.length>=2){
  // Attached articles may be typed as a separate word, e.g. ha Ritva.
  for(let i=0;i<queries.length-1;i++)if(LIGHT.has(queries[i].word)&&queries[i].word!=='shel'){
   const q=latin(queries[i].word+queries[i+1].word),joinedQuery=[...queries.slice(0,i),q,...queries.slice(i+2)];
   record(align(data,joinedQuery,tokens),joinedQuery.length,.025);break;
  }
  const reduced=queries.filter(q=>!LIGHT.has(q.word));
  if(reduced.length&&!data.partial&&reduced.length<queries.length&&reduced.some(q=>q.key.length>=3))record(align(data,reduced,tokens),reduced.length,.09);
 }
 if(queries.length===1&&!data.partial){
  const q=queries[0];
  if(q.key.length>=4||(q.word.length>=8&&q.key.length>=3))for(const target of joined(tokens))record(distanceTo(data,q,target,false,false),2,.035);
  if(!result&&q.key.length>=3)for(const target of initials)record(distanceTo(data,q,target,false,false),3,.22);
 }
 return result;
}
function calculate(query,doc,partial=false){
 return calculatePrepared(prepare(query,partial),doc);
}
function calculatePrepared(data,doc){
 if(!data||!doc?.title)return 0;
 const score=Math.max(fieldScore(data,doc.title,false),fieldScore(data,doc.author,true));
 return score>=(data.partial?.53:.55)?score:0;
}
function makeSuggester(query){
 const full=prepare(query,false),partial=prepare(query,true);
 if(!full&&!partial)return null;
 return doc=>Math.max(calculatePrepared(full,doc),calculatePrepared(partial,doc)-.07,0);
}
function evidence(query,doc){return calculate(query,doc);}
function suggest(query,doc){return Math.max(calculate(query,doc),calculate(query,doc,true)-.07,0);}
function unconfident(title,author){
 const doc=build(title,author),all=[...doc.title.tokens,...doc.author.tokens];
 const weak=all.filter(t=>!t.common&&t.bare.length>=2&&t.vars.every(v=>[...v.keys].every(k=>k.length<2)));
 return weak.length?{reason:'short_or_vowel_dominant',words:weak.map(t=>t.bare)}:null;
}
root.KioskTransliteration={build,evidence,suggest,makeSuggester,unconfident,version:'v3-phonemes'};
})(typeof window==='undefined'?globalThis:window);
