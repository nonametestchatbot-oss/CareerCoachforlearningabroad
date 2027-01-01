const $=id=>document.getElementById(id),app=$('app'),err=$('error');
const parentOrigin='https://linhcoach-eqstrength.com';
const embedded=window.parent!==window;
function tell(type){if(embedded)parent.postMessage({type,height:Math.ceil($('shell').getBoundingClientRect().height)+4},parentOrigin)}
if(embedded){
 document.body.className='embed';
 new ResizeObserver(()=>tell('lc-mbti-size')).observe($('shell'));
 window.addEventListener('message',e=>{if(e.origin===parentOrigin&&e.source===parent&&e.data==='lc-mbti-ready')tell('lc-mbti-size')})
}
const get=k=>{try{return sessionStorage.getItem('mbti1-'+k)}catch{return null}};
const save=(k,v)=>{try{sessionStorage.setItem('mbti1-'+k,v)}catch{}};
const hash=location.hash.slice(1);
let lang=get('lang')==='en'?'en':'vi',token=/^[0-9a-f]{64}$/.test(hash)?hash:get('key')||'';
if(hash){lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'vi';save('lang',lang);history.replaceState({},'',location.pathname);save('key',token)}
let view='home',draft={},questions,answers=[],page=0,ties={},pending=[],result,payment,timer,busy=false;
const t=(vi,en)=>lang==='vi'?vi:en;
const title=()=>t(['Sự nghiệp','Phát triển bản thân','Mối quan hệ'],['Career','Personal Growth','Relationships']);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const money=()=>t('1.000.000 đ','VND 1,000,000');
const btn=(a,label,cls='')=>'<button type="button" class="'+cls+'" data-act="'+a+'">'+label+'</button>';
const tag=s=>'<p class="tag">'+s+'</p>';
const art=`<svg viewBox="0 0 400 440" aria-hidden="true"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.4" fill="#92d4c7" opacity=".32"/></pattern><path id="face" d="M60 426Q128 362 118 293C8 177 96 49 211 65Q306 79 297 181L327 226Q333 237 304 241L299 260L289 266L297 274L291 286Q297 325 236 312L235 358L310 426Z"/></defs><circle cx="195" cy="211" r="185" fill="url(#grid)"/><circle cx="210" cy="202" r="155" fill="none" stroke="#96babc" stroke-dasharray="2 6"/><use href="#face" fill="#f4b766" transform="translate(410 18) scale(-.93 .93)"/><use href="#face" fill="#4cb4a3" transform="translate(26 -8) scale(.97)"/><path d="M184 83Q272 105 263 195L286 234L269 242L265 269L241 276Q206 280 203 316L169 325L169 297Q114 252 121 174Q135 105 184 83" fill="#1d6670"/><circle cx="202" cy="181" r="55" fill="none" stroke="#e7f8e9"/><circle cx="202" cy="181" r="43" fill="none" stroke="#9ee1cf"/><path d="M202 111Q205 178 269 181Q205 185 202 251Q198 185 135 181Q198 178 202 111" fill="#fff5d8"/><circle cx="202" cy="181" r="9" fill="#e7a54e"/><path d="M317 47v44M295 69h44M80 281v28M66 295h28" stroke="#fff2d4" stroke-width="2"/></svg>`;
async function api(action,values={}){
 const response=await fetch('/api/register?product=mbti',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,...values}),cache:'no-store'});
 const data=await response.json().catch(()=>({error:'service'}));
 if(action!=='start'&&!token)throw Error('expired');
 if(!response.ok||data.error)throw Error(response.status===401?'401':data.error||'service');
 return data;
}
function home(){
 const topics=t([
  ['Nên đổi công ty hay đổi hẳn nghề?','Nếu sợ sang chỗ mới rồi vẫn chán như cũ, hãy xem kiểu công việc nào giúp bạn phát huy thế mạnh và môi trường nào dễ khiến bạn kiệt sức.'],
  ['Khi nào điểm mạnh lại cản bước bạn?','Cẩn thận đến mức lỡ cơ hội. Có trách nhiệm đến mức ôm hết việc. Khám phá điểm mù của bạn và chọn một thay đổi nhỏ để thử ngay tuần này.'],
  ['Sao càng quan tâm, càng thấy xa cách?','Bạn lo tìm giải pháp, còn người ấy chỉ cần được lắng nghe. Thử những cách mở lời trong báo cáo để cả hai dễ nói ra điều mình thật sự cần.']
 ],['You do your job well yet dread Monday. Is it the work itself or the way your week is organised?','You keep dropping plans you care about. Find the point where your energy dips and try a different starting habit.','You offer a solution and the other person falls silent. How might your way of showing care come across?'].map(text=>['',text]));
 return `<div class="hero"><div>${tag(t('Bài test MBTI · 16 loại tính cách','MBTI test · 16 personality types'))}<h1>${t('Vì sao có việc bạn làm rất tốt mà vẫn thấy mệt?','Why does work you do well still drain you?')}</h1><p>${t('Nhìn lại cách bạn chọn việc, thay đổi thói quen và kết nối với người thân qua 70 tình huống quen thuộc.','Explore the choices you make at work, the habits you keep and the way you connect with others through 70 everyday questions.')}</p>${btn('lead',t('Làm bài miễn phí →','Start for free →'))}<small>${t('Xem ngay kết quả tóm tắt · Không cần thẻ','Get an instant preview · No card required')}</small></div>${art}</div>
 <div class="topics">${title().map((s,i)=>'<article><h3>'+s+'</h3><p>'+(topics[i][0]?'<strong>'+esc(topics[i][0])+'</strong>':'')+esc(topics[i][1])+'</p></article>').join('')}</div>
 <div class="panel"><h3>${t('Sau câu hỏi cuối cùng, bạn nhận được gì?','What will you take away?')}</h3><p>${t('Bạn sẽ biết nhóm tính cách của mình và được đọc miễn phí khoảng 30% nội dung mỗi phần Sự nghiệp và Phát triển bản thân. Mục lục cho bạn biết từng chương còn lại giúp bạn tìm hiểu điều gì.','Discover your personality type and read about 30% of each guide to Career and Personal Growth for free. See what each remaining chapter has to offer in the contents.')}</p><p>${t('Mở cả ba phần, gồm Mối quan hệ, với phí một lần ','Unlock all three sections including Relationships for a single payment of ')}<b>${money()}</b>. ${t('Liên kết kết quả có hiệu lực 28 ngày từ khi hoàn thành bài.','Your link expires 28 days after you finish the test.')}</p>${btn('lead',t('Khám phá nhóm của tôi','Explore my type'))}</div>
 <small>${t('Bài tự khám phá rút gọn theo mô hình MBTI. Hãy đối chiếu với trải nghiệm của bạn trước khi quyết định về nghề nghiệp hay các mối quan hệ.','An abbreviated self-reflection exercise based on the MBTI framework. Check your results against lived experience before making career or relationship decisions.')}</small>
 ${token?btn('resume',t('Mở lại lần làm gần nhất','Resume my last session'),'light'):''}`;
}
function lead(){return `<div class="narrow">${tag(t('Trước khi bắt đầu','Before you begin'))}<h1>${t('Bạn muốn hiểu điều gì về mình?','What would you like to understand about yourself?')}</h1><p>${t('Hãy nghĩ tới một tình huống gần đây mà bạn vẫn còn băn khoăn. Bạn có thể chọn một gợi ý rồi sửa lại theo câu chuyện của mình.','Think of a recent situation you keep coming back to. Choose a prompt and edit it in your own words.')}</p>
<form class="form" id="lead"><label>${t('Họ và tên','Full name')}<input name="name" autocomplete="name" maxlength="100" required value="${esc(draft.name)}" pattern=".*\\S.*"></label>
<label>Email<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="name@example.com" value="${esc(draft.email)}"></label>
<label>${t('Nghề nghiệp (không bắt buộc)','Occupation (optional)')}<input name="occupation" maxlength="120" value="${esc(draft.occupation)}"></label>
<label for="goal">${t('Bạn đang muốn tìm câu trả lời cho điều gì?','What question would you like to answer?')}</label>
<div class="line">${title().map((s,i)=>btn('prompt'+i,s,'light small')).join('')}</div>
<textarea id="goal" name="goal" required maxlength="500" rows="3" placeholder="${t('Vì sao tôi…','Why do I…')}">${esc(draft.goal)}</textarea>
<input class="hide" name="website" tabindex="-1" autocomplete="off">
<label class="check"><input type="checkbox" name="consent" required ${draft.consent?'checked':''}>${t('Tôi đồng ý để Linh Coach lưu thông tin và kết quả nhằm cung cấp báo cáo, xác nhận quyền truy cập và hỗ trợ khi cần.','I agree that Linh Coach may store my details and result to provide my report, verify access and offer support.')}</label>
<label class="check"><input type="checkbox" name="marketing" ${draft.marketing?'checked':''}>${t('Tôi muốn nhận thêm bài tập và chia sẻ từ Linh Coach qua email (tùy chọn).','Email me exercises and insights from Linh Coach (optional).')}</label>
<small>${t('Vui lòng không ghi thông tin nhạy cảm. Để yêu cầu chỉnh sửa hoặc xóa dữ liệu, liên hệ','Please avoid sensitive details. For corrections or deletion, contact')} linhcoach.eqstrength@gmail.com.</small><div class="bar">${btn('home',t('Quay lại','Back'),'link')}<button>${t('Bắt đầu 70 câu hỏi →','Start 70 questions →')}</button></div></form></div>`}
function quiz(){
 const more=view==='tie',source=more?t([
 ['Sau một tuần bận, bạn thường hồi sức bằng cách nào?','Gặp gỡ và trò chuyện với mọi người.','Dành một khoảng riêng yên tĩnh.'],
 ['Khi học điều mới, bạn muốn bắt đầu từ đâu?','Ví dụ cụ thể và thao tác thực tế.','Bức tranh chung và các khả năng.'],
 ['Khi hai lựa chọn đều hợp lý, bạn ưu tiên điều gì?','Tiêu chí nhất quán cho mọi trường hợp.','Giá trị cá nhân và tác động lên từng người.'],
 ['Khi có một ngày tự do, bạn thích…','Chốt trước những việc sẽ làm.','Tùy hứng quyết định trong ngày.']
 ],[
 ['After a busy week, how do you recharge?','Talking and meeting people.','Having quiet time to myself.'],
 ['Where do you start when learning?','Concrete examples and hands-on practice.','The big picture and possibilities.'],
 ['What tips a close decision for you?','A consistent standard for everyone.','Personal values and the impact on individuals.'],
 ['How do you prefer to spend a free day?','Plan activities in advance.','Decide as the day unfolds.']
 ]):questions[lang],indexes=more?pending:Array.from({length:7},(_,i)=>page*7+i),values=more?ties:answers;
 return `<div class="narrow"><div class="bar">${tag(more?t('Làm rõ thêm','Follow-up'):t('Phần ','Part ')+(page+1)+'/10')}<span id="count"></span></div><progress max="70" value="${answers.filter(Boolean).length}"></progress>
 <p>${more?t('Một vài xu hướng đang bằng điểm. Chọn phương án gần với bạn hơn để hoàn tất.','Some preferences are tied. Choose what feels closer to you to finish.'):t('Chọn cách bạn thường phản ứng, kể cả khi cả hai đáp án đều đúng một phần.','Choose your usual response, even if both options sometimes fit.')}</p>
 <form id="quiz">${indexes.map((n,j)=>`<fieldset aria-labelledby="q${n}"><div id="q${n}" class="question"><span class="num">${more?j+1:n+1}.</span>${esc(source[n][0])}</div><div class="answers">${['A','B'].map((val,i)=>`<label><input required type="radio" name="${n}" value="${val}" ${values[n]===val?'checked':''}><span>${esc(source[n][i+1])}</span></label>`).join('')}</div></fieldset>`).join('')}
 <div class="bar">${btn('previous',t('← Quay lại','← Back'),'light')}<button>${more||page===9?t('Xem kết quả →','View result →'):t('Tiếp tục →','Continue →')}</button></div></form></div>`;
}
function saveLink(){const date=result.expiresAt?new Date(result.expiresAt).toLocaleString(lang==='vi'?'vi-VN':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}):'';return `<div class="save"><small>${t('Liên kết có hiệu lực 28 ngày từ khi hoàn thành bài, kể cả khi mở khóa sau đó. Ai có liên kết cũng có thể đọc kết quả của bạn.','Your private link expires 28 days after you finish the test. Unlocking the report later does not extend that period. Keep the link private, as anyone who has it can see your results.')} <b>${t('Hết hạn lúc ','Expires ')+esc(date)} (GMT+7).</b></small>${btn('copy',t('Sao chép liên kết riêng','Copy private link'),'link')}<div id="copied"></div></div>`}

// A brief introduction is available in both the preview and the full report.
const introductions={
 Architect:[
  'Trước khi bắt tay vào một việc, bạn thường hình dung đích đến rồi cân nhắc vài con đường để tới đó. Bạn có thể sớm nhận ra một quyết định hôm nay sẽ tạo ra trở ngại gì cho cả nhóm sau này.',
  'You often start by asking where you want to end up. As you compare possible routes, you may see how a choice your team makes now could cause trouble later.'],
 Logician:[
  'Bạn thích tìm hiểu vì sao một điều lại đúng. Khi gặp một ví dụ trái với điều vừa học, bạn thường muốn lần lại từng giả định để tìm ra lời giải thích thuyết phục hơn.',
  'You like to understand the reasoning behind a claim. If one example fails to fit, you may go back through the assumptions one by one to work out what explains it better.'],
 Commander:[
  'Khi cả nhóm có nhiều ý tưởng nhưng chưa biết bắt đầu từ đâu, bạn thường giúp mọi người chọn một mục tiêu. Bạn sẵn sàng quyết định việc nào cần làm trước và huy động người phù hợp để thực hiện.',
  'A team can have a dozen good ideas and still feel stuck. You often help people agree on a goal, decide what comes first and bring in the right people to get started.'],
 Debater:[
  'Ngay cả khi đồng ý với một ý tưởng, bạn vẫn có thể hào hứng thử lập luận ngược lại. Qua những cuộc trao đổi như vậy, bạn thường phát hiện giả định bị bỏ sót hoặc một cách giải quyết mới.',
  'You might make a case against an idea you actually like. Hearing both sides can bring an unspoken assumption to light or suggest another way to solve the problem.'],
 Advocate:[
  'Bạn thường để tâm đến điều người khác ngại nói ra. Khi một ý kiến quan trọng bị bỏ qua, bạn có xu hướng tìm hiểu câu chuyện phía sau và lên tiếng vì điều mình tin là công bằng.',
  'You often pick up on what someone finds hard to put into words. If others miss an important detail, you may want to find out why it matters and speak up for what seems fair.'],
 Mediator:[
  'Bạn thường cần một khoảng lặng để hiểu cảm xúc của mình và điều thật sự có ý nghĩa với bạn. Khi nghe một người bạn kể chuyện, bạn dễ hình dung mình ở vị trí của họ và tìm được lời an ủi chân thành.',
  'Time alone helps you sort out how you feel and what you care about. When a friend opens up, you can often picture what they are going through and offer comfort in words you mean.'],
 Protagonist:[
  'Bạn thường nhận ra khả năng của người khác ngay cả khi họ còn do dự. Trong một dự án chung, bạn có thể giúp một người bạn đủ tự tin thử sức bằng cách cùng họ chuẩn bị cho bước đầu tiên.',
  'You may recognise what someone can do long before they feel ready to try. In a group project, taking that first step alongside a teammate can give them the confidence to try something unfamiliar.'],
 Campaigner:[
  'Một cuộc trò chuyện có thể khiến bạn nảy ra hàng loạt ý tưởng. Khi thấy một khả năng thú vị, bạn thường muốn chia sẻ ngay và rủ những người xung quanh cùng biến nó thành một trải nghiệm mới.',
  'One conversation can leave you with a dozen things you want to try. When an idea catches your imagination, you often want to tell someone straight away and see who will join you.'],
 Logistician:[
  'Khi nhận một việc, bạn thường muốn biết rõ yêu cầu và cách kiểm tra kết quả. Sự cẩn thận giúp bạn phát hiện những chi tiết còn thiếu và hoàn thành đúng điều đã hứa với cả nhóm.',
  'Before you start, you like to know what a good result looks like and how you will check it. By catching small gaps along the way, you help the team count on what you promised.'],
 Defender:[
  'Bạn hay nhớ những chi tiết nhỏ về người mình quan tâm. Khi thấy ai đó đang quá tải, bạn thường chủ động đỡ họ một việc cụ thể, đôi khi trước cả khi họ kịp nhờ.',
  'Small things about the people you love tend to stay with you. You may spot a task you can take off someone’s hands before they have to ask for help.'],
 Executive:[
  'Bạn thường giúp cả nhóm biến một kế hoạch thành những việc cụ thể. Bạn làm rõ ai phụ trách phần nào, khi nào cần hoàn thành và chủ động điều chỉnh khi tiến độ bắt đầu chậm lại.',
  'You often turn a team’s plans into a clear list of who will do what and by when. If the work slips behind schedule, you step in to help adjust the plan.'],
 Consul:[
  'Khi một người mới bước vào nhóm, bạn thường để ý xem họ đã có ai trò chuyện cùng chưa. Bạn biết cách mở lời, giới thiệu mọi người với nhau và tạo cơ hội để ai cũng được tham gia.',
  'When someone new arrives, you often check whether they have someone to talk to. You might say hello first, introduce them to others and help everyone find a way to join in.'],
 Virtuoso:[
  'Bạn thường hiểu một thứ nhanh hơn khi được tự tay thử. Nếu nó hoạt động khác dự tính, bạn thích thay đổi từng chi tiết và quan sát kết quả để tìm ra nguyên nhân.',
  'Trying something for yourself often helps you learn quickly. If the result surprises you, you like to change one thing, watch what happens and repeat until you understand why.'],
 Adventurer:[
  'Bạn dễ bị thu hút bởi một màu sắc, âm thanh hay khoảnh khắc mà người khác đi ngang qua. Bạn thích tự mình khám phá rồi thể hiện điều mình cảm nhận theo một cách rất riêng.',
  'You might notice a particular sound, a shade of colour or a brief moment that others miss. You like to explore in your own time and find your own way to express what caught your eye.'],
 Entrepreneur:[
  'Khi tình huống bất ngờ thay đổi, bạn thường nhanh chóng nhận ra mình có thể làm gì với những thứ đang có. Bạn thích thử ngay một phương án, quan sát phản ứng thực tế rồi điều chỉnh.',
  'A sudden change can make you quick to spot a use for what you already have. You enjoy testing an idea and adjusting it as soon as you see how people or events respond.'],
 Entertainer:[
  'Bạn thường cảm nhận rất nhanh bầu không khí của một nhóm. Một câu chuyện vui hay một hoạt động ngẫu hứng của bạn có thể giúp mọi người bớt ngại và cùng tận hưởng khoảnh khắc hiện tại.',
  'You can often tell how a group is feeling within moments. You might tell a funny story or suggest something on the spot that helps everyone relax and enjoy being together.']
};
function profileTitle(){
 const n=result.profile;
 return esc(n+(lang==='vi'?'s':''));
}
function identity(){
 const n=result.profile,idx=Object.keys(introductions).indexOf(n);
 const face=idx<0?'':'<div class="portrait"><img src="/mbti-pairs/'+n.toLowerCase()+'.jpg" width="627" height="627" alt="'+esc(t('Cặp nhân vật '+n+'s',n+' character pair'))+'"></div>';
 return `<div class="identity mood-${Math.floor(idx/4)}">${face}<div class="bio">${tag(result.unlocked?t('Báo cáo đầy đủ','Full report'):t('Kết quả miễn phí','Free preview'))}<h1>${profileTitle()}</h1>
 ${idx<0?'':'<p class="profile-summary">'+esc(t(...introductions[n]))+'</p>'}
 <div class="switch" role="group" aria-label="${t('Ngôn ngữ báo cáo','Report language')}"><button data-lang="vi" lang="vi" aria-pressed="${lang==='vi'}">Tiếng Việt</button><button data-lang="en" lang="en" aria-pressed="${lang==='en'}">English</button></div></div></div>`;
}
const lockIcon='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
function reading(i){
 const chapters=(result.unlocked?result.guides:result.preview)?.[lang]?.[i];
 if(!chapters?.length)return '';
 const rows=chapters.map(([heading,pages,benefit,status,styles],c)=>{
  const locked=!result.unlocked&&(status==='locked'||i===2),partial=!result.unlocked&&status==='partial';
  const label='<span class="topic-copy"><b>'+esc(heading)+'</b><span>'+esc(benefit)+'</span></span>';
  const number='<span class="chapter-num">'+String(c+1).padStart(2,'0')+'</span>';
  if(locked)return '<li class="closed-topic">'+number+label+'<span class="access-label">'+lockIcon+t('Đã khóa','Locked')+'</span></li>';
  const action=partial?t('Đọc thử','Preview'):t('Đọc ngay','Read');
  const text=chapterHTML(pages,styles);
  const more=partial?'<div class="continue-reading"><p>'+t('Bạn đã đọc hết phần miễn phí của chương này.','The free part of this chapter ends here.')+'</p>'+btn('offer',t('Xem cách đọc tiếp','See how to keep reading'),'light')+'</div>':'';
  return '<li><details data-chapter="'+i+'-'+c+'"><summary>'+number+label+'<span class="access-label"><span class="expand-label">'+action+'</span><span class="collapse-label">'+t('Thu gọn','Close')+'</span><span class="chevron" aria-hidden="true">⌄</span></span></summary><div class="chapter">'+text+more+btn('fold',t('Thu gọn chương','Close chapter'),'link')+'</div></details></li>';
 }).join('');
 return '<ol class="reading">'+rows+'</ol>';
}
function roadmap(){
 const intro=result.unlocked?t('Chọn một phần để đọc. Bạn có thể mở từng chương và xem các gợi ý thực hành ở cuối mỗi phần.','Start with any chapter that interests you. At the end of each section, you’ll find ways to put what you’ve read into practice.'):t('Bạn có thể đọc khoảng 30% nội dung của từng phần Sự nghiệp và Phát triển bản thân. Chọn “Đọc ngay” hoặc “Đọc thử” để bắt đầu.','Your free preview covers about 30% of Career and about 30% of Personal Growth. Select “Read” or “Preview” on a chapter to get started.');
 return '<div class="roadmap"><h2>'+t('Bạn muốn hiểu rõ điều gì trước?','What would you like to explore first?')+'</h2><p>'+intro+'</p><nav>'+title().map((s,i)=>btn('jump'+i,s,'light')).join('')+'</nav></div>';
}
function report(){
 const labels=t([
 'Thế mạnh trong công việc|Thử trong tuần này|Điều cần quan sát|Hướng nghề để kiểm chứng|Môi trường làm việc|Cách học|Khi phỏng vấn|Làm việc nhóm|Cách nhóm ra quyết định|Kế hoạch 30 ngày',
 'Điểm dễ bỏ qua|Một thay đổi nhỏ|Câu hỏi cho bạn|Nhịp năng lượng|Kiểm chứng suy nghĩ|Nhìn lại tiến bộ|Phản hồi và lòng tự trọng|Ra quyết định|Cam kết trong tuần|Sau bảy ngày',
 'Trong tình yêu|Một cách mở lời|Tình bạn|Lắng nghe|Kiểm tra cách hiểu|Khi bất đồng|Hàn gắn|Kế hoạch chung|Kết nối gia đình|Đồng hành với người thân|Thói quen cùng nhau'
 ],['What you bring to work|A task for this week|What to look for|Careers to explore|Where you work best|How you learn|What to ask in an interview|Working with others|How your team makes choices|Your next 30 days','What you might miss|One change to try|A question to consider|What restores your energy|Check your assumptions|Signs of progress|How feedback affects you|Making a choice|Your promise for this week|A week later','Showing affection|Words to try|Staying close to friends|Making space to listen|Checking what you heard|When you disagree|Putting things right|Planning together|Time with family|Helping a family member|Routines you share']);
 return `<div class="narrow report">${identity()}${saveLink()}${roadmap()}
 ${title().map((s,i)=>{
   const status=result.unlocked?t('Đã mở toàn bộ','Full access'):i===2?t('Mục lục · Nội dung đã khóa','Contents · Locked'):t('Đọc miễn phí khoảng 30%','About 30% free');
   const extra=result.unlocked?'<details class="practice" data-chapter="tips-'+i+'"><summary>'+t('Gợi ý thực hành','Practical tips')+'</summary>'+result.report[lang][i].map((p,j)=>'<div class="field"><b>'+esc(labels[i].split('|')[j])+'</b><p>'+esc(p)+'</p></div>').join('')+'</details>':'';
   return `<section><div class="part-heading" id="section-${i}" tabindex="-1"><h2>${s}</h2><span>${status}</span></div>${reading(i)}${extra}${!result.unlocked&&i<2?btn('offer',t('Xem cách mở khóa 70% còn lại','How to unlock the remaining 70%'),'link'):''}</section>`;
 }).join('')}
 ${result.unlocked?'':`${result.awaitingPayment?'<p role="status">'+t('Đang chờ xác nhận thanh toán. Nếu đã chuyển khoản, bạn không cần chuyển lại.','We’re waiting for the bank to confirm your transfer. Please send the payment only once.')+'</p>':''}<div class="pay" id="report-offer" tabindex="-1">${tag(t('Thanh toán một lần','One-time payment'))}<h2>${t('Đọc trọn bộ báo cáo của bạn','Explore the rest of your report')}</h2><p>${t('Công việc nào đáng để bạn thử? Khi nào nên tin vào quyết định của mình? Vì sao người thân đôi lúc hiểu khác điều bạn muốn nói?','Which job would you try next? How do you know when to trust your own judgement? What might someone close to you hear differently from what you meant?')}</p><p>${t('Mở khóa 70% còn lại của Sự nghiệp và Phát triển bản thân, toàn bộ phần Mối quan hệ cùng các gợi ý thực hành cho cả ba phần.','Get the other 70% of both Career and Personal Growth, the complete guide to Relationships and practical exercises for all three topics.')}</p>${btn('checkout',(result.awaitingPayment?t('Xem lại mã QR','View payment QR'):t('Mở khóa toàn bộ','Unlock full report'))+' · '+money(),'primary')}</div>
 <details><summary>${t('Bạn đã nhận mã qua email? Nhập mã tại đây','Have an access code in your inbox? Use it here.')}</summary><form id="redeem"><input class="code" name="code" aria-label="Code" placeholder="${t('Mã mở khóa theo email','Access code for your email')}" required><button>${t('Dùng mã','Redeem')}</button></form>${btn('refresh',t('Kiểm tra quyền đã cấp trực tiếp','Check direct access'),'link')}</details>`}
 <p>${btn('again',t('Làm bài mới','New test'),'link')}</p></div>`;
}
function checkout(){return `<div class="narrow">${tag(t('Thanh toán một lần','One-time payment'))}<h1>${t('Mở khóa báo cáo','Unlock report')} · ${profileTitle()}</h1>
 <div class="panel"><h2>${money()}</h2><p>${t('Quét mã bằng ứng dụng ngân hàng. Giữ nguyên số tiền và toàn bộ nội dung chuyển khoản.','Scan with your banking app. Keep the exact amount and transfer memo.')}</p>
 <img class="qr" referrerpolicy="no-referrer" src="${esc(payment.qr)}" alt="VietQR · OCB">
 OCB · NGUYEN VU PHU LINH<br><b>${esc(payment.account)}</b><br>${t('Nội dung chuyển khoản','Transfer memo')}<b class="code">${esc(payment.memo)}</b>
 <p id="pending" role="status">${t('Đang chờ ngân hàng xác nhận. Báo cáo tự mở khi nhận đủ tiền.','Waiting for bank confirmation. The report opens automatically once payment is confirmed.')}</p>
 ${btn('check',t('Kiểm tra thanh toán','Check payment'))}
 <small>${t('Nếu đã chuyển tiền, vui lòng không chuyển lại. Khi cần hỗ trợ, gửi mã giao dịch đến','If already paid, do not pay again. Send your transaction reference for support to')} linhcoach.eqstrength@gmail.com.</small></div>
 ${saveLink()}${btn('back',t('← Trở về kết quả','← Back to report'),'link')}</div>`}
function update(){
 const n=answers.filter(Boolean).length;
 if($('count')){$('count').textContent=n+' / 70';app.querySelector('progress').value=n}
}
function redraw(next=view,scroll=true){
 clearInterval(timer);view=next;document.body.classList.toggle("show-report",view==="report");err.textContent='';document.documentElement.lang=lang;
 document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang));
 app.innerHTML=({home,lead,quiz,tie:quiz,report,checkout})[view]();update();
 if(scroll){window.scrollTo(0,0);tell('lc-mbti-top');app.focus({preventScroll:true})}
 if(waiting())timer=setInterval(checkPayment,6500);
 scheduleExpiry();
}
function keep(){if($('lead'))draft=Object.fromEntries(new FormData($('lead')))}
function persist(){save('state',JSON.stringify({token,page,answers,ties}))}
function received(d){
 if(d.questions){
 questions=d.questions;const prev=JSON.parse(get('state')||'{}');
 if(prev.token===token){page=prev.page;answers=prev.answers;ties=prev.ties}
 redraw('quiz');return
 }
 if(d.pending){pending=d.pending;redraw('tie');return}
 if(d.payment){payment=d.payment;result.awaitingPayment=true;redraw('checkout');return}
 payment=null;result=d;redraw('report')
}
let expiryTimer;
const waiting=()=>view==='checkout'||view==='report'&&!result?.unlocked&&result?.awaitingPayment;
function checkPayment(){if(waiting()&&!busy&&!document.hidden)run('poll')}
function closeExpired(){
 clearInterval(timer);
 save('state','');save('key','');token='';result=payment=null;answers=[];ties={};draft={};
 redraw('home');
 errorText(t('Liên kết riêng đã hết hạn sau 28 ngày. Vui lòng liên hệ Linh Coach nếu bạn cần hỗ trợ.','Your private link expired after 28 days. Contact Linh Coach for assistance.'));
}
function scheduleExpiry(){
 if(expiryTimer)clearTimeout(expiryTimer);
 if(!result?.expiresAt||!['report','checkout'].includes(view))return;
 const remaining=result.expiresAt-Date.now();
 if(remaining<=0)return closeExpired();
 expiryTimer=setTimeout(scheduleExpiry,Math.min(remaining,86400000));
}
function privateLink(){return location.origin+'/mbti?lang='+lang+'#'+token}
function errorText(message){
 err.textContent=message;err.scrollIntoView({block:'nearest'});tell('lc-mbti-size')
}
async function run(a){
 if(busy)return;
 busy=true;
 try{
  if(a==='home')redraw('home');
  if(a==='lead')redraw('lead');
  if(a==='again'&&confirm(t('Đã lưu liên kết riêng? Bài mới có kết quả và quyền mở khóa riêng.','Saved your link? A new test has its own result and access.'))){draft={};redraw('lead')}
  if(a.startsWith('prompt')){$('goal').value=t(['Tôi hợp với môi trường làm việc như thế nào?','Vì sao tôi hay bỏ dở mục tiêu mình đã chọn?','Làm sao để người thân hiểu điều tôi muốn nói?'],['What work environment suits me?','Why do I abandon goals I chose?','How can I help my family understand me?'])[Number(a.at(-1))];$('goal').focus()}
  if(a==='start'){
   keep();if(!draft.goal?.trim())return $('goal').focus();
   const d=await api('start',{...draft,consent:!!draft.consent,marketing:!!draft.marketing,language:lang});
   token=d.token;save('key',token);draft={};page=0;answers=[];ties={};persist();received(d)
  }
  if(a==='previous'){
   if(view==='tie')redraw('quiz');else if(page){page--;persist();redraw()}else{persist();redraw('home')}
  }
  if(a==='next'){
   if(view==='quiz'&&page<9){page++;persist();redraw()}
   else received(await api('submit',{answers,ties}))
  }
  if(a==='redeem')received(await api('redeem',{code:new FormData($('redeem')).get('code')}));
  if(a==='checkout')received(await api('checkout'));
  if(a==='back')redraw('report');
  if(a==='refresh'||a==='resume'){const d=await api('resume');received(d);if(a==='refresh'&&!d.unlocked)errorText(t('Chưa có quyền trực tiếp.','Direct access is still pending.'))}
  if(a==='check'||a==='poll'){
   const d=await api('poll');
   if(d.unlocked)received(d);else if(a==='check')$('pending').textContent=t('Chưa nhận được xác nhận. Vui lòng chờ, không chuyển lại.','Still waiting for confirmation. Please do not pay again.')
  }

  if(a==='copy'){
   try{await navigator.clipboard.writeText(privateLink());$('copied').textContent=t('Đã sao chép. Hãy lưu liên kết ở nơi riêng tư.','Copied. Save this link privately.')}
   catch{$('copied').innerHTML='<input class="code" readonly value="'+esc(privateLink())+'">';$('copied').firstChild.select()}
  }
 }catch(e){
  if(e.message==='expired')return closeExpired();
  if(a==='poll'){if($('pending'))$('pending').textContent=t('Đang kết nối lại. Vui lòng không chuyển tiền lần nữa.','Reconnecting. Please do not pay again.');return}
  if(e.message==='401'||a==='resume'&&e.message==='invalid'){save('key','');token='';redraw('home')}
  errorText(e.message==='code'?t('Kiểm tra mã, email và tình trạng sử dụng mã.','Check the code, email and whether it was already used.'):t('Chưa xử lý được. Kiểm tra dữ liệu, kết nối và thử lại hoặc liên hệ linhcoach.eqstrength@gmail.com.','Unable to continue. Check your details and connection or contact linhcoach.eqstrength@gmail.com.'))
 }finally{busy=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 if(b.dataset.act==='fold'){
  const chapter=b.closest('details');chapter.open=false;
  chapter.querySelector('summary').focus();return;
 }
 if(b.dataset.act==='offer'||/^jump[012]$/.test(b.dataset.act)){
  const target=$(b.dataset.act==='offer'?'report-offer':'section-'+b.dataset.act.at(-1));
  target.focus({preventScroll:true});target.scrollIntoView({block:'start'});return;
 }
 if(b.dataset.lang){
  const opened=Array.from(app.querySelectorAll('details[data-chapter][open]'),node=>node.dataset.chapter);
  keep();lang=b.dataset.lang;save('lang',lang);redraw(view,false);
  for(const node of app.querySelectorAll('details[data-chapter]'))node.open=opened.includes(node.dataset.chapter);
  document.querySelector((view==='report'?'.identity':'header')+' [aria-pressed="true"]')?.focus({preventScroll:true})
 }
 if(b.dataset.act)run(b.dataset.act)
});
app.addEventListener('change',e=>{
 if(e.target.type==='radio'){(view==='tie'?ties:answers)[Number(e.target.name)]=e.target.value;persist();update()}
});
app.addEventListener('submit',e=>{e.preventDefault();run(({lead:'start',quiz:'next',redeem:'redeem'})[e.target.id])});
redraw('home',false);
if(token)run('resume');

function wake(){scheduleExpiry();checkPayment()}
document.addEventListener('visibilitychange',wake);
window.addEventListener('pageshow',wake);
