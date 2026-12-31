import {starts} from './mbti-boundaries.js';
import {layout} from './mbti-layout.js';

const aliases={
 Architect:'kiến trúc sư',Logician:'nhà tư duy logic|nhà logic học|người tư duy logic|nhà logic|nhà luận lý học|người theo chủ nghĩa logic|người theo chủ nghĩa duy lý|người có tư duy logic',
 Commander:'nhà chỉ huy|người chỉ huy|vị chỉ huy|chỉ huy',Debater:'nhà tranh biện|người tranh luận|nhà tranh luận|người tranh biện|người thích tranh luận|người tham gia tranh luận',
 Advocate:'người bênh vực|người ủng hộ|người biện hộ|người theo chủ nghĩa ủng hộ',Mediator:'người làm hòa giải|người hòa giải|người hoà giải|nhà hòa giải|hòa giải viên|người trung gian',
 Protagonist:'người dẫn dắt|nhân vật chính|người có tính cách lãnh đạo|người hùng',
 Campaigner:'người truyền cảm hứng|người vận động chiến dịch|người vận động|người tham gia chiến dịch|người thực hiện chiến dịch|nhà vận động|nhà hoạt động|chiến binh|người làm chiến dịch|người tham gia vận động|người tranh cử|người đi vận động',
 Logistician:'nhà hậu cần|người làm công tác hậu cần|người làm hậu cần|nhân viên hậu cần|chuyên gia hậu cần|nhà logistic|chuyên viên hậu cần|người làm nghề hậu cần|người hậu cần',
 Defender:'người bảo hộ|người bảo vệ|người phòng thủ|hậu vệ',Executive:'nhà điều hành|giám đốc điều hành|người điều hành|nhà quản lý điều hành',
 Consul:'người kết nối|lãnh sự quán|lãnh sự',
 Virtuoso:'bậc thầy kỹ thuật|người tài năng xuất chúng|nghệ sĩ điêu luyện|nghệ nhân|người điêu luyện|người có tài năng xuất chúng',
 Adventurer:'nhà phiêu lưu|người thích phiêu lưu|người ưa phiêu lưu|người có cá tính phiêu lưu|người phiêu lưu|nhà thám hiểm|người thích mạo hiểm',
 Entrepreneur:'doanh nhân|nhà khởi nghiệp',Entertainer:'nghệ sĩ trình diễn|người làm trong lĩnh vực giải trí|người giải trí|nghệ sĩ giải trí|người biểu diễn|nghệ sĩ biểu diễn'
};
const patterns=Object.fromEntries(Object.entries(aliases).map(([n,a])=>[n,new RegExp(
 '(?<![\\p{L}\\p{N}])(?:(?:những|các|một) )?(?:(?:người |bạn )?(?:thuộc |có )?(?:nhóm |kiểu |loại )?(?:tính cách )?)?[“"]?(?:'+a+'|'+n+'s?)[”"]?(?![\\p{L}\\p{N}])','giu')]));
// A short translation such as "Bảo vệ" also occurs as a verb (e.g. "Bảo vệ luận án").
// Match those names only in a type reference, never as an unrestricted replacement.
const shortLabels={Logician:'Logic|Lý trí',Commander:'Chỉ huy',Debater:'Tranh luận|Tranh biện',Advocate:'Ủng hộ|Bênh vực',Mediator:'Hòa giải|Trung gian',Protagonist:'Chủ động|Nhân vật chính',Campaigner:'Chiến dịch|Vận động',Logistician:'Hậu cần',Defender:'Bảo vệ|Bảo hộ',Executive:'Điều hành|Giám đốc|Quản trị',Consul:'Tư vấn|Cố vấn',Virtuoso:'Tài năng|Điêu luyện',Adventurer:'Phiêu lưu|Mạo hiểm',Entertainer:'Giải trí|Biểu diễn'};
const contextual=Object.fromEntries(Object.entries(shortLabels).map(([n,a])=>[n,new RegExp(
 '(?<!\\p{L})(?:(?:những|các|một) )?(?:người )?(?:thuộc |có )?(?:nhóm |kiểu |loại |tính cách )+(?:[“"]?)(?:'+a+')[”"]?(?!\\p{L})','giu')]));
export function englishNames(profile,text){
 if(contextual[profile])text=text.replace(contextual[profile],profile+'s');
 return text.replace(patterns[profile],match=>match=== 'chỉ huy'?match:profile+'s');
}

function preparePages(profile,index,lang,pages){
 const rules=layout[profile][index].split(' ');
 return pages.map((page,j)=>{
  const lines=page.split('\n');
  if(rules.length!==pages.length||lines.length<2)return [page,''];
  const [base,vi]=rules[j].split('/');
  const [en,cut]=base.split(':');
  const roles=lang==='vi'?(vi??en):en;
  if(!roles||roles.length>lines.length)return [page,''];
  const parts=lines.slice(0,roles.length);
  if(lang==='en'&&cut)parts[parts.length-1]=parts.at(-1).slice(0,-Number(cut)).trimEnd();
  if(lang==='vi'){
   const last=parts.length-1;
   if(cut){
    // When extraction appended a running label to the last sentence,
    // remove just the label. Preserve ordinary uses in narrative paragraphs.
    parts[last]=parts[last].replace(/\s+(?:Giới thiệu|Lời giới thiệu|Mở đầu|Lời kết|Lời kết luận|Kết luận|Phần kết luận|Con đường [Hh]ọc thuật|Tình bạn|Các mối quan hệ lãng mạn|Học tập suốt đời|Lòng tự trọng|Tự trọng|Sự tự tin|Thách thức|Phát triển nghề nghiệp|Tự tiến hóa|Động lực và|Sự thỏa mãn và|Tạo ra|Làm việc hay|Bước tiến trên|Vai trò tiềm năng|Theo đuổi|Nuôi dạy con cái cho|Mầm non|Quyết định xem có nên và khi nào nên)$/u,'');
   }
  }
  return [parts.join('\n'),roles];
 });
}

// Each entry pairs an editorial heading and a concrete reader benefit in each language.
const topics={
 learnreview:['Nhìn lại hành trình học tập','Chọn cách học giúp bạn tiếp tục tiến bộ khi môi trường và mục tiêu thay đổi.','Reflecting on your education','Consider how your approach to learning can evolve as your goals and circumstances change.'],
 teamwork:['Cách bạn phối hợp trong công việc','Nhận ra vì sao hai người cùng muốn làm tốt một việc lại có thể bất đồng về cách làm.','Working across personality types','See why colleagues who share a goal may disagree about how to reach it.'],
 workreview:['Phát huy thế mạnh trong công việc','Nhìn lại cách bạn đóng góp và điều cần điều chỉnh khi làm việc cùng người khác.','Reflecting on your working life','Review what you bring to a team and what you could adjust when working with others.'],
 intro:['Điều bạn tìm kiếm khi chọn nghề','Nhìn lại điều khiến bạn thấy công sức học tập và làm việc của mình xứng đáng.','What makes work worthwhile?','Identify what makes the effort you put into study and work feel worthwhile.'],
 schoolfit:['Thế mạnh và trở ngại khi học','Nhận ra lúc nào sự hào hứng giúp bạn học nhanh và lúc nào nó kéo bạn đi quá nhiều hướng.','Learning strengths and hurdles','See when enthusiasm helps you learn and when it pulls you in too many directions.'],
 learn:['Cách bạn học hiệu quả','Tìm cách tiếp cận một môn khó dựa trên điều thường khơi dậy sự tò mò của bạn.','How you learn','Find a way into a difficult subject by noticing what draws your curiosity.'],
 school:['Những năm trung học','Nhận ra tình huống ở lớp khiến bạn mất động lực dù vẫn có khả năng học tốt.','High school','Spot classroom situations that can drain your motivation even in subjects you do well in.'],
 choice:['Đi làm hay học tiếp?','Cân nhắc điều bạn sẽ học được từ trải nghiệm đi làm và thời điểm nên vào đại học.','Work or further study?','Weigh what a job could teach you against the benefits of starting college now.'],
 college:['Khi bạn vào đại học','Hình dung những thay đổi về cách học và mức độ tự chủ mà bạn cần chuẩn bị.','Life at college','Anticipate how your study habits may need to change when you set your own schedule.'],
 collegechoice:['Chọn đại học hay trải nghiệm thực tế?','Cân nhắc môi trường nào cho bạn nhiều cơ hội thử sức và học từ trải nghiệm.','College or hands-on experience?','Compare the opportunities each route offers to learn by doing.'],
 life:['Học tiếp sau khi ra trường','Tìm động lực trau dồi kỹ năng mới khi không còn điểm số hay kỳ thi thúc đẩy.','Lifelong learning','Find reasons to keep developing skills after grades and exams stop setting the pace.'],
 career:['Điều bạn cần ở một công việc','Xác định điều bạn muốn có trong một ngày làm việc bình thường trước khi chọn vị trí.','What you need from work','Identify what you want an ordinary workday to look like before choosing a role.'],
 opportunity:['Tìm kiếm cơ hội','Nhận ra những cơ hội bạn dễ bỏ qua khi chỉ tìm việc theo chức danh quen thuộc.','Finding opportunities','Notice possibilities you might miss by looking only at familiar job titles.'],
 skills:['Hướng nghề và kỹ năng phù hợp','Đối chiếu thế mạnh của bạn với công việc hằng ngày để chọn hướng nghề đáng thử.','Career paths and skills','Compare your strengths with everyday tasks to decide which paths deserve a closer look.'],
 strain:['Những công việc dễ khiến bạn đuối sức','Nhận diện điều có thể khiến bạn kiệt sức ngay cả khi bạn làm tốt công việc đó.','When a role wears you down','Spot demands that may drain you even in a role you perform well.'],
 options:['Những lối đi khác trong nghề','Khám phá lựa chọn nào vẫn tận dụng được thế mạnh của bạn nếu con đường hiện tại không phù hợp.','Alternative career paths','Explore where else your strengths could be useful if your current path feels wrong.'],
 independent:['Tự làm chủ công việc','Cân nhắc sự tự do bạn mong muốn cùng những trách nhiệm đi kèm khi làm việc độc lập.','Working for yourself','Weigh the freedom you want against the responsibilities of working independently.'],
 first:['Bước đầu trong sự nghiệp','Nhận ra điều đáng ưu tiên ở công việc đầu tiên để có thêm cơ hội phát triển.','Getting a foothold','Decide what to prioritise in your first job to give yourself room to grow.'],
 roles:['Vai trò của bạn trong tập thể','Nhận ra lúc bạn giúp cả nhóm tiến lên và lúc bạn đang ôm quá nhiều việc.','Your role on a team','Notice when you help others move forward and when you take on too much.'],
 employee:['Khi bạn nhận nhiệm vụ','Nhận ra kiểu giao việc và phản hồi giúp bạn phát huy năng lực.','Working with a manager','Identify the kind of direction and feedback that helps you do your best work.'],
 peer:['Khi bạn là đồng nghiệp','Nhìn lại cách bạn chia sẻ công việc để tránh những hiểu lầm trong nhóm.','Working alongside peers','Spot how misunderstandings can arise when you divide up a task.'],
 manager:['Khi bạn quản lý một nhóm','Nhận diện khi nào cách bạn hỗ trợ nhân viên có thể làm họ ngại chủ động.','Managing a team','See when your efforts to support others could discourage initiative.'],
 analyst:['Làm việc với nhóm Phân tích','Học cách trao đổi khi một đồng đội liên tục chất vấn lập luận của bạn.','Working with Analysts','Explore how to respond when a teammate keeps challenging your reasoning.'],
 diplomat:['Làm việc với nhóm Ngoại giao','Tìm tiếng nói chung khi một quyết định hợp lý vẫn khiến đồng đội băn khoăn về tác động tới mọi người.','Working with Diplomats','Find common ground when a practical decision raises concerns about its impact on people.'],
 sentinel:['Làm việc với nhóm Canh gác','Tìm cách thống nhất quy trình và trách nhiệm khi mỗi người có tiêu chuẩn riêng.','Working with Sentinels','Agree on routines and responsibilities when your standards differ.'],
 explorer:['Làm việc với nhóm Thám hiểm','Biết cách phối hợp với người thích thử ngay và điều chỉnh trong lúc làm.','Working with Explorers','Learn to collaborate with someone who prefers to start now and adapt along the way.'],
 end:['Nhìn lại lựa chọn nghề nghiệp','Chọn một điều bạn muốn kiểm chứng trước khi quyết định theo đuổi một hướng nghề.','Revisiting your career choices','Choose one assumption to test before committing to a career path.'],
 growth:['Bạn muốn thay đổi điều gì?','Nhìn lại điều khiến một mục tiêu phát triển có ý nghĩa với riêng bạn.','What do you want to change?','Discover what makes a personal goal meaningful to you.'],
 motive:['Động lực phát triển','Nhận ra điều giúp bạn tiếp tục sau khi sự hào hứng ban đầu qua đi.','What keeps you going','Recognise what sustains your effort once the initial excitement fades.'],
 esteem:['Cảm nhận về giá trị bản thân','Nhận ra lúc một lời chê hay một kết quả kém khiến bạn nghi ngờ giá trị của chính mình.','Self-esteem','Notice when a setback or a critical comment starts to shape how you value yourself.'],
 respect:['Lòng tự trọng','Xác định điều bạn muốn giữ vững khi phải lựa chọn giữa nguyên tắc riêng và kỳ vọng của người khác.','Self-respect','Identify what to stand by when your principles clash with other people’s expectations.'],
 confidence:['Sự tự tin','Phân biệt lúc bạn cần luyện thêm một kỹ năng với lúc bạn đã sẵn sàng nhưng còn ngần ngại.','Self-confidence','Tell when a skill needs more practice and when self-doubt is holding you back.'],
 evolve:['Thay đổi những thói quen cũ','Nhận ra một thói quen từng giúp bạn thành công nhưng nay có thể cản bước bạn.','Personal change','Spot a habit that once served you well but may now be getting in your way.'],
 responsibility:['Trách nhiệm với bản thân','Làm rõ phần bạn có thể thay đổi sau một lần thất bại để tránh tự trách mình về mọi chuyện.','Personal responsibility','Separate what you can change after a setback from what was outside your control.'],
 determine:['Quyền tự quyết','Nhìn ra đâu là mục tiêu của bạn và đâu là điều bạn theo đuổi vì người khác mong đợi.','Self-determination','Distinguish your own goals from those you pursue to meet other people’s expectations.'],
 adapt:['Khả năng điều chỉnh','Tìm cách thay đổi phản ứng quen thuộc khi hoàn cảnh không còn như bạn dự tính.','Adapting to change','Explore a different response when circumstances no longer match your expectations.'],
 recognition:['Ghi nhận chính mình','Nhìn thấy đóng góp của bạn ngay cả khi chưa ai lên tiếng ghi nhận.','Recognising your contribution','Learn to give yourself credit even when others have not noticed your efforts.'],
 obstacle:['Điều thường khiến bạn mắc kẹt','Phát hiện một kiểu phản ứng dễ lặp lại mỗi khi bạn gặp trở ngại.','Recurring obstacles','Identify a response you tend to repeat whenever progress stalls.'],
 strength:['Phát huy thế mạnh','Chọn một tình huống cụ thể để thử vận dụng sở trường theo cách mới.','Using your strengths','Identify a situation where you can put a familiar strength to a new use.'],
 social:['Ứng xử trong giao tiếp','Nhận ra khi nào sự thẳng thắn giúp giải quyết vấn đề và khi nào nên chậm lại để lắng nghe.','Interpersonal skills','Notice when directness helps and when it pays to pause and listen.'],
 plan:['Lập kế hoạch','Tìm cách chuẩn bị cho việc quan trọng mà vẫn chừa chỗ để ứng biến.','Planning','Prepare for what matters while leaving room to improvise.'],
 spontaneous:['Khả năng ứng biến','Phân biệt cơ hội nên nắm bắt ngay với quyết định đáng dành thêm thời gian.','Spontaneity','Distinguish an opportunity worth seizing now from a decision worth sleeping on.'],
 quick:['Phản ứng nhanh','Nhận biết khi nào phản ứng đầu tiên đáng tin và khi nào cần kiểm tra thêm.','Thinking on your feet','Recognise when to trust your first reaction and when to check it.'],
 emotion:['Cảm xúc và hành động','Nhìn lại ảnh hưởng của cảm xúc nhất thời lên lựa chọn của bạn.','Emotions and action','See how a passing feeling can influence a lasting decision.'],
 reflection:['Bước tiếp theo của bạn','Chọn một thay đổi vừa sức và nhận ra dấu hiệu cho thấy bạn đang tiến bộ.','Your next step','Choose a manageable change and decide how you will recognise progress.'],
 bonds:['Điều bạn cần trong một mối quan hệ','Gọi tên điều khiến bạn cảm thấy gần gũi và được thấu hiểu.','What makes you feel close','Identify what helps you feel understood and connected.'],
 love:['Tình yêu','Hiểu vì sao cách bạn thể hiện sự quan tâm đôi khi lại khác điều người ấy mong đợi.','Romantic relationships','Discover why the care you show may differ from what your partner hopes to receive.'],
 friends:['Tình bạn','Nhận ra cách duy trì tình bạn khi hai người cần những mức độ gần gũi khác nhau.','Friendships','Explore how to stay friends when you need different amounts of closeness and space.'],
 parenting:['Nuôi dạy con qua từng giai đoạn','Nhìn lại khi nào con cần bạn hướng dẫn và khi nào con cần thêm quyền tự quyết.','Parenting through different stages','Consider when children need guidance and when they need more independence.'],
 child:['Khi tính cách của con khác bạn','Tìm cách điều chỉnh kỳ vọng và lời động viên theo cách con tiếp nhận.','When your child differs from you','Adapt your expectations and encouragement to the way your child responds.'],
 connection:['Gắn kết với người thân','Chọn một điều bạn muốn làm khác đi trong cuộc trò chuyện tiếp theo với người thân.','Staying connected','Choose one thing to do differently in your next conversation with someone close.']
};

// Keep publication notices out of every reader and administrator response.
// Match labels, not generic words such as "license" in an example about driving.
const publication=/(?<!\p{L})(?:neris|n[\s.\-]+e[\s.\-]+r[\s.\-]+i[\s.\-]+s)\b|©|\(\s*c\s*\)\s*\d{4}|copy[\s-]*right|all\s+rights\s+reserved|16\s*personalities|bản\s*quyền|tác\s*quyền|quyền\s+tác\s+giả|bảo\s+lưu\s+mọi\s+quyền|mọi\s+quyền\s+được\s+bảo\s+lưu|no part of this (?:publication|document)|licensed (?:to|for distribution)|không được (?:sao chép|tái bản)/iu;
export function readerText(text){
 const normalized=text.normalize('NFKC').replace(/[\u00ad\u200b-\u200f\ufeff]/gu,'');
 return publication.test(normalized)?'':text;
}

function insideLine(line,offset){
 if(offset===-1){
  const at=line.indexOf(')');
  if(at<0)throw Error('Missing list delimiter');
  return at+1;
 }
 const boundary=Array.from(line.matchAll(/[.!?](?=\s+)/gu))[offset-1];
 if(!boundary)throw Error('Missing sentence delimiter');
 return boundary.index+1;
}

// Walk each section once, carrying the current chapter across physical pages.
// The PDF's margin title may correspond to the middle of a translated line.
export function assignChapters(prepared,marks,lang){
 const chapters=[];
 let next=0;
 for(const [page,[text,roles]] of prepared.entries()){
  let batch=[],style='';
  function flush(){
   if(batch.length)chapters.at(-1)[1].push([batch.join('\n'),style]);
   batch=[];style='';
  }
  function add(line,role){
   if(role==='x')return;
   const clean=readerText(line.trim());
   if(clean){batch.push(clean);style+=role||'p'}
  }
  for(const [line,source] of text.split('\n').entries()){
   let mark=marks[next];
   let body=source,role=roles[line];
   while(mark&&mark[1]===page&&mark[lang==='vi'?3:2]===line){
    const [key,,,,offset]=mark;
    if(offset===-1||(offset&&lang==='vi')){
     const at=insideLine(body,offset);
     add(body.slice(0,at),role);
     body=body.slice(at);
     role=offset===-1?'h':'p';
    }
    flush();
    chapters.push([key,[]]);
    mark=marks[++next];
   }
   add(body,role);
  }
  flush();
 }
 if(next!==marks.length)throw Error('Unexpected guide layout');
 return chapters;
}

function sectionChapters(profile,guide,lang,i){
 const pages=guide[lang][i].flatMap(([,texts])=>texts);
 const marks=starts[profile][i];
 const prepared=preparePages(profile,i,lang,pages);
 if(layout[profile][i].split(' ').length===pages.length&&
    marks.every(([,j,en,vi])=>prepared[j]?.[0].split('\n').length>(lang==='vi'?vi:en))){
  return assignChapters(prepared,marks,lang);
 }
 // Short custom editions can have only major, explicitly labelled chapters.
 const groups=i===2?relationships(profile,guide,lang):[[marks[0][0],pages]];
 return groups.map(([key,items])=>[key,items.map(p=>[p.split('\n').map(readerText).filter(Boolean).join('\n'),'']).filter(([p])=>p)]);
}

function relationships(profile,guide,lang){
 const keys={'Introduction':'bonds','Romantic Relationships':'love','Friendships':'friends','Parenthood':'parenting','Final Words':'connection'};
 const groups=[];
 guide.en[2].forEach(([title],i)=>{
  const base=title.split('·')[0].trim();
  let key=keys[base];
  if(!key)throw Error('Unrecognised relationship chapter');
  if(key==='parenting'&&['Virtuoso','Adventurer','Entrepreneur','Entertainer'].includes(profile))key='child';
  if(groups.at(-1)?.[0]!==key)groups.push([key,[]]);
  groups.at(-1)[1].push(...guide[lang][2][i][1]);
 });
 return groups;
}

// Bound the preview on the server before serialising either language. A partial
// chapter ends at the last complete sentence within its independent word budget.
function excerpt(pages){
 const text=pages.join('\n');
 const words=Array.from(text.matchAll(/\S+/gu),m=>m.index);
 const limit=words[Math.floor(words.length*0.3)]??0;
 const prefix=text.slice(0,limit).trimEnd();
 const ends=[...prefix.matchAll(/[.!?…][”’"')\]]*(?=\s|$)/gu)];
 const last=ends.at(-1);
 return last?last.index+last[0].length:0;
}

export function guideForReader(profile,guide,unlocked){
 if(!Object.hasOwn(starts,profile))throw Error('Unknown profile');
 return Object.fromEntries(['vi','en'].map(lang=>{
  const sections=guide[lang].map((_,i)=>{
   const groups=sectionChapters(profile,guide,lang,i);
   let remaining=unlocked?Infinity:i===2?0:excerpt(groups.flatMap(([,items])=>items.map(([p])=>p)));
   return groups.map(([key,chapter])=>{
    const [title,benefit]=topics[key].slice(lang==='vi'?0:2);
    const length=chapter.map(([p])=>p).join('\n').length;
    const allowed=[],styles=[];
    const status=remaining>=length?'open':remaining>0?'partial':'locked';
    for(const [page,roles] of chapter){
     if(remaining<=0)break;
     const part=page.slice(0,remaining).trimEnd();
     if(part){
      allowed.push(lang==='vi'?englishNames(profile,part):part);
      styles.push(roles.slice(0,part.split('\n').length));
     }
     remaining-=page.length+1;
    }
    return [title,allowed,benefit,status,styles];
   });
  });
  return [lang,sections];
 }));
}
