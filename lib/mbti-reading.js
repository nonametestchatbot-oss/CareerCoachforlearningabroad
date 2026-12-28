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
   if(cut)parts[last]=parts[last].replace(/\s+(?:Giới thiệu|Lời giới thiệu|Mở đầu|Lời kết|Phần kết luận|Con đường học thuật|Tình bạn|Các mối quan hệ lãng mạn)$/u,'');
  }
  return [parts.join('\n'),roles];
 });
}

// Page numbers in the original guides (cover and contents excluded from the reader).
// A topic starts on its first page. Group topics sharing a page, preserving every page once.
const outlines={
 Architect:['3intro 5learn 11school 16choice 22college 27life 33career 36opportunity 38skills 40strain 42options 45analyst 50diplomat 55sentinel 60explorer 66end','3growth 5motive 6esteem 11respect 16confidence 21evolve 26responsibility 32reflection'],
 Logician:['3intro 4learn 9school 15choice 20college 25life 31career 33skills 35strain 37options 39analyst 45diplomat 50sentinel 54explorer 60end','3growth 6motive 8esteem 13respect 18confidence 22evolve 27responsibility 33reflection'],
 Commander:['3intro 5learn 10school 15choice 20college 26life 32career 34opportunity 37skills 39strain 41options 43analyst 50diplomat 55sentinel 60explorer 67end','3growth 6motive 7esteem 12respect 17confidence 22evolve 27responsibility 33reflection'],
 Debater:['3intro 5learn 10school 15choice 21college 25life 32career 35skills 39independent 40strain 41analyst 47diplomat 53sentinel 58explorer 64end','3growth 6motive 9esteem 14respect 19confidence 24evolve 28responsibility 34reflection'],
 Advocate:['3intro 5learn 12school 17choice 22college 28life 34career 36skills 39options 40analyst 44diplomat 48sentinel 52explorer 57end','3growth 5motive 8esteem 13respect 16confidence 22evolve 26responsibility 31reflection'],
 Mediator:['3intro 5learn 10school 15choice 18college 24life 29career 30skills 35options 36employee 41peer 45manager 49analyst 54diplomat 59sentinel 63explorer 69end','3growth 5motive 6esteem 12respect 16confidence 20evolve 25responsibility 29reflection'],
 Protagonist:['3intro 4learn 9school 15choice 19college 22life 28skills 34strain 36options 38first 40roles 45analyst 49diplomat 53sentinel 57explorer 63end','3growth 6motive 7esteem 12respect 16confidence 21evolve 26responsibility 31reflection'],
 Campaigner:['3intro 5schoolfit 11learn 16school 22choice 27college 32life 39career 42opportunity 44skills 49strain 52options 56analyst 61diplomat 67sentinel 72explorer 78end','3growth 5motive 8esteem 12respect 18confidence 23evolve 28responsibility 33reflection'],
 Logistician:['4intro 6learn 12school 19choice 26college 30life 35career 39skills 42strain 44independent 46employee 48peer 50manager 52analyst 57diplomat 61sentinel 64explorer 69end','4growth 6esteem 9respect 12confidence 16responsibility 22determine 27adapt 30reflection'],
 Defender:['3intro 5learn 10school 16choice 19college 23life 27career 31skills 34strain 35options 38analyst 42diplomat 46sentinel 49explorer 53end','3growth 5motive 6esteem 10respect 13confidence 16evolve 18responsibility 24reflection'],
 Executive:['3intro 5learn 11school 17choice 22college 26life 31career 32skills 34analyst 38diplomat 42sentinel 45explorer 50end','3growth 5motive 6esteem 10respect 14confidence 18evolve 20responsibility 25reflection'],
 Consul:['3intro 4learn 10school 14choice 19college 24life 29career 31skills 32employee 36peer 39manager 42analyst 47diplomat 51sentinel 55explorer 60end','3growth 5responsibility 9determine 12adapt 15recognition 19reflection'],
 Virtuoso:['3intro 5learn 8school 10choice 11college 14career 15skills 18strain 20first 22analyst 25diplomat 28sentinel 31explorer 35end','3growth 5motive 6esteem 7respect 9confidence 11obstacle 13strength 16reflection'],
 Adventurer:['3intro 5learn 7school 10collegechoice 13career 16skills 20options 21first 23analyst 25diplomat 28sentinel 30explorer 34end','3growth 6esteem 8respect 10confidence 12strength 14obstacle 17reflection'],
 Entrepreneur:['3intro 5learn 8school 10collegechoice 13career 16skills 20options 21first 23analyst 26diplomat 29sentinel 32explorer 36end','4growth 5motive 6esteem 11respect 17confidence 21social 25plan 29spontaneous 34reflection'],
 Entertainer:['3intro 5learn 8school 10choice 11college 14career 18skills 22options 23first 24analyst 27diplomat 31sentinel 34explorer 38end','4growth 6motive 7esteem 9respect 11confidence 13social 15quick 16emotion 18reflection']
};

// Each entry pairs an editorial heading and a concrete reader benefit in each language.
const topics={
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

function partition(profile,section,pages){
 const marks=outlines[profile][section].split(' ').map(entry=>{
  const [,page,key]=entry.match(/^(\d+)([a-z]+)$/);
  return [Number(page),key];
 });
 const first=marks[0][0];
 return marks.map(([start,key],i)=>[key,pages.slice(start-first,marks[i+1]?marks[i+1][0]-first:pages.length)]);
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
 if(!Object.hasOwn(outlines,profile))throw Error('Unknown profile');
 return Object.fromEntries(['vi','en'].map(lang=>{
  const sections=guide[lang].map((part,i)=>{
   const pages=part.flatMap(([,texts])=>texts);
   const groups=i===2?relationships(profile,guide,lang):partition(profile,i,pages);
   const prepared=preparePages(profile,i,lang,pages);
   let cursor=0;
   let remaining=unlocked?Infinity:i===2?0:excerpt(prepared.map(([p])=>p));
   return groups.map(([key,all])=>{
    const [title,benefit]=topics[key].slice(lang==='vi'?0:2);
    const chapter=prepared.slice(cursor,cursor+all.length);
    cursor+=all.length;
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
