import {MODULES,PARAMETERS,normalize,mergeRecords,archive,readArchive,parseCsv,csvTemplate,legacyRecords,getSeries,demoRecords,encryptArchive,decryptArchive} from './core.mjs';
import {ROLE_APPS,allowedModules,initialMode,assertAppRecords,selectWorkflow,workflowParameters,emissionEstimate} from './roles.mjs';
const $=id=>document.getElementById(id);
const form=$('reading');
const scope=document.body.dataset.scope||'all',allowed=allowedModules(scope),dedicated=scope!=='all';
const address=new URL(location.href),query=address.searchParams;
const reviewParams=new URLSearchParams(address.hash.slice(1));
const reviewLabel=key=>{const value=reviewParams.get(key)?.trim()||'';return dedicated&&value.length<=80&&!/[\u0000-\u001f\u007f]/.test(value)?value:'';};
const practiceLabel=reviewLabel('review-project');
const practiceJob=reviewLabel('review-job');
const practiceOperator=new Map([['technician-01','Technician 01'],['technician-02','Technician 02'],['supervisor-01','Supervisor 01']]).get(reviewParams.get('review-operator'))||'';

let mode=initialMode(scope,query.get('module'),document.body.dataset.start||'water');
let activeWorkflow=null,estimate=null;
const practicePlan=['monthly','annual'].includes(reviewParams.get('review-plan'))?reviewParams.get('review-plan'):'';
const industryKey={aquaculture:'aquaculture',carbon:'carbon-audits',climate:'climate-resilience',energy:'renewable-energy',farming:'urban-farming',waste:'waste-reduction',water:'water-quality',oxygen:'oxygen-security'}[scope];
const safeSlug=value=>value.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,36)||'practice';
const archivePrefix=(scope==='all'?'CRSS':'CRSS_'+scope)+(practiceLabel?'_project_'+safeSlug(practiceLabel):'')+(practiceJob?'_job_'+safeSlug(practiceJob):'')+(practiceOperator?'_'+safeSlug(practiceOperator):'');
if(dedicated){
  $('roleNav').hidden=false;$('roleContext').hidden=false;$('guidance').hidden=false;
  $('nav').hidden=allowed.length===1;
  $('sideLabel').textContent=scope==='oxygen'?'Oxygen Security workspaces':ROLE_APPS[scope].title;
  $('eyebrow').textContent='ROLE-SPECIFIC WORKSPACE';
  $('importHelp').textContent='Import CRSS CSV / JSON for this app only. Vendor exports require verified conversion. Archives containing records outside this app are rejected without changes.';
}

let records=[],dirty=false,activeSeries='',busy=false,pendingEncrypted=null;
if(location.protocol==='file:')document.querySelector('.aside-note').textContent='PūtaiaoTech · USB / local edition • No automatic storage';
if(!globalThis.crypto?.subtle)document.querySelector('.notice').append(' Encrypted archives are unavailable in this browser context. Use a supported trusted browser; do not enter sensitive data.');
const fmt=new Intl.NumberFormat('en-NZ',{maximumSignificantDigits:8});
function node(tag,value){const n=document.createElement(tag);if(value!==undefined)n.textContent=String(value);return n;}
function tell(message,error=false){const el=$('status');el.textContent=message;el.className=error?'status-text status-error':'status-text';}
function download(name,body,type='application/json'){
  const u=URL.createObjectURL(new Blob([body],{type})),a=node('a');
  a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
function localTime(){const t=new Date();t.setMinutes(t.getMinutes()-t.getTimezoneOffset());return t.toISOString().slice(0,19);}
function updateUnit(){const spec=PARAMETERS[$('parameter').value];$('unit').textContent=spec?'('+spec.unit+')':'';}
function updateOptions(workflow){
  const keys=workflowParameters(mode,workflow),previous=$('parameter').value;
  $('parameter').replaceChildren(...keys.map(k=>{const o=node('option',PARAMETERS[k].label);o.value=k;return o;}));
  if(keys.includes(previous))$('parameter').value=previous;
  updateUnit();
}
function applyWorkflow(id,scroll=false){
  if(!dedicated)return;
  activeWorkflow=selectWorkflow(mode,id);
  $('workflowTitle').textContent=activeWorkflow.title;
  $('workflowDescription').textContent=activeWorkflow.description;
  $('recordTitle').textContent=activeWorkflow.id==='estimate'?'Record draft emissions evidence':'Record a measurement';
  for(const b of $('workflows').querySelectorAll('button'))b.setAttribute('aria-current',b.dataset.workflow===activeWorkflow.id?'page':'false');
  updateOptions(activeWorkflow);
  if(scroll)$(activeWorkflow.target==='estimate'?'carbonEstimate':activeWorkflow.target).scrollIntoView({block:'start',behavior:'auto'});
}
function roleUI(){
  const role=ROLE_APPS[mode];
  if(!dedicated)return;
  $('roleNames').textContent='Example job roles: '+role.roles;
  $('scopeTag').textContent=scope==='oxygen'?'Oxygen Security app':'Dedicated '+role.title+' app';
  $('siteLabel').textContent=role.site;$('deviceLabel').textContent=role.device;
  $('sampleLabel').textContent=role.sample;$('methodLabel').textContent=role.method;
  form.elements.site.placeholder=role.site;
  form.elements.device.placeholder=role.device;
  form.elements.method.placeholder=role.hint;form.elements.notes.placeholder=role.context;
  $('guidanceTitle').textContent=role.title+' — resources & guidance';
  $('guidanceList').replaceChildren(...role.guidance.map(t=>node('li',t)));
  $('guidanceLinks').replaceChildren(...(role.resources||[]).map(r=>{const a=node('a',r.title+' (online) ↗');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';return a;}));
  // No unrelated workspaces appear in a dedicated single-role app.
  $('workflows').replaceChildren(...role.workflows.map(w=>{const b=node('button',w.title);b.type='button';b.dataset.workflow=w.id;b.addEventListener('click',()=>applyWorkflow(w.id,true));return b;}));
}
function setMode(m,work=null){
  if(!allowed.includes(m))throw Error('Workspace outside this app');
  mode=m;activeSeries='';activeWorkflow=null;
  const title=dedicated?ROLE_APPS[mode].title:MODULES[mode].title;
  $('heading').textContent=title;$('description').textContent=MODULES[mode].description+(practiceLabel?' · Practice project: '+practiceLabel+(practicePlan?' · '+(practicePlan==='monthly'?'Monthly review':'Annual review'):''):'')+(practiceJob?' · Job: '+practiceJob:'')+(practiceOperator?' · Roster review: '+practiceOperator:'');
  document.title=title+' | CRSS';
  for(const b of $('nav').querySelectorAll('button'))b.setAttribute('aria-current',b.dataset.mode===mode?'page':'false');
  $('carbonEstimate').hidden=mode!=='carbon';
  if(!['freshwater','ocean','air','lab'].includes(mode))$('importKind').value='normalized';
  $('importKind').querySelector('[value=legacy]').disabled=!['freshwater','ocean','air','lab'].includes(mode);
  if(dedicated){roleUI();applyWorkflow(work);}else updateOptions(null);
  render();
}
for(const id of allowed){
  const conf=MODULES[id],b=node('button',conf.title);b.type='button';b.dataset.mode=id;b.addEventListener('click',()=>{setMode(id);tell('Workspace changed. All session readings are retained.');});$('nav').append(b);
}
form.elements.observedAt.value=localTime();
$('parameter').addEventListener('change',updateUnit);
function commit(incoming,message='Imported'){
  const result=mergeRecords(records,assertAppRecords(scope,incoming));records=result.records;if(result.added)dirty=true;render();tell(message+': '+result.added+' added, '+result.duplicates+' duplicate(s) skipped.');
}
form.addEventListener('submit',e=>{
  e.preventDefault();
  try{
    if(!form.reportValidity())return;
    const data=Object.fromEntries(new FormData(form));const t=new Date(data.observedAt);
    if(!Number.isFinite(t.getTime()))throw Error('Invalid observation date and time');
    commit([{...data,module:mode,unit:PARAMETERS[data.parameter].unit,observedAt:t.toISOString()}],'Reading recorded');
    form.elements.value.value='';form.elements.sample.value='';form.elements.notes.value='';form.elements.quality.value='unreviewed';
  }catch(err){tell(err.message,true);}
});
function selection(){
  const map=getSeries(records,mode),select=$('series'),previous=activeSeries||select.value;
  select.replaceChildren();
  if(!map.size){const o=node('option','No series available');o.value='';select.append(o);activeSeries='';return [];}
  for(const [key,rs] of map){
    const r=rs[0],o=node('option',r.site+' · '+r.device+' · '+PARAMETERS[r.parameter].label+(r.source==='demo'?' [SIMULATED]':''));o.value=key;select.append(o);
  }
  activeSeries=map.has(previous)?previous:select.options[0].value;select.value=activeSeries;return map.get(activeSeries);
}
function draw(rs){
  const chart=$('chart'),empty=$('chartEmpty'),stats=$('seriesStats');chart.hidden=!rs.length;empty.hidden=!!rs.length;
  if(!rs.length){stats.textContent='';return;}
  const ctx=chart.getContext('2d'),w=chart.width,h=chart.height, left=75,right=23,top=24,bottom=52;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#f8fbf8';ctx.fillRect(0,0,w,h);
  const values=rs.map(r=>r.value),ts=rs.map(r=>Date.parse(r.observedAt));
  let lo=Math.min(...values),hi=Math.max(...values);if(lo===hi){const pad=Math.max(Math.abs(lo)*0.05,0.01);lo-=pad;hi+=pad;}
  const tl=ts[0],th=ts[ts.length-1],pw=w-left-right,ph=h-top-bottom;
  const x=t=>left+(th===tl?0.5:(t-tl)/(th-tl))*pw,y=v=>top+(1-(v-lo)/(hi-lo))*ph;
  ctx.font='12px system-ui';ctx.textAlign='right';ctx.fillStyle='#526a62';ctx.strokeStyle='#dce7de';
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,yy=y(v);ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(w-right,yy);ctx.stroke();ctx.fillText(fmt.format(v),left-7,yy+4);}
  ctx.fillText(rs[0].unit,left-7,14);ctx.textAlign='left';ctx.fillText(rs[0].observedAt.slice(0,10),left,h-22);ctx.textAlign='right';ctx.fillText(rs[rs.length-1].observedAt.slice(0,10),w-right,h-22);
  ctx.textAlign='center';ctx.fillText('Observation date (UTC)',w/2,h-5);
  // Avoid presenting flagged readings as normal measurements; plot standalone markers.
  let prev=null;for(const r of rs){
    const px=x(Date.parse(r.observedAt)),py=y(r.value),flag=r.quality==='suspect'||r.quality==='invalid';
    if(!flag&&prev){ctx.strokeStyle='#43896d';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(px,py);ctx.stroke();}
    if(flag){ctx.strokeStyle='#bf5146';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px-5,py-5);ctx.lineTo(px+5,py+5);ctx.moveTo(px-5,py+5);ctx.lineTo(px+5,py-5);ctx.stroke();prev=null;}
    else {ctx.beginPath();ctx.arc(px,py,4,0,Math.PI*2);ctx.strokeStyle='#196c57';ctx.fillStyle=r.quality==='checked'?'#196c57':'#f8fbf8';ctx.fill();ctx.stroke();prev={x:px,y:py};}
  }
  const last=rs[rs.length-1];stats.textContent=(last.source==='demo'?'SIMULATED DATA · ':'')+rs.length+' readings · latest '+fmt.format(last.value)+' '+last.unit+' ('+last.quality+') · '+last.observedAt;
}
function render(){
  const here=records.filter(r=>r.module===mode),real=here.filter(r=>r.source!=='demo');
  $('count').textContent=real.length;$('reviewCount').textContent=real.filter(r=>r.quality==='unreviewed').length;$('flagCount').textContent=real.filter(r=>r.quality==='suspect'||r.quality==='invalid').length;$('demoCount').textContent=here.length-real.length;
  draw(selection());
  const filter=$('qualityFilter').value;
  const sorted=here.filter(r=>filter==='all'||(filter==='demo'?r.source==='demo':r.source!=='demo')).sort((a,b)=>b.observedAt.localeCompare(a.observedAt));
  const tbody=$('rows');tbody.replaceChildren();
  for(const r of sorted.slice(0,500)){
    const tr=node('tr');if(r.source==='demo')tr.className='demo-row';else if(r.quality==='invalid'||r.quality==='suspect')tr.className='flag-row';
    const location=node('td',r.site);location.append(node('small',r.device+(r.sample?' · '+r.sample:'')));
    const method=node('td',r.method);method.append(node('small',(r.calibrationDate?'Calibration: '+r.calibrationDate:'Calibration date unknown')+(r.notes?' · '+r.notes:'')));
    tr.append(node('td',r.observedAt),location,node('td',PARAMETERS[r.parameter].label),node('td',fmt.format(r.value)+' '+r.unit),node('td',r.quality+' / '+r.source),method);tbody.append(tr);
  }
  if(!sorted.length){const tr=node('tr'),td=node('td','No readings in this workspace.');td.colSpan=6;tr.append(td);tbody.append(tr);}
  $('tableCount').textContent='Showing '+Math.min(500,sorted.length)+' of '+sorted.length+' workspace readings. '+records.length+' total session readings.'+(dirty?' Unsaved session changes.':'');
}
$('series').addEventListener('change',()=>{activeSeries=$('series').value;draw(getSeries(records,mode).get(activeSeries)||[]);});
$('qualityFilter').addEventListener('change',render);
$('demo').addEventListener('click',()=>{try{commit(demoRecords().filter(r=>r.module===mode),'Simulated data loaded (not measured)');}catch(e){tell(e.message,true);}});
$('template').addEventListener('click',()=>download(archivePrefix+'_readings_template.csv',csvTemplate(),'text/csv'));
function locked(on){busy=on;for(const id of ['import','save','open','plain','clear'])$(id).disabled=on;}
async function readFile(file){if(!file)throw Error('Choose a file first');if(file.size>15000000)throw Error('File too large');return file.text();}
$('import').addEventListener('click',async()=>{
  if(busy)return;locked(true);
  try{
    const file=$('importFile').files[0],kind=$('importKind').value,selectedMode=mode,body=await readFile(file);
    let incoming;
    if(kind==='legacy')incoming=legacyRecords(JSON.parse(body),selectedMode);
    else if(file.name.toLowerCase().endsWith('.csv'))incoming=parseCsv(body);
    else incoming=readArchive(JSON.parse(body));
    if(!incoming.length)throw Error('No readings in file');
    commit(incoming);$('importFile').value='';
  }catch(e){tell(e.message,true);}finally{locked(false);}
});
$('save').addEventListener('click',async()=>{
  if(busy)return;locked(true);
  try{if(!records.length)throw Error('No readings to export');const snapshot=records,pass=$('pass').value;
    const encrypted=await encryptArchive(snapshot,pass),text=JSON.stringify(encrypted);
    if(encrypted.payload.length>14000000||text.length>15000000)throw Error('Archive exceeds restore limit; use smaller sessions. No file was exported.');
    download(archivePrefix+'_encrypted_'+stamp()+'.json',text);pendingEncrypted={snapshot,text};$('pass').value='';
    render();tell('Encrypted download requested. Save to your approved drive, then enter the passphrase and use Open encrypted to verify the saved copy. Unsaved-change protection remains active until verification.');}
  catch(e){tell(e.message,true);}finally{locked(false);}
});
$('open').addEventListener('click',()=>$('encryptedFile').click());
$('encryptedFile').addEventListener('change',async()=>{
  if(busy)return;locked(true);
  try{const content=await readFile($('encryptedFile').files[0]),incoming=await decryptArchive(JSON.parse(content),$('pass').value);
    const verified=!!pendingEncrypted&&records===pendingEncrypted.snapshot&&content===pendingEncrypted.text;
    commit(incoming,'Encrypted archive opened');$('pass').value='';
    if(verified){dirty=false;pendingEncrypted=null;render();tell('Saved encrypted archive verified. All current readings are present.');}
  }
  catch(e){tell(e.message,true);}finally{$('encryptedFile').value='';locked(false);}
});
$('plain').addEventListener('click',()=>{
  if(!records.length){tell('No readings to export',true);return;}
  if(!confirm('This file is unencrypted. Export only on a trusted device, to approved storage. Continue?'))return;
  const text=JSON.stringify(archive(records),null,2);if(new Blob([text]).size>15000000){tell('Archive exceeds restore limit; use smaller sessions.',true);return;}
  download(archivePrefix+'_readings_'+stamp()+'.json',text);render();tell('Unencrypted download requested. Verify its destination; use an encrypted verified copy to clear the unsaved-change warning.');
});
$('clear').addEventListener('click',()=>{if(!records.length)return;if(!confirm('Clear all readings in this app session? Confirm you have saved and verified any archive needed.'))return;records=[];dirty=false;pendingEncrypted=null;activeSeries='';render();tell('Session cleared. Existing exported files are unchanged.');});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
function estimateUnits(){
  const unit=PARAMETERS[$('activityType').value].unit;
  $('activityUnit').textContent='('+unit+')';$('factorUnit').textContent='(kg CO₂e/'+unit+')';
}
$('estimateForm').addEventListener('input',()=>{estimate=null;$('prepareEstimate').disabled=true;$('estimateResult').textContent='Enter or recalculate the documented activity and factor.';estimateUnits();});
$('estimateForm').addEventListener('submit',e=>{
  e.preventDefault();
  try{
    if(mode!=='carbon'||!$('estimateForm').reportValidity())return;
    estimate=emissionEstimate($('activityType').value,$('activityAmount').value,$('activityFactor').value,$('factorReference').value,$('factorPeriod').value);
    $('estimateResult').textContent='Draft estimate: '+fmt.format(estimate.value)+' '+estimate.unit+' — not verified.';
    $('prepareEstimate').disabled=false;
  }catch(e){estimate=null;$('prepareEstimate').disabled=true;$('estimateResult').textContent=e.message;}
});
$('prepareEstimate').addEventListener('click',()=>{
  if(!estimate||mode!=='carbon')return;
  if(form.elements.value.value||form.elements.method.value||form.elements.notes.value){
    if(!confirm('Replace the draft value, method and notes in the measurement form with this calculated estimate? Existing saved readings will not change.'))return;
  }
  if(dedicated)applyWorkflow('estimate');
  $('parameter').value='emissions';updateUnit();
  form.elements.value.value=String(estimate.value);form.elements.method.value=estimate.method;
  form.elements.notes.value=estimate.notes;form.elements.source.value='manual';form.elements.quality.value='unreviewed';
  form.elements.sample.value='';form.elements.calibrationDate.value='';
  $('record').scrollIntoView({block:'start'});tell('Draft estimate prepared. Complete the organisation, source ID and observation date, then add the reading. No record has been saved yet.');
});
estimateUnits();
setMode(mode,query.get('work'));
// Each transition opens a new local session, never relabels existing readings.
if(practiceLabel&&practicePlan&&industryKey){
  const projectActions=node('div');projectActions.className='project-actions';
  const explanation=node('p','Save and verify the current job archive before switching. Every new review session starts empty. Existing saved files remain unchanged; no new payment or licence is activated.');
  function addTransition(label,transition){
    const button=node('button',label);button.type='button';button.className='secondary';projectActions.append(button);
    button.addEventListener('click',()=>{
      if(busy){tell('Wait for the current archive operation to finish.',true);return;}
      if(dirty){tell('Save and verify the encrypted archive for this job before switching.',true);return;}
      if(!confirm('Open another practice assignment? Any unsubmitted form entries will be lost. Saved archives remain unchanged.'))return;
      const destination=new URL(scope==='oxygen'?'access.html':'../access.html',address);
      destination.searchParams.set('mode',transition);destination.searchParams.set('industry',industryKey);destination.searchParams.set('plan',practicePlan);
      if(transition!=='next-project')destination.hash='review-project='+encodeURIComponent(practiceLabel)+(transition==='handover'?'&review-job='+encodeURIComponent(practiceJob):'');
      location.assign(destination.href);
    });
  }
  addTransition('Switch or start another job','next-job');
  addTransition('Start another project','next-project');
  if(practiceJob)addTransition('Change rostered operator','handover');
  projectActions.append(explanation);$('roleContext').append(projectActions);
}
