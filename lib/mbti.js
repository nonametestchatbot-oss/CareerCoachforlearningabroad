import {randomBytes,randomInt,createHash} from 'node:crypto';
import {normalizeEmail,requireAdmin,supabaseTable as db,supabaseRpc} from './supabase.js';
import {findLeadByIdentity,upsertLead,addLeadActivity} from './crm.js';
import {guideForReader,englishNames,readerText} from './mbti-reading.js';

const names={"INTJ":"Architect","INTP":"Logician","ENTJ":"Commander","ENTP":"Debater","INFJ":"Advocate","INFP":"Mediator","ENFJ":"Protagonist","ENFP":"Campaigner","ISTJ":"Logistician","ISFJ":"Defender","ESTJ":"Executive","ESFJ":"Consul","ISTP":"Virtuoso","ISFP":"Adventurer","ESTP":"Entrepreneur","ESFP":"Entertainer"};
const axes=['EI','SN','TF','JP'];
const groups=[0,1,1,2,2,3,3];
const price=1000000;
const hash=s=>createHash('sha256').update(s).digest('hex');
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const emailOK=s=>s.length<=254 && /^[^\s@,;<>()"\\]+@[^\s@,;<>()"\\]+\.[^\s@,;<>()"\\]+$/.test(s);
const opts=(body,method='POST')=>({method,headers:{Prefer:'return=representation'},body:JSON.stringify(body)});
const one=async(path,options)=>(await db(path,options))?.[0];
const now=()=>new Date().toISOString();
export function score(answers,ties={}){
 if(!Array.isArray(answers)||answers.length!==70||Array.from(answers).some(x=>x!=='A'&&x!=='B'))return null;
 const scores=axes.map(()=>[0,0]);
 answers.forEach((x,i)=>scores[groups[i%7]][x==='A'?0:1]++);
 const pending=[];
 const code=scores.map(([a,b],i)=>{
  if(a===b&&!['A','B'].includes(ties?.[i]))pending.push(i);
  return axes[i][a>b||a===b&&ties?.[i]==='A'?0:1];
 }).join('');
 return {scores,pending,profile:pending.length?null:names[code]};
}
async function content(name){
 const row=await one('mbti_content?select=material&slug=eq.'+encodeURIComponent(name));
 if(!row)throw Error('material');
 return row.material;
}
export function expiresAt(row){
 const stamp=Date.parse(row.completed_at||row.created_at);
 return Number.isFinite(stamp)?stamp+28*86400000:0;
}
async function mailInvite(email,requestId,accessCode){
 const url=process.env.GIFT_APPS_SCRIPT_URL?.trim(),secret=process.env.GIFT_AUTOMATION_SECRET?.trim();
 if(!url||!secret||!requestId)return false;
 try{
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action:'sendMbtiAccess',secret,email,requestId,accessCode}),signal:AbortSignal.timeout(15000)});
  const data=await response.json();
  return response.ok&&data.ok===true&&data.mbti===true;
 }catch{return false}
}
async function tips(profile){
 const report=await content(profile);
 return Object.fromEntries(['vi','en'].map(lang=>[lang,report[lang].map(part=>part.map(text=>{
  const clean=text.split('\n').map(readerText).filter(Boolean).join('\n');
  return lang==='vi'?englishNames(profile,clean):clean;
 }))]));
}
async function admin(req,res,b){
 let user;
 try{user=await requireAdmin(req)}catch{return res.status(403).json({error:'admin'})}
 const email=normalizeEmail(b.email);
 const bad=()=>res.status(400).json({error:'invalid'});
 if(b.action==='admin-list'){
  const offset=Math.max(0,parseInt(b.offset,10)||0);
  if(email&&!emailOK(email))return bad();
  const filter=email?'&email=eq.'+encodeURIComponent(email):'';
  const rows=await db('mbti_sessions?select=id,email,name,occupation,goal,created_at,completed_at,profile,language,marketing,paid_at,manual_at,order_code&order=created_at.desc&limit=51&offset='+offset+filter);
  const invites=await db('mbti_invites?select=email,created_at,used_at&order=created_at.desc&limit=50'+filter);
  return res.json({rows:rows.map(r=>({...r,expiresAt:r.profile?expiresAt(r):null})),invites});
 }
 if(b.action==='admin-invite'&&emailOK(email)){
  const code=randomBytes(12).toString('hex');
  const invite=await one('mbti_invites?select=id',opts({email,key_hash:hash(code),granted_by:user.email}));
  const sent=await mailInvite(email,invite.id,code);
  return res.json(sent?{sent}:{sent,code});
 }
 if(!/^[a-f0-9-]{36}$/.test(b.id))return bad();
 const where='mbti_sessions?id=eq.'+b.id+'&profile=not.is.null';
 if(b.action==='admin-grant'){
  const row=await one(where+'&manual_at=is.null&paid_at=is.null',opts({manual_at:now(),manual_by:user.email},'PATCH'));
  return row?res.json({ok:true}):bad();
 }
 if(b.action==='admin-download'){
  const row=await one(where+'&select=profile,name,completed_at');
  if(!row)return bad();
  const [report,guide]=await Promise.all([tips(row.profile),content('guide-v1-'+row.profile)]);
  const lang=b.lang==='en'?'en':'vi';
  return res.json({...row,lang,tips:report[lang],sections:guideForReader(row.profile,guide,true)[lang]});
 }
 if(b.action==='admin-report'){
  const row=await one(where+'&select=profile');
  return row?res.json({report:await tips(row.profile)}):bad();
 }
 return bad();
}
export async function mbti(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const fail=(n=400,error='invalid')=>res.status(n).json({error});
 if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type']||''))return fail(405);
 try{
  const b=typeof req.body==='string'?JSON.parse(req.body):req.body||{};
  const action=clean(b.action,30);
  if(action.startsWith('admin-'))return await admin(req,res,b);
  if(action==='start'){
   const email=normalizeEmail(b.email),name=clean(b.name,100),occupation=clean(b.occupation,120),goal=clean(b.goal,500);
   if(!emailOK(email)||!name||!goal||b.consent!==true||b.website)return fail();
   const token=randomBytes(32).toString('hex');
   const language=b.language==='en'?'en':'vi';
   const questions=await content('questions');
   await db('mbti_sessions',opts({email,name,occupation,goal,language,secret_hash:hash(token),marketing:b.marketing===true}));
   try{
    const existing=await findLeadByIdentity({email});
    if(existing)await addLeadActivity(existing.id,{activityType:'form_submitted',note:'MBTI · '+goal,metadata:{source:'mbti',occupation,language,marketing:b.marketing===true}});
    else await upsertLead({email,name,student:occupation,need:goal,source:'mbti',landingPageUrl:'https://linhcoach-eqstrength.com/bai-test-mbti-16-loai-tinh-cach/',emailConsent:b.marketing===true});
   }catch{console.error('MBTI CRM sync failed; original stored in MBTI workspace')}
   return res.json({token,questions});
  }
  if(!/^[a-f0-9]{64}$/.test(b.token))return fail(401);
  const where='mbti_sessions?secret_hash=eq.'+hash(b.token);
  let row=await one(where);
  if(!row)return fail(401);
  if(action==='submit'&&!row.profile){
   const result=score(b.answers,b.ties);
   if(!result)return fail();
   if(result.pending.length)return res.json({pending:result.pending});
   row=await one(where+'&profile=is.null',opts({scores:result.scores,profile:result.profile,completed_at:now()},'PATCH'))||await one(where);
  }
  if(!row.profile)return action==='resume'?res.json({questions:await content('questions')}):fail();
  const deadline=expiresAt(row);
  if(Date.now()>=deadline)return fail(410,'expired');
  if(action==='redeem'&&!row.paid_at&&!row.manual_at){
   if(!await supabaseRpc('mbti_redeem',{report:row.id,digest_value:hash(clean(b.code,40).toLowerCase())}))return fail(400,'code');
   row=await one(where);
  }
  if(action==='checkout'&&!row.paid_at&&!row.manual_at){
   const account=process.env.SEPAY_OCB_VA?.trim();
   if(!account||!process.env.SEPAY_API_KEY)return fail(503,'payment');
   for(let i=0;!row.order_code&&i<4;i++){
    try{row=await one(where+'&order_code=is.null',opts({order_code:'LC'+randomInt(10000000,100000000)},'PATCH'))||await one(where)}
    catch(err){if(!/duplicate key/i.test(err.message))throw err}
   }
   if(!row.order_code)return fail(503,'payment');
   const memo=row.order_code+' MBTI';
   const qr='https://vietqr.app/img?'+new URLSearchParams({acc:account,bank:'OCB',amount:String(price),des:memo});
   if(Date.now()>=deadline)return fail(410,'expired');
   return res.json({expiresAt:deadline,payment:{memo,amount:price,account,qr}});
  }
  const unlocked=Boolean(row.paid_at||row.manual_at);
  if(action==='poll'&&!unlocked)return res.json({unlocked:false});
  const [material,source]=await Promise.all([unlocked?tips(row.profile):undefined,content('guide-v1-'+row.profile)]);
  const chapters=guideForReader(row.profile,source,unlocked);
  if(Date.now()>=deadline)return fail(410,'expired');
  return res.json({expiresAt:deadline,awaitingPayment:!!row.order_code&&!unlocked,unlocked,profile:row.profile,...(unlocked?{report:material,guides:chapters}:{preview:chapters,report:{vi:[[],[],[]],en:[[],[],[]]}})});
 }catch(err){console.error('MBTI request failed',err.name);return fail(503,'service')}
}
// Called only after the existing SePay authentication, account and direction checks.
export async function confirmMbti(tx,res){
 const memo=String(tx.content||'').toUpperCase();
 const codes=[...new Set(memo.match(/LC\d{8}(?!\d)/g)||[])];
 if(codes.length!==1||!new RegExp(codes[0]+'[ ._-]*MBTI(?![A-Z])').test(memo)||Number(tx.transferAmount)!==price||!/^\d{1,20}$/.test(String(tx.id)))return res.status(200).json({success:true,ignored:true});
 try{
  const where='mbti_sessions?order_code=eq.'+codes[0]+'&profile=not.is.null';
  const existing=await one(where+'&select=paid_at');
  if(!existing||existing.paid_at)return res.status(200).json({success:true,ignored:true});
  await db(where+'&paid_at=is.null',opts({paid_at:now(),transaction_id:String(tx.id)},'PATCH'));
  return res.status(200).json({success:true});
 }catch{return res.status(503).json({success:false})}
}
