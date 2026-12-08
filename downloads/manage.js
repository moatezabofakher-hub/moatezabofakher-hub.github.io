'use strict';
const byId = id => document.getElementById(id);
const updateForm = byId('update');
const targetInput = byId('target');
let repository;
function displayTag() {
  const version=byId('version').value.trim(),build=byId('build').value.trim();
  let tag='';
  try{tag=TiqanyReleases.tagFor(targetInput.value,version,build);}catch{}
  byId('tag-panel').hidden=!tag;
  byId('tag').value=tag;
  byId('copy-status').textContent='';
}
for(const input of [targetInput,byId('version'),byId('build')]) {
  input.addEventListener('input',displayTag);
  input.addEventListener('change',displayTag);
}
byId('copy-tag').addEventListener('click',async()=>{
  const input=byId('tag'),status=byId('copy-status');
  if(!input.value)return;
  try {
    await navigator.clipboard.writeText(input.value);
    status.textContent='تم نسخ وسم الإصدار.';
  } catch {
    input.focus();
    input.select();
    status.textContent='تم تحديد الوسم. اختر «نسخ» من قائمة جهازك أو اضغط Ctrl+C.';
  }
});
for(const [key,title] of Object.entries(TiqanyReleases.targets)) targetInput.add(new Option(title,key));
TiqanyReleases.configuration().then(config=>{
  repository=config.repository;
  const history=byId('history');
  history.href='https://github.com/'+repository+'/releases';
  history.hidden=false;
  byId('open').disabled=false;
}).catch(()=>{
  const status=byId('status');
  status.hidden=false;
  status.textContent='تعذّر فتح إعدادات التحديث. أعد تحميل الصفحة.';
});
targetInput.addEventListener('change',()=>{
 const key=targetInput.value;
 byId('hint').textContent='ارفع ملف '+(key.endsWith('-android')?'APK':key==='guarantee-win64'?'MSI أو EXE':'EXE')+' الموقّع المطابق للنسخة المختارة.';
});
updateForm.addEventListener('submit',event=>{
  event.preventDefault();
  if(!repository || !updateForm.reportValidity())return;
  const key=targetInput.value,version=byId('version').value.trim(),build=byId('build').value.trim();
  const releaseUrl=new URL('https://github.com/'+repository+'/releases/new');
  releaseUrl.searchParams.set('tag',TiqanyReleases.tagFor(key,version,build));
  releaseUrl.searchParams.set('title',TiqanyReleases.targets[key]+' '+version+(build?' · بناء '+build:''));
  location.assign(releaseUrl.href);
});
