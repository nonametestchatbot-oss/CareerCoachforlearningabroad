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
  if(String(url).includes('mbti_sessions?'))return Response.json([{profile:'Architect',completed_at:new Date().toISOString(),...access}]);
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
 vm.runInContext(readFileSync(new URL('../mbti-format.js',import.meta.url),'utf8'),ctx);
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
    assert.ok(page.includes('<h1>'+profile+(locale==='vi'?'s':'')+'</h1>'));
    assert.doesNotMatch(page,/data-act="open"|download|print/i);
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
 vm.runInContext(readFileSync(new URL('../mbti-format.js',import.meta.url),'utf8'),ctx);
 vm.runInContext(src.slice(0,src.indexOf("document.addEventListener('click'")),ctx);
 for(const [code,profile] of Object.entries(types)){
  ctx.picks=pick(code);
  for(const locale of ['vi','en']){
   ctx.locale=locale;
   await vm.runInContext("token='a'.repeat(64);lang=locale;view='quiz';page=9;answers=picks;run('next')",ctx);
   assert.equal(vm.runInContext('view',ctx),'report');
   assert.equal(document.documentElement.lang,locale);
   assert.ok(app.innerHTML.includes('/mbti-pairs/'+profile.toLowerCase()+'.jpg'));
   assert.ok(app.innerHTML.includes('<h1>'+vm.runInContext('profileTitle()',ctx)+'</h1>'));
   assert.ok(app.innerHTML.includes('class="profile-summary"'));
  }
 }
});


import {englishNames} from '../lib/mbti-reading.js';
import {expiresAt} from '../lib/mbti.js';
test('List hierarchy survives page breaks and labels are escaped',()=>{
 const context=vm.createContext({esc:s=>s.replaceAll('<','&lt;')});
 vm.runInContext(readFileSync(new URL('../mbti-format.js',import.meta.url),'utf8'),context);
 const html=context.chapterHTML(['• Adaptable. Try it.\nNext:\nDefending a thesis','<img>\n• Ready. Go.'],['bcs','sb']);
 assert.match(html,/<strong>Adaptable\.<\/strong> Try it\. Next:<ul class="subpoints"><li>Defending a thesis<\/li><li>&lt;img><\/li><\/ul><\/li>/);
 assert.doesNotMatch(html,/<img>|<h4>/);
 assert.equal(englishNames('Campaigner','Những người thuộc nhóm "Người vận động" và Người truyền cảm hứng'),'Campaigners và Campaigners');
 assert.equal(englishNames('Defender','Bảo vệ luận án'),'Bảo vệ luận án');
});
const callMbti=(action,values={},admin=false)=>mbti({method:'POST',headers:{'content-type':'application/json',authorization:admin?'Bearer simulated':''},body:{action,token:'1'.repeat(64),...values}},mock());
function testConfig(){
 Object.assign(process.env,{SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'demo',SUPABASE_ANON_KEY:'demo',ADMIN_EMAILS:'admin@example.invalid'});
}
test('Fixed 28 days for every reader action, independent admin downloads',async t=>{
 testConfig();
 const now=Date.now(),id='1'.repeat(36);
 const row={id,profile:'Architect',created_at:new Date(now-40*86400000).toISOString(),completed_at:new Date(now-28*86400000).toISOString(),paid_at:new Date(now).toISOString()};
 assert.equal(expiresAt(row),now);
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url.includes('/auth/v1/user'))return Response.json({email:process.env.ADMIN_EMAILS});
  if(url.includes('mbti_sessions?'))return Response.json([row]);
  if(url.includes('guide-v1-Architect'))return Response.json([{material:fixture()}]);
  return Response.json([{material:{vi:[['tips'],[],[]],en:[[],[],[]]}}]);
 });
 for(const paid_at of [null,'paid']){
  row.paid_at=paid_at;
  for(const a of ['poll','submit','checkout','redeem','resume'])assert.equal((await callMbti(a)).c,410);
 }
 assert.equal((await callMbti('admin-download',{id})).c,403);
 assert.equal((await callMbti('admin-download',{id},true)).d.sections[2][1][1][0],'friends-only');
 row.completed_at=new Date(now-27*86400000).toISOString();row.paid_at=null;row.order_code='LC12345678';
 assert.equal((await callMbti('resume')).d.awaitingPayment,true);
 row.paid_at='paid';
 assert.equal((await callMbti('poll')).d.unlocked,true);
});
test('Invitations require an admin, deliver a single email and store the digest only',async t=>{
 testConfig();
 Object.assign(process.env,{GIFT_APPS_SCRIPT_URL:'https://script.invalid',GIFT_AUTOMATION_SECRET:'test'});
 const store=new Map([['GIFT_AUTOMATION_SECRET','test']]),messages=[];
 const ctx=vm.createContext({
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>store.get(k),setProperty:(k,v)=>store.set(k,v)})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
  Session:{getEffectiveUser:()=>({getEmail:()=>vm.runInContext('GIFT_SENDER_EMAIL',ctx)})},
  MailApp:{sendEmail:x=>messages.push(x)},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})}
 });
 vm.runInContext(readFileSync(new URL('../gift-automation/Code.gs',import.meta.url),'utf8'),ctx);
 let row,request;
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  if(url.includes('/auth/v1/user'))return Response.json({email:process.env.ADMIN_EMAILS});
  if(url.includes('mbti_invites?')){row=JSON.parse(opt.body);return Response.json([{id:'1'.repeat(36)}])}
  request={postData:{contents:opt.body}};
  return Response.json(ctx.doPost(request));
 });
 const email='reader@example.invalid';
 assert.equal((await callMbti('admin-invite',{email})).c,403);
 assert.equal((await callMbti('admin-invite',{email:'bad;x@example.invalid'},true)).c,400);
 assert.deepEqual((await callMbti('admin-invite',{email},true)).d,{sent:true});
 assert.equal(ctx.doPost(request).ok,true);
 assert.equal(messages.length,1);assert.equal(messages[0].to,email);
 const code=JSON.parse(request.postData.contents).accessCode;
 assert.ok(messages[0].body.includes(code));assert.match(messages[0].body,/\/mbti.*28 ngày/s);
 assert.ok(!JSON.stringify(row).includes(code));assert.equal(row.key_hash.length,64);
 delete process.env.GIFT_APPS_SCRIPT_URL;
 const fallback=await callMbti('admin-invite',{email},true);
 assert.equal(fallback.d.sent,false);assert.equal(fallback.d.code.length,24);
});

import {assignChapters,readerText} from '../lib/mbti-reading.js';
import {starts} from '../lib/mbti-boundaries.js';
import {layout} from '../lib/mbti-layout.js';
test('Chapter cuts preserve story endings, lists, translated sentences and source order',()=>{
 const en=[['Opening.\nA story starts.','hp'],['The story ends.\nA new subject.\n• An example.','ppb']];
 const vi=[['Mở đầu.\nChuyện bắt đầu.','hp'],['Chuyện kết thúc. Chủ đề mới.\n• Ví dụ.','pb']];
 const marks=[['intro',0,0,0],['learn',1,1,0,1]];
 assert.deepEqual(assignChapters(en,marks,'en')[0][1][1],['The story ends.','p']);
 assert.deepEqual(assignChapters(en,marks,'en')[1][1][0],['A new subject.\n• An example.','pb']);
 assert.deepEqual(assignChapters(vi,marks,'vi')[0][1][1],['Chuyện kết thúc.','p']);
 assert.deepEqual(assignChapters(vi,marks,'vi')[1][1][0],['Chủ đề mới.\n• Ví dụ.','pb']);
 const item=assignChapters([['• Work (example) New title','b']],[['skills',0,0,0],['strain',0,0,0,-1]],'en');
 assert.deepEqual(item[0][1][0],['• Work (example)','b']);
 assert.deepEqual(item[1][1][0],['New title','h']);
});
test('Every source position is covered once in all 16 bilingual guides',()=>{
 assert.equal(Object.keys(starts).length,16);
 for(const [profile,sections] of Object.entries(starts)){
  assert.equal(sections.length,3);
  for(const [i,marks] of sections.entries()){
   assert.equal(new Set(marks.map(m=>m[0])).size,marks.length);
   for(const lang of ['en','vi']){
    const pages=layout[profile][i].split(' ').map((rule,j)=>{
     const [en,vi]=rule.split('/'),roles=(lang==='vi'&&vi||en).split(':')[0];
     return [Array.from(roles,(_,k)=>j+'-'+k+' first (item) A. B. C. D. E. F.').join('\n'),roles];
    });
    const groups=assignChapters(pages,marks,lang);
    assert.ok(groups.every(([,parts])=>parts.length));
    const expected=pages.flatMap(([page,roles])=>page.split('\n').filter((_,k)=>roles[k]!=='x')).join(' ');
    assert.equal(groups.flatMap(([,items])=>items.map(([t])=>t)).join(' ').replaceAll('\n',' '),expected);
   }
  }
 }
 assert.deepEqual(starts.Campaigner[0].find(x=>x[0]==='learn'),['learn',8,1,1]);
 assert.deepEqual(starts.Campaigner[0].find(x=>x[0]==='school'),['school',13,4,3]);
});
test('Exclude publication notices in both languages without dropping ordinary relationship examples',()=>{
 for(const text of ['NerIs','ＮＥＲＩＳ','© 2025','Bản quyền','Copyright notice','All rights reserved','Quyền tác giả','16Personalities'])assert.equal(readerText(text),'');
 for(const text of ['Your partner is listening.',"A driver’s license.",'Trí tuệ cảm xúc.'])assert.equal(readerText(text),text);
});

test('English edits stay in their own chapters and respect the preview budget',()=>{
 const source=fixture();
 const original=guideForReader('Architect',source,true);
 const paragraphs=Array(40).fill('Learn a new skill today.').join('\n');
 source.englishEdition=[{intro:'#A plan\n'+paragraphs+'\nPrivate ending.'},{growth:'#Try it\n'+paragraphs},{bonds:'#Together\n• A habit. Share time.\n◦ Listen.'}];
 const full=guideForReader('Architect',source,true);
 const free=guideForReader('Architect',source,false);
 assert.deepEqual(full.vi,original.vi);
 assert.deepEqual(full.en[2].slice(1),original.en[2].slice(1));
 assert.deepEqual(full.en[2][0][1],['Together\n• A habit. Share time.\n◦ Listen.']);
 assert.deepEqual(full.en[2][0][4],['hbs']);
 assert.equal(full.en[0][0][1][0],'A plan\n'+paragraphs+'\nPrivate ending.');
 assert.ok(full.en[1][0][1][0].startsWith('Try it\n'));
 assert.ok(free.en[2].every(c=>c[1].length===0));
 for(const i of [0,1]){
  const partial=free.en[i][0][1][0];
  assert.ok(full.en[i][0][1][0].startsWith(partial));
  assert.equal(partial.match(/today\./g).length,11);
  assert.equal(free.en[i][0][4][0],'h'+'p'.repeat(11));
 }
 assert.doesNotMatch(JSON.stringify(free),/Private ending|Share time|Learn a new skill today\.\s*Private/);
});
