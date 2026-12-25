import test from 'node:test';
import assert from 'node:assert/strict';
import {score,visible} from '../lib/mbti.js';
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
test('No premium entries are returned in either language',()=>{
 const m={vi:[Array(10).fill(1),Array(10).fill(2),[3]],en:[Array(10).fill(4),Array(10).fill(5),[6]]};
 for(let lang of ['vi','en'])assert.deepEqual(visible(m,false)[lang].map(p=>p.length),[3,3,0]);
 assert.deepEqual(visible(m,true),m)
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
test('Only a paid or manually released report reads the full private guide',async t=>{
 Object.assign(process.env,{SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'demo',SUPABASE_ANON_KEY:'demo'});
 let access={},reads=0;
 const preview=[Array(10).fill('one'),Array(10).fill('two'),['private']];
 t.mock.method(globalThis,'fetch',async url=>{
  if(String(url).includes('mbti_sessions?'))return Response.json([{profile:'Architect',...access}]);
  if(String(url).includes('guide-v1-Architect')){reads++;return Response.json([{material:{vi:'complete',en:'complete'}}])}
  return Response.json([{material:{vi:preview,en:preview}}])
 });
 const read=()=>mbti({method:'POST',headers:{'content-type':'application/json'},body:{action:'resume',token:'0'.repeat(64),unlocked:true,paid_at:true}},mock());
 const free=(await read()).d;
 assert.equal(free.unlocked,false);assert.equal(reads,0);assert.ok(!('guides' in free));assert.ok(!JSON.stringify(free).includes('private'));
 for(const kind of ['manual_at','paid_at']){
  access={[kind]:'ok'};
  const full=(await read()).d;assert.equal(full.unlocked,true);assert.equal(full.guides.vi,'complete');assert.equal(full.guides.en,'complete')
 }
 assert.equal(reads,2)
});
test('16 distinct portraits, bilingual titles and locked reading in both locales',()=>{
 const src=readFileSync(new URL('../mbti.js',import.meta.url),'utf8');
 const window={addEventListener(){}};window.parent=window;
 const ctx=vm.createContext({window,location:{hash:''},document:{getElementById:()=>({})}});
 vm.runInContext(src.slice(0,src.indexOf("document.addEventListener('click'")),ctx);
 const faces=new Set();
 for(const [code,profile] of Object.entries(types)){
  ctx.person=profile;
  for(const locale of ['vi','en']){
   ctx.locale=locale;
   for(const unlocked of [false,true]){
    ctx.access=unlocked;
    const page=vm.runInContext(`lang=locale;result={profile:person,unlocked:access,report:{vi:[[],[],[]],en:[[],[],[]]},guides:{vi:[[["A",["bài đọc"]]],[],[]],en:[[["A",["read more"]]],[],[]]}};report()`,ctx);
    assert.ok(page.includes(profile));assert.ok(!page.includes(code));
    assert.equal(page.includes('class="english"'),locale==='vi');
    assert.equal(page.includes('data-act="checkout"'),!unlocked);
    assert.equal(page.includes('bài đọc'),locale==='vi'&&unlocked);
    assert.equal(page.includes('read more'),locale==='en'&&unlocked);
    assert.equal((page.match(/<section>/g)||[]).length,3);
    assert.ok(page.includes('aria-pressed="true"'));
    faces.add(page.match(/style="left:[^"]+/)[0])
   }
  }
 }
 assert.equal(faces.size,16)
});
