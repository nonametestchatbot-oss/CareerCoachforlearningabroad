import test from 'node:test';
import assert from 'node:assert/strict';
import {score} from '../lib/mbti.js';
import {guideForReader} from '../lib/mbti-reading.js';
import webhook from '../api/sepay-webhook.js';
import handler from '../api/register.js';
const types={"INTJ":"Architect","INTP":"Logician","ENTJ":"Commander","ENTP":"Debater","INFJ":"Advocate","INFP":"Mediator","ENFJ":"Protagonist","ENFP":"Campaigner","ISTJ":"Logistician","ISFJ":"Defender","ESTJ":"Executive","ESFJ":"Consul","ISTP":"Virtuoso","ISFP":"Adventurer","ESTP":"Entrepreneur","ESFP":"Entertainer"};
const key=[0,1,1,2,2,3,3];
const pick=code=>Array.from({length:70},(_,i)=>'ESTJ'.includes(code[key[i%7]])?'A':'B');
test('All 16 mappings and each position on the answer sheet',()=>{
 for(const [code,name] of Object.entries(types))assert.equal(score(pick(code)).profile,name);
 for(let n=0;n<70;n++){
  const a=pick('ESTJ');a[n]='B';
  assert.deepEqual(score(a).scores.map(p=>p[1]),[0,1,2,3].map(g=>Number(g===key[n%7])));
 }
 assert.equal(score(['A']),null);assert.equal(score(Array(70).fill('C')),null);
 const tied=pick('ESTJ').fill('B',0,35);
 assert.deepEqual(score(tied).pending,[0,1,2,3]);
 assert.equal(score(tied,['B','B','A','A']).profile,'Architect')
});
function fixture(){
 const make=(locale,topic,n)=>Array.from({length:n},(_,i)=>Array(8).fill(locale+' '+topic+' '+i+' sample text.').join(' '));
 return Object.fromEntries(['vi','en'].map(l=>[l,[
  [['Introduction',make(l,'career',65)]],
  [['Introduction',make(l,'growth',30)]],
  [['Introduction',['private']],['Friendships  ·  1/2',['friends-only']],['Friendships  ·  2/2',['second']],['Romantic Relationships',['love-only']],['Parenthood',['parent-only']],['Final Words',['end-only']]]
 ]]));
}
test('Each preview returns the opening of both guides, with locked titles and benefits only',()=>{
 const source=fixture();
 for(const n of Object.values(types)){
  const free=guideForReader(n,source,false), full=guideForReader(n,source,true);
  for(const l of ['vi','en'])for(let i=0;i<3;i++){
   const text=chapters=>chapters.flatMap(c=>c[1]).join('\n');
   const original=text(source[l][i]),excerpt=text(free[l][i]);
   assert.equal(text(full[l][i]),original);
   assert.ok(original.startsWith(excerpt));
   assert.equal(free[l][i].length,full[l][i].length);
   if(i===2){assert.equal(excerpt,'');assert.equal(free[l][i].length,5)}
   else{
    const ratio=excerpt.split(/\s+/).length/original.split(/\s+/).length;
    assert.ok(ratio>.29&&ratio<=.30);
    assert.ok(excerpt.endsWith('.'));
   }
   for(const [heading,pages,benefit,state] of free[l][i]){
    assert.ok(heading&&benefit.length>20);
    if(state==='locked')assert.deepEqual(pages,[]);
   }
  }
 }
});
function mock(){return {setHeader(){},status(c){this.c=c;return this},json(d){this.d=d;return this}}}
test('Payment authentication, amount, direction, duplicates and unchanged booking route',async t=>{
 Object.assign(process.env,{SEPAY_API_KEY:'demo',SEPAY_OCB_VA:'test',APPS_SCRIPT_URL:'https://example.invalid',APPS_SCRIPT_SECRET:'demo',SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'demo',SUPABASE_ANON_KEY:'demo'});
 let updates=0,bookings=0;
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
 if(String(url).includes('example.invalid')){bookings++;return Response.json({ok:true})}
 if(opt.method==='PATCH')updates++;
 return Response.json([{paid_at:updates?'ok':null}])
 });
 const tx={id:88,gateway:'OCB',subAccount:'test',content:'BANK LC12345678 MBTI',code:'LC12345678',transferType:'in',transferAmount:1000000};
 const send=(vals={},auth='Apikey demo')=>webhook({method:'POST',headers:{authorization:auth},body:{...tx,...vals}},mock());
 assert.equal((await send({},'')).c,401);
 for(let vals of [{transferAmount:10000},{transferType:'out'},{subAccount:'other'},{id:null},{content:'LC12345678 MBTI LC22222222'}])await send(vals);
 assert.equal(updates,0);assert.equal(bookings,0);
 await send();await send();assert.equal(updates,1);
 await send({content:'LC12345678'});assert.equal(bookings,1);
 const request=body=>handler({method:'POST',headers:{'content-type':'application/json'},query:{product:'mbti'},body},mock());
 assert.equal((await request({action:'admin-list'})).c,403);
 assert.equal((await request({action:'start',email:'invalid'})).c,400);
 assert.equal((await request({action:'resume',unlocked:true})).c,401)
});
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {mbti} from '../lib/mbti.js';
test('Only a payment or manual grant releases the complete guide and practical tips',async t=>{
 Object.assign(process.env,{SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'demo',SUPABASE_ANON_KEY:'demo'});
 let access={},reads=0;
 const preview=[Array(10).fill('one'),Array(10).fill('two'),['private']];
 t.mock.method(globalThis,'fetch',async url=>{
  if(String(url).includes('mbti_sessions?'))return Response.json([{profile:'Architect',...access}]);
  if(String(url).includes('guide-v1-Architect')){reads++;return Response.json([{material:fixture()}])}
  return Response.json([{material:{vi:preview,en:preview}}])
 });
 const read=()=>mbti({method:'POST',headers:{'content-type':'application/json'},body:{action:'resume',token:'0'.repeat(64),unlocked:true,paid_at:true}},mock());
 const free=(await read()).d;
 assert.equal(free.unlocked,false);assert.equal(reads,1);assert.ok(!('guides' in free));assert.ok(!/private|friends-only|career 64|growth 29/.test(JSON.stringify(free)));
 assert.ok(free.preview.vi[0][0][1][0].includes('vi career 0'));
 for(const kind of ['manual_at','paid_at']){
  access={[kind]:'ok'};
  const full=(await read()).d;assert.equal(full.unlocked,true);
  for(const l of ['vi','en']){
   assert.ok(full.guides[l][0].at(-1)[1].at(-1).includes('career 64'));
   assert.deepEqual(full.guides[l][2][1][1],['friends-only','second']);
   assert.deepEqual(full.report[l],preview);
  }
 }
 assert.equal(reads,3)
});
test('16 distinct character pairs, bilingual titles and locked reading in both locales',()=>{
 const src=readFileSync(new URL('../mbti.js',import.meta.url),'utf8');
 const window={addEventListener(){}};window.parent=window;
 const ctx=vm.createContext({window,location:{hash:''},document:{getElementById:()=>({})}});
 vm.runInContext(src.slice(0,src.indexOf("document.addEventListener('click'")),ctx);
 const faces=new Set(), summaries=new Set();
 for(const [code,profile] of Object.entries(types)){
  ctx.person=profile;
  for(const locale of ['vi','en']){
   ctx.locale=locale;
   for(const unlocked of [false,true]){
    ctx.access=unlocked;
    const page=vm.runInContext(`lang=locale;result={profile:person,unlocked:access,report:{vi:[[],[],[]],en:[[],[],[]]},guides:{vi:[[["A",["bài đọc"]]],[],[]],en:[[["A",["read more"]]],[],[]]}};report()`,ctx);
    assert.ok(page.includes(profile));assert.ok(!page.includes(code));
    assert.equal(page.includes('class="english"'),locale==='vi');
    const summary=page.match(/<p class="profile-summary">([^<]+)<\/p>/)?.[1];
    assert.ok(summary?.length>75,profile);
    assert.equal(summary,vm.runInContext("introductions[person][locale==='vi'?0:1]",ctx));
    summaries.add(summary);
    assert.equal(page.includes('data-act="checkout"'),!unlocked);
    assert.equal(page.includes('bài đọc'),locale==='vi'&&unlocked);
    assert.equal(page.includes('read more'),locale==='en'&&unlocked);
    assert.equal((page.match(/<section>/g)||[]).length,3);
    assert.ok(page.includes('aria-pressed="true"'));
    const image=page.match(/<img src="(\/mbti-pairs\/[a-z]+\.jpg)"/);
    assert.ok(image,profile);
    assert.equal(image[1],'/mbti-pairs/'+profile.toLowerCase()+'.jpg');
    if(!faces.has(image[1])){
     const bytes=readFileSync(new URL('..'+image[1],import.meta.url));
     assert.equal(bytes.readUInt16BE(0),0xffd8);
    }
    faces.add(image[1]);
   }
  }
 }
 assert.equal(faces.size,16);
 assert.equal(summaries.size,32);
});

test('Submitting the last page shows the scored pair, title and introduction immediately',async()=>{
 const src=readFileSync(new URL('../mbti.js',import.meta.url),'utf8');
 const window={scrollTo(){}};window.parent=window;
 const app={focus(){}},error={scrollIntoView(){}};
 const document={getElementById:id=>({app,error})[id],body:{classList:{toggle(){}}},documentElement:{},querySelectorAll:()=>[]};
 const fetch=async(url,options)=>{
  const req=JSON.parse(options.body);
  assert.equal(req.action,'submit');
  const {profile}=score(req.answers,req.ties);
  return {ok:true,json:async()=>({profile,unlocked:false,report:{vi:[[],[],[]],en:[[],[],[]]}})};
 };
 const ctx=vm.createContext({window,location:{hash:''},document,fetch,clearInterval});
 vm.runInContext(src.slice(0,src.indexOf("document.addEventListener('click'")),ctx);
 for(const [code,profile] of Object.entries(types)){
  ctx.picks=pick(code);
  for(const locale of ['vi','en']){
   ctx.locale=locale;
   await vm.runInContext("lang=locale;view='quiz';page=9;answers=picks;run('next')",ctx);
   assert.equal(vm.runInContext('view',ctx),'report');
   assert.equal(document.documentElement.lang,locale);
   assert.ok(app.innerHTML.includes('/mbti-pairs/'+profile.toLowerCase()+'.jpg'));
   assert.ok(app.innerHTML.includes('<h1>'+vm.runInContext('profileTitle()',ctx)+'</h1>'));
   assert.ok(app.innerHTML.includes('class="profile-summary"'));
  }
 }
});

