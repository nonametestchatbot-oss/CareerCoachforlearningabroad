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
 learnreview:['Nhìn lại hành trình học tập','Chọn cách học giúp bạn tiếp tục tiến bộ khi môi trường và mục tiêu thay đổi.','Looking back at your education','As your goals change, which study habits will still serve you and which could you adapt?'],
 teamwork:['Cách bạn phối hợp trong công việc','Nhận ra vì sao hai người cùng muốn làm tốt một việc lại có thể bất đồng về cách làm.','One goal, different ways to reach it','Find out why two people who want the same result can have very different ideas about how to get there.'],
 workreview:['Phát huy thế mạnh trong công việc','Nhìn lại cách bạn đóng góp và điều cần điều chỉnh khi làm việc cùng người khác.','What you bring to work','Take stock of your contribution and one thing you could change about how you work with others.'],
 intro:['Điều bạn tìm kiếm khi chọn nghề','Nhìn lại điều khiến bạn thấy công sức học tập và làm việc của mình xứng đáng.','What makes the effort worth it?','Explore what makes your time and effort feel well spent at school and at work.'],
 schoolfit:['Thế mạnh và trở ngại khi học','Nhận ra lúc nào sự hào hứng giúp bạn học nhanh và lúc nào nó kéo bạn đi quá nhiều hướng.','How excitement shapes your study habits','Notice when excitement helps you focus and when too many interests pull you away from the task.'],
 learn:['Cách bạn học hiệu quả','Tìm cách tiếp cận một môn khó dựa trên điều thường khơi dậy sự tò mò của bạn.','Your way into a difficult subject','Use what sparks your curiosity to get started with material you find hard.'],
 school:['Những năm trung học','Nhận ra tình huống ở lớp khiến bạn mất động lực dù vẫn có khả năng học tốt.','Motivation in high school','What happens in class when you lose interest in a subject you usually do well in?'],
 choice:['Đi làm hay học tiếp?','Cân nhắc điều bạn sẽ học được từ trải nghiệm đi làm và thời điểm nên vào đại học.','Start a job or go to college?','Compare what you could learn on the job with what you could gain by going straight to college.'],
 college:['Khi bạn vào đại học','Hình dung những thay đổi về cách học và mức độ tự chủ mà bạn cần chuẩn bị.','Setting your own schedule at college','Think through what will change about studying once you decide how to spend your day.'],
 collegechoice:['Chọn đại học hay trải nghiệm thực tế?','Cân nhắc môi trường nào cho bạn nhiều cơ hội thử sức và học từ trải nghiệm.','Choosing where to learn by doing','Look at how much practical experience you could get at college or in a job.'],
 life:['Học tiếp sau khi ra trường','Tìm động lực trau dồi kỹ năng mới khi không còn điểm số hay kỳ thi thúc đẩy.','Learning beyond the classroom','Once exams are over, what will keep you interested in building new skills?'],
 career:['Điều bạn cần ở một công việc','Xác định điều bạn muốn có trong một ngày làm việc bình thường trước khi chọn vị trí.','The workday you want','Picture a typical day you would enjoy before you decide which role to pursue.'],
 opportunity:['Tìm kiếm cơ hội','Nhận ra những cơ hội bạn dễ bỏ qua khi chỉ tìm việc theo chức danh quen thuộc.','Looking beyond job titles','See what you might overlook when you search only for roles you already know by name.'],
 skills:['Hướng nghề và kỹ năng phù hợp','Đối chiếu thế mạnh của bạn với công việc hằng ngày để chọn hướng nghề đáng thử.','Matching your skills to a career','Start with the tasks you would do each day and see where your strengths fit.'],
 strain:['Những công việc dễ khiến bạn đuối sức','Nhận diện điều có thể khiến bạn kiệt sức ngay cả khi bạn làm tốt công việc đó.','The cost of a demanding role','Identify the parts of a job that can leave you exhausted even when your work is good.'],
 options:['Những lối đi khác trong nghề','Khám phá lựa chọn nào vẫn tận dụng được thế mạnh của bạn nếu con đường hiện tại không phù hợp.','Other ways to use your skills','If your current career feels like a poor fit, look for another place to use what you do well.'],
 independent:['Tự làm chủ công việc','Cân nhắc sự tự do bạn mong muốn cùng những trách nhiệm đi kèm khi làm việc độc lập.','The choices that come with self-employment','Consider which responsibilities you would take on in exchange for more freedom at work.'],
 first:['Bước đầu trong sự nghiệp','Nhận ra điều đáng ưu tiên ở công việc đầu tiên để có thêm cơ hội phát triển.','Choosing your first role','Decide what to look for in an early job that will help you grow.'],
 roles:['Vai trò của bạn trong tập thể','Nhận ra lúc bạn giúp cả nhóm tiến lên và lúc bạn đang ôm quá nhiều việc.','Your place in the team','Learn to tell when you are helping a colleague move forward and when you are doing too much yourself.'],
 employee:['Khi bạn nhận nhiệm vụ','Nhận ra kiểu giao việc và phản hồi giúp bạn phát huy năng lực.','Getting the guidance you need','Find out which instructions and feedback from a manager help you work well.'],
 peer:['Khi bạn là đồng nghiệp','Nhìn lại cách bạn chia sẻ công việc để tránh những hiểu lầm trong nhóm.','Sharing work with colleagues','See where you and a colleague might misunderstand each other as you split up the work.'],
 manager:['Khi bạn quản lý một nhóm','Nhận diện khi nào cách bạn hỗ trợ nhân viên có thể làm họ ngại chủ động.','Helping people take initiative','Consider when stepping in to help could make it harder for someone to act on their own.'],
 analyst:['Làm việc với nhóm Phân tích','Học cách trao đổi khi một đồng đội liên tục chất vấn lập luận của bạn.','Teaming up with Analysts','Think through what to say when a colleague keeps questioning how you reached a conclusion.'],
 diplomat:['Làm việc với nhóm Ngoại giao','Tìm tiếng nói chung khi một quyết định hợp lý vẫn khiến đồng đội băn khoăn về tác động tới mọi người.','Teaming up with Diplomats','Explore how to reach agreement when a practical choice may have a human cost.'],
 sentinel:['Làm việc với nhóm Canh gác','Tìm cách thống nhất quy trình và trách nhiệm khi mỗi người có tiêu chuẩn riêng.','Teaming up with Sentinels','Work out who will do what and how to handle routine tasks when your standards differ.'],
 explorer:['Làm việc với nhóm Thám hiểm','Biết cách phối hợp với người thích thử ngay và điều chỉnh trong lúc làm.','Teaming up with Explorers','See how to work with a teammate who wants to try an idea first and refine it as you go.'],
 end:['Nhìn lại lựa chọn nghề nghiệp','Chọn một điều bạn muốn kiểm chứng trước khi quyết định theo đuổi một hướng nghề.','Before you choose a career','Pick one belief about a possible career to check before you commit to it.'],
 growth:['Bạn muốn thay đổi điều gì?','Nhìn lại điều khiến một mục tiêu phát triển có ý nghĩa với riêng bạn.','A change that matters to you','Look at why a goal feels worth pursuing in your own life.'],
 motive:['Động lực phát triển','Nhận ra điều giúp bạn tiếp tục sau khi sự hào hứng ban đầu qua đi.','Motivation beyond the first few days','What helps you keep working towards a goal when it no longer feels new?'],
 esteem:['Cảm nhận về giá trị bản thân','Nhận ra lúc một lời chê hay một kết quả kém khiến bạn nghi ngờ giá trị của chính mình.','How you see your own worth','Recognise when a disappointment or a critical remark starts to affect how you feel about yourself.'],
 respect:['Lòng tự trọng','Xác định điều bạn muốn giữ vững khi phải lựa chọn giữa nguyên tắc riêng và kỳ vọng của người khác.','Staying true to your principles','Decide which values to stand by when someone expects you to act against them.'],
 confidence:['Sự tự tin','Phân biệt lúc bạn cần luyện thêm một kỹ năng với lúc bạn đã sẵn sàng nhưng còn ngần ngại.','Trusting your abilities','Do you need more practice, or are you ready but still unsure of yourself?'],
 evolve:['Thay đổi những thói quen cũ','Nhận ra một thói quen từng giúp bạn thành công nhưng nay có thể cản bước bạn.','When old habits stop helping','Look for something that used to work well for you and now gets in the way.'],
 responsibility:['Trách nhiệm với bản thân','Làm rõ phần bạn có thể thay đổi sau một lần thất bại để tránh tự trách mình về mọi chuyện.','What you can take responsibility for','After a setback, sort out what you can do differently and what you had no control over.'],
 determine:['Quyền tự quyết','Nhìn ra đâu là mục tiêu của bạn và đâu là điều bạn theo đuổi vì người khác mong đợi.','Choosing your own goals','Whose expectations are you trying to meet when you choose a goal?'],
 adapt:['Khả năng điều chỉnh','Tìm cách thay đổi phản ứng quen thuộc khi hoàn cảnh không còn như bạn dự tính.','When plans meet a new reality','Consider how else you might respond when events take an unexpected turn.'],
 recognition:['Ghi nhận chính mình','Nhìn thấy đóng góp của bạn ngay cả khi chưa ai lên tiếng ghi nhận.','Giving yourself credit','Learn to notice your own efforts even when no one else mentions them.'],
 obstacle:['Điều thường khiến bạn mắc kẹt','Phát hiện một kiểu phản ứng dễ lặp lại mỗi khi bạn gặp trở ngại.','What happens when you get stuck','Look for a pattern in what you do each time you stop making progress.'],
 strength:['Phát huy thế mạnh','Chọn một tình huống cụ thể để thử vận dụng sở trường theo cách mới.','A new use for a familiar strength','Find another situation where a skill you already have could help.'],
 social:['Ứng xử trong giao tiếp','Nhận ra khi nào sự thẳng thắn giúp giải quyết vấn đề và khi nào nên chậm lại để lắng nghe.','Speaking up and listening','Learn when a direct answer helps and when the other person needs you to listen first.'],
 plan:['Lập kế hoạch','Tìm cách chuẩn bị cho việc quan trọng mà vẫn chừa chỗ để ứng biến.','Making plans with room to adjust','Decide what needs advance preparation and what you can work out as you go.'],
 spontaneous:['Khả năng ứng biến','Phân biệt cơ hội nên nắm bắt ngay với quyết định đáng dành thêm thời gian.','Act now or take more time?','Learn which chances call for a quick response and which choices can wait until tomorrow.'],
 quick:['Phản ứng nhanh','Nhận biết khi nào phản ứng đầu tiên đáng tin và khi nào cần kiểm tra thêm.','Your first response','Consider when to act on instinct and when to double-check your first impression.'],
 emotion:['Cảm xúc và hành động','Nhìn lại ảnh hưởng của cảm xúc nhất thời lên lựa chọn của bạn.','How feelings shape choices','Trace how a feeling that lasts a moment can affect a choice you live with much longer.'],
 reflection:['Bước tiếp theo của bạn','Chọn một thay đổi vừa sức và nhận ra dấu hiệu cho thấy bạn đang tiến bộ.','Putting one change into practice','Pick a change you can manage and name a sign that will tell you it is working.'],
 bonds:['Điều bạn cần trong một mối quan hệ','Gọi tên điều khiến bạn cảm thấy gần gũi và được thấu hiểu.','Feeling close to someone','What helps you feel that another person understands you and wants to connect?'],
 love:['Tình yêu','Hiểu vì sao cách bạn thể hiện sự quan tâm đôi khi lại khác điều người ấy mong đợi.','How you and your partner show love','Compare the ways you express care with what your partner hopes you will do.'],
 friends:['Tình bạn','Nhận ra cách duy trì tình bạn khi hai người cần những mức độ gần gũi khác nhau.','Making a friendship work','Find ways to stay close when one friend wants more time together and the other needs space.'],
 parenting:['Nuôi dạy con qua từng giai đoạn','Nhìn lại khi nào con cần bạn hướng dẫn và khi nào con cần thêm quyền tự quyết.','As your child grows','Consider when your child needs you to guide them and when they are ready to decide for themselves.'],
 child:['Khi tính cách của con khác bạn','Tìm cách điều chỉnh kỳ vọng và lời động viên theo cách con tiếp nhận.','When you and your child see things differently','Adjust what you expect and how you offer encouragement to suit the way your child responds.'],
 connection:['Gắn kết với người thân','Chọn một điều bạn muốn làm khác đi trong cuộc trò chuyện tiếp theo với người thân.','One conversation to try','Think of someone close to you and choose one change to make the next time you talk.']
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

// Apply private edits by chapter only after resolving the bilingual source
// boundaries. Preview lengths must use the same edition as the full reader.
function editedChapter(text,original){
 if(typeof text!=='string'||!text.trim())return original;
 const lines=[],styles=[];
 for(const raw of text.split('\n')){
  const line=raw.trim();
  const clean=readerText(line.replace(/^#\s*/u,''));
  if(!clean)continue;
  lines.push(clean);
  styles.push(line.startsWith('#')?'h':line.startsWith('•')?'b':line.startsWith('◦')?'s':'p');
 }
 return lines.length?[[lines.join('\n'),styles.join('')]]:original;
}

export function guideForReader(profile,guide,unlocked){
 if(!Object.hasOwn(starts,profile))throw Error('Unknown profile');
 return Object.fromEntries(['vi','en'].map(lang=>{
  const sections=guide[lang].map((_,i)=>{
   const groups=sectionChapters(profile,guide,lang,i).map(([key,original])=>[
    key,lang==='en'?editedChapter(guide.englishEdition?.[i]?.[key],original):original
   ]);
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
