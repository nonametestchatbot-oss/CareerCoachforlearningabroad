import { COUNTRY_PROFILES } from './country-profiles.js';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const date=value=>value?new Date(value).toLocaleString('vi-VN'):'—';
let session=null;
let userResults=[];
const selectedCountryIds=new Set();
const countryPicker=$('admin-country-picker');
const countryPickerGrid=$('admin-country-picker-grid');
const countryPickerToggle=$('admin-country-toggle');
const countrySearch=$('admin-country-search');
async function refresh() {
 try {
  session=JSON.parse(localStorage.getItem('linhCoachCrmSession')||'null');
  if(!session?.refreshToken)return false;
  const response=await fetch('/api/crm?action=auth-refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken:session.refreshToken})});
  const data=await response.json();if(!response.ok||!data.ok)return false;
  session={...session,...data,expiresAt:Date.now()+Number(data.expiresIn||3600)*1000};
  localStorage.setItem('linhCoachCrmSession',JSON.stringify(session));sessionStorage.setItem('linhCoachCrmSession',JSON.stringify(session));
  return true;
 } catch{return false;}
}
function cards(results) {
 return Object.values(results||{}).map(result=>`<article class="admin-axis"><div class="result-top"><div><h2>${esc(result.left)} — ${esc(result.right)}</h2><p class="result-meta">${esc(result.theme||'')}</p></div><strong class="admin-score">${esc(result.position??'—')}/100</strong></div><p>${esc(result.phrase||'')}</p><div class="admin-axis-grid"><div><strong>${esc(result.left)}</strong><p>${esc(result.leftDetail||'')}</p></div><div><strong>${esc(result.right)}</strong><p>${esc(result.rightDetail||'')}</p></div></div><p><strong>Gợi ý:</strong> ${esc(result.context||'')}</p></article>`).join('');
}
function countryLabel(profile) { return `${profile.nameVi||profile.nameEn} / ${profile.nameEn}`; }
function flag(iso2) { return String(iso2||'').toUpperCase().replace(/[A-Z]/g,letter=>String.fromCodePoint(127397+letter.charCodeAt(0))); }
function countryDistance(profile) {
 const pairs=userResults.filter(result=>Number.isFinite(Number(result.position))&&Number.isFinite(Number(profile.scores?.[result.key])));
 if(!pairs.length)return Infinity;
 return Math.sqrt(pairs.reduce((sum,result)=>sum+Math.pow(Number(result.position)-Number(profile.scores[result.key]),2),0)/pairs.length);
}
function countryScoreRows(profile,mini=false) {
 return userResults.map(result=>{
  const userScore=Math.max(0,Math.min(100,Number(result.position)||0));
  const countryScore=Math.max(0,Math.min(100,Number(profile.scores?.[result.key])||0));
  return `<div class="admin-country-profile-row"><span class="admin-country-axis-end">${mini?esc(result.key):esc(result.left)}</span><span class="admin-country-score-track" role="img" aria-label="Đối chiếu trục ${esc(result.key)}: hồ sơ ${esc(countryLabel(profile))} và kết quả người làm bài"><span class="admin-country-score-fill" style="width:${countryScore}%"></span><i class="admin-country-user-marker" style="left:${userScore}%"></i></span><span class="admin-country-axis-end">${mini?'':esc(result.right)}</span></div>`;
 }).join('');
}
function renderCountryPicker() {
 const query=countrySearch.value.trim().toLocaleLowerCase('vi');
 const visible=COUNTRY_PROFILES.filter(profile=>!query||`${profile.nameVi||''} ${profile.nameEn||''}`.toLocaleLowerCase('vi').includes(query));
 const atLimit=selectedCountryIds.size>=3;
 countryPickerGrid.innerHTML=visible.map(profile=>{
  const selected=selectedCountryIds.has(profile.id),disabled=atLimit&&!selected;
  return `<button class="admin-country-choice" type="button" data-country-id="${esc(profile.id)}" aria-pressed="${selected}" ${disabled?'disabled':''}><span class="admin-country-flag" aria-hidden="true">${flag(profile.iso2)}</span><span class="admin-country-name">${esc(profile.nameVi||profile.nameEn)}<br><span lang="en">${esc(profile.nameEn)}</span></span></button>`;
 }).join('')||'<p class="admin-muted">Không tìm thấy quốc gia phù hợp.</p>';
 countryPickerGrid.querySelectorAll('[data-country-id]').forEach(button=>button.addEventListener('click',()=>{
  const id=button.dataset.countryId;
  if(selectedCountryIds.has(id))selectedCountryIds.delete(id);
  else if(selectedCountryIds.size<3)selectedCountryIds.add(id);
  renderCountryPicker();renderCountryComparison();setCountryStatus();
 }));
}
function renderCountryComparison() {
 const selected=COUNTRY_PROFILES.filter(profile=>selectedCountryIds.has(profile.id));
 $('admin-country-results').innerHTML=selected.map(profile=>`<article class="admin-country-card"><h3>${flag(profile.iso2)} ${esc(countryLabel(profile))}</h3><div class="admin-country-profile-chart">${countryScoreRows(profile)}</div><div class="admin-country-chart-legend"><span><i class="admin-legend-country"></i> Hồ sơ quốc gia</span><span><i class="admin-legend-user"></i> Người làm bài</span></div></article>`).join('')||'<p class="admin-muted">Chọn một hoặc nhiều quốc gia để xem biểu đồ đối chiếu.</p>';
 const nearest=COUNTRY_PROFILES.map(profile=>({profile,distance:countryDistance(profile)})).filter(item=>Number.isFinite(item.distance)).sort((a,b)=>a.distance-b.distance).slice(0,3);
 $('admin-nearest-results').innerHTML=nearest.map((item,index)=>`<article class="admin-nearest-card"><header><span class="admin-nearest-rank">#${index+1}</span><span class="admin-nearest-name"><strong>${esc(countryLabel(item.profile))}</strong><small>Khoảng cách xu hướng: ${item.distance.toFixed(1)} điểm</small></span></header><div class="admin-country-profile-chart is-mini">${countryScoreRows(item.profile,true)}</div></article>`).join('');
}
function setCountryStatus(message='') {
 const remaining=3-selectedCountryIds.size;
 $('admin-country-status').textContent=message||`Đã chọn ${selectedCountryIds.size}/3 quốc gia. Mốc tham chiếu không mô tả mọi cá nhân trong nước.`;
}
(async()=>{
 try {
  session=JSON.parse(localStorage.getItem('linhCoachCrmSession')||'null');
  if(!session?.accessToken||!session?.refreshToken)throw new Error('Vui lòng đăng nhập lại Workspace quản trị.');
  const id=new URLSearchParams(location.search).get('id');
  if(!id)throw new Error('Thiếu mã kết quả.');
  const request=()=>fetch(`/api/admin-assessment-grants?attemptId=${encodeURIComponent(id)}`,{cache:'no-store',headers:{Authorization:`Bearer ${session.accessToken}`}});
  let response=await request();
  if(response.status===401&&await refresh())response=await request();
  const data=await response.json();
  if(!response.ok||!data.ok)throw new Error(data.error||'Không tải được kết quả.');
  const a=data.attempt, user=a.user||{};
  $('result-state').textContent='';
  $('result-content').hidden=false;
  userResults=Object.values(a.results||{});
  $('result-content').innerHTML=`<div class="result-top"><div><h1>Kết quả bài test gần nhất</h1><p class="result-meta"><strong>${esc(user.name||'Chưa có tên')}</strong> · ${esc(user.email)}<br>Hoàn thành: ${esc(date(a.submittedAt))}<br>Nhóm: ${a.profileType==='student'?'Học sinh / sinh viên':a.profileType==='professional'?'Người đi làm':'Chưa xác định'}</p></div><a class="assessment-button" href="/admin-assessment">Quay lại danh sách</a></div><div class="result-cards">${cards(a.results)||'<p>Chưa có dữ liệu kết quả.</p>'}</div>`;
  if(userResults.length&&COUNTRY_PROFILES.length){
   $('admin-country-section').hidden=false;
   for(const iso2 of ['US','GB','AU']){const profile=COUNTRY_PROFILES.find(item=>item.iso2===iso2);if(profile)selectedCountryIds.add(profile.id);}
   renderCountryPicker();
   renderCountryComparison();setCountryStatus();
  }
 } catch(error) {
  $('result-state').innerHTML=`<p class="admin-error">${esc(error.message||'Không tải được kết quả.')}</p><p><a href="/admin-assessment">Quay lại trang quản lý bài test</a></p>`;
 }
})();
countryPickerToggle?.addEventListener('click',()=>{countryPicker.hidden=!countryPicker.hidden;countryPickerToggle.setAttribute('aria-expanded',String(!countryPicker.hidden));});
countrySearch?.addEventListener('input',renderCountryPicker);
