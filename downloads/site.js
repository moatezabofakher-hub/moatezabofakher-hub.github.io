'use strict';
const icons={
 grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.4"/>',
 support:'<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 12h2a2 2 0 0 1 2 2v3a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 1-2Zm16 0h-2a2 2 0 0 0-2 2v3a1 1 0 0 0 1 1h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-1-2ZM18 18c-.5 2-2.5 3-5 3"/>',
 android:'<path d="m7 4 1.6 2.4m8.4-2.4-1.6 2.4M4 13a8 8 0 0 1 16 0v2H4zm2 5h12" /><circle cx="8.7" cy="10.6" r=".75" fill="currentColor" stroke="none"/><circle cx="15.3" cy="10.6" r=".75" fill="currentColor" stroke="none"/>',
 windows:'<path d="M2.5 4.5 11 3.3v8H2.5zm10.2-1.4L21.5 2v9.3h-8.8zm-10.2 9.7H11v8l-8.5-1.2zm10.2 0h8.8V22l-8.8-1.2z" stroke="none" fill="currentColor"/>',
 download:'<path d="M12 3v11m-4-4 4 4 4-4M4 16v4h16v-4"/>',book:'<path d="M3 5c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2zM12 7v14"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>'
};
function svg(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+(icons[key]||'')+'</svg>';}
function icon(key){const e=document.createElement('span');e.className='ico';e.innerHTML=svg(key);e.setAttribute('aria-hidden','true');return e;}
const productInfo={
 main:{description:'التطبيق المخصّص لصاحب العمل أو المحاسب. يجمع فواتير البيع والشراء وحركة المواد وحسابات العملاء والموردين، ويستقبل عمليات موظفي البيع عبر الشبكة المحلية.',features:['إدارة المبيعات والمشتريات والصناديق والمستودعات.','مراجعة حركة المادة وأرصدة الحسابات والتقارير.','ربط موظفي البيع وتحديد المستودع والصلاحيات لكل موظف.'],targets:[['main-android','android','أندرويد'],['main-win64','windows','ويندوز 64 بت']]},
 employee:{description:'نقطة عمل للبائع مرتبطة بالتطبيق الرئيسي. يعمل الموظف من المستودع والصندوق المخصّصين له، وتسجّل عملياته ضمن الصلاحيات التي يحدّدها صاحب العمل.',features:['إدخال فواتير المبيعات ومردوداتها واستخدام الباركود.','متابعة المواد المتاحة وتسجيل المقبوضات المسموح بها.','مزامنة العمليات مع الرئيسي على الموبايل أو الكمبيوتر.'],targets:[['employee-android','android','أندرويد'],['employee-win64','windows','ويندوز 64 بت'],['employee-win32','windows','ويندوز 32 بت']]},
 guarantee:{description:'تطبيق لإدارة الضمان الزراعي ومتابعة المشروع خلال الموسم. يسجّل المحصول والتسليم والمصاريف، ويبيّن حصة المالك والمستثمر في مشاريع التفاح والزيتون.',features:['تسجيل كميات المحصول والفرز والتسليم والمبيعات.','متابعة الورش وأجور العاملين ومصاريف الموسم.','مراجعة حسابات المالكين والمستثمرين وتقارير المشاريع.'],targets:[['guarantee-android','android','أندرويد'],['guarantee-win64','windows','ويندوز 64 بت']]}
};
for(const n of document.querySelectorAll('[data-icon]'))n.innerHTML=svg(n.dataset.icon);
const cards=[...document.querySelectorAll('[data-app]')]; const modal=document.getElementById('detail');
let platform='all', active='',catalog=null,fetchFailed=false,requestCount=0, opener=null,previousOverflow='';
function element(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function paintBadges(){for(const card of cards){const area=card.querySelector('.platforms'),p=productInfo[card.dataset.app];area.replaceChildren();const types=[...new Set(p.targets.map(t=>t[1]))].filter(t=>platform==='all'||t===platform);for(const t of types){const i=icon(t);area.append(i);}area.setAttribute('aria-label',types.map(t=>t==='android'?'أندرويد':'ويندوز').join(' و'));}}
function selectFilter(p){
 platform=p;for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===p));
 for(const c of cards){const targets=productInfo[c.dataset.app].targets;if(!catalog||p==='all'){c.hidden=false;continue;}c.hidden=!targets.some(t=>t[1]===p&&catalog[t[0]]);}
 let n=document.getElementById('filter-empty');if(!n){n=element('p','filter-message');n.id='filter-empty';n.setAttribute('role','status');document.querySelector('#apps-grid').after(n);}
 const count=cards.filter(c=>!c.hidden).length;
 n.hidden=!!count;n.textContent=count?'':'لا توجد ملفات منشورة لهذا النظام حالياً. اختر «الكل» للتعرّف على التطبيقات.';paintBadges();if(active)showFiles();
}
function prettySize(bytes){return new Intl.NumberFormat('ar',{maximumFractionDigits:1}).format(bytes/1048576)+' م.ب';}
function showFiles(){
 const wrap=document.getElementById('downloads');wrap.replaceChildren();
 if(!catalog){const text=element('p','dl-meta',fetchFailed?'تعذّر تحميل قائمة الإصدارات.':'جارٍ قراءة الإصدارات…');wrap.append(text);if(fetchFailed){const b=element('button','retry','إعادة المحاولة');b.onclick=load;wrap.append(b);}return;}
 for(const [key,sys,title] of productInfo[active].targets.filter(t=>platform==='all'||t[1]===platform)){
  const row=element('div','dl-row'),body=element('div'),name=element('strong','dl-title');name.append(icon(sys),document.createTextNode(title));body.append(name);row.append(body);const r=catalog[key];
  if(r){const type=r.name.split('.').pop().toUpperCase();const meta=element('div','dl-meta');meta.append('الإصدار ',element('bdi','',r.version),' · ',prettySize(r.size),' · ',element('bdi','',type));body.append(meta);const a=element('a','dl-link');a.href=r.url;a.append(icon('download'),document.createTextNode('تنزيل'));a.setAttribute('aria-label','تنزيل '+document.getElementById('detail-title').textContent+' لنظام '+title);row.append(a);}
  else{row.append(element('span','pending','قيد التجهيز'));}wrap.append(row);
 }
}
function openDetails(id){
 const p=productInfo[id],card=document.querySelector('[data-app="'+id+'"]');if(!p||!card)return; if(!modal.open){opener=card;previousOverflow=document.body.style.overflow;}
 active=id;modal.className='detail-'+id;document.getElementById('detail-domain').textContent=card.querySelector('.domain').textContent;document.getElementById('detail-title').textContent=card.querySelector('h3').textContent;document.getElementById('detail-copy').textContent=p.description;document.getElementById('detail-icon').src=card.querySelector('img').getAttribute('src');document.getElementById('detail-features').replaceChildren(...p.features.map(x=>element('li','',x)));showFiles();
 if(!modal.open)modal.showModal();document.body.style.overflow='hidden';document.querySelector('.detail-scroll').scrollTop=0;
}
function closeDetails(){if(!modal.open)return;modal.close();document.body.style.overflow=previousOverflow;active='';if(opener&&!opener.hidden)opener.focus({preventScroll:true});}
function dismiss(){if(history.state?.tiqModal)history.back();else{history.replaceState(null,'','#apps');closeDetails();}}
function route(){const k=location.hash.slice(1);if(Object.hasOwn(productInfo,k))openDetails(k);else closeDetails();}
async function load() {
 const seq=++requestCount;
 fetchFailed=false;
 try {
  const releases=await TiqanyReleases.load(snapshot=>{
   if(seq===requestCount){catalog=snapshot;selectFilter(platform);}
  });
  if(seq===requestCount){catalog=releases;selectFilter(platform);}
 } catch {
  if(seq===requestCount){fetchFailed=true;if(active)showFiles();}
 }
}

for(const card of cards){card.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();const id=card.dataset.app;if(location.hash!=='#'+id)history.pushState({tiqModal:true},'','#'+id);openDetails(id);});}
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>selectFilter(b.dataset.filter);
document.getElementById('close-detail').onclick=dismiss;modal.addEventListener('cancel',e=>{e.preventDefault();dismiss();});modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss();}});
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);selectFilter('all');route();load();
