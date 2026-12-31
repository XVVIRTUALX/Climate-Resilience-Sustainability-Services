(function(){
  "use strict";
  const $=id=>document.getElementById(id);
  const industries=new Map([
    ['aquaculture','aquaculture/workspace.html'],
    ['carbon-audits','carbon-audits/workspace.html'],
    ['climate-resilience','climate-resilience/workspace.html'],
    ['renewable-energy','renewable-energy/workspace.html'],
    ['urban-farming','urban-farming/workspace.html'],
    ['waste-reduction','waste-reduction/workspace.html'],
    ['water-quality','water-quality/workspace.html'],
    ['oxygen-security','oxygen-monitor.html']
  ]);
  const plans=new Map([
    ['monthly','Monthly — proposed NZ$39 base fee for one industry. Final project and roster allowances to be confirmed.'],
    ['annual','Annual — one selected industry for 12 months. Fee, project and roster allowances to be confirmed.']
  ]);
  const profiles=new Set(['technician-01','technician-02','supervisor-01']);
  const address=new URL(location.href),query=address.searchParams,prior=new URLSearchParams(address.hash.slice(1));
  const mode=query.get('mode'),management=mode==='management';
  const key=query.get('industry')||query.get('service')||'',period=query.get('plan')||'';
  const validLabel=value=>{const name=(value||'').trim();return name.length>0&&name.length<=80&&!/[\u0000-\u001f\u007f]/.test(name);};
  const oldProject=prior.get('review-project')||'',oldJob=prior.get('review-job')||'';
  const requestedTransition=['next-project','next-job','handover'].includes(mode);
  const nextProject=mode==='next-project';
  const nextJob=mode==='next-job';
  const handover=mode==='handover';
  const transfer=requestedTransition&&industries.has(key)&&plans.has(period)&&(nextProject||validLabel(oldProject))&&(!handover||validLabel(oldJob));
  const invalidTransfer=requestedTransition&&!transfer;
  let termsOpened=false,stage=1,signedProfile='';
  const project=$('project'),job=$('job'),industry=$('industry'),accept=$('accept'),next=$('continue'),plan=$('plan'),operator=$('operator'),accountAccept=$('accountAccept');
  function eligible(){
    return stage===3&&termsOpened&&accept.checked&&accountAccept.checked&&(management?signedProfile==='manager-review':profiles.has(signedProfile)&&operator.value===signedProfile&&industries.has(industry.value)&&plans.has(plan.value)&&validLabel(project.value)&&validLabel(job.value)&&(!transfer||(industry.value===key&&plan.value===period&&(!(nextJob||handover)||project.value.trim()===oldProject.trim())&&(!handover||job.value.trim()===oldJob.trim()))));
  }
  function update(){
    $('termsStep').hidden=stage!==1;$('loginStep').hidden=stage!==2;$('assignmentStep').hidden=stage!==3;
    for(let i=1;i<=3;i++)$('step'+i).setAttribute('aria-current',i===stage?'step':'false');
    $('termsNext').disabled=!(stage===1&&termsOpened&&accept.checked)||invalidTransfer;
    operator.disabled=stage!==2||management;
    $('loginNext').disabled=stage!==2||(!management&&!profiles.has(operator.value));
    accountAccept.disabled=stage!==3;
    const accountConfirmed=stage===3&&accountAccept.checked;
    $('customerFields').hidden=management||!accountConfirmed;
    $('managementInfo').hidden=!management||!accountConfirmed;
    industry.disabled=!accountConfirmed||management||transfer;plan.disabled=!accountConfirmed||management||transfer;
    project.disabled=!accountConfirmed||management;job.disabled=!accountConfirmed||management;
    project.readOnly=transfer&&(nextJob||handover);job.readOnly=transfer&&handover;
    $('planDetail').textContent=plans.get(plan.value)||'One selected industry. Final licence limits and pricing require approval.';
    next.disabled=!eligible();
    $('entryStatus').textContent=invalidTransfer?'Invalid workspace transition. Return to the industry catalogue.':stage===1?(!termsOpened?'Open the Terms & Conditions first.':!accept.checked?'Acknowledge the terms to continue.':'Terms acknowledged for this practice session.'):stage===2?(management?'Continue as the practice manager.':'Choose a fictional sign-in profile.'):(!accountAccept.checked?'Confirm the draft access terms for your demonstration profile.':management?'Ready to open the management review.':!industries.has(industry.value)?'Select one industry.':!plans.has(plan.value)?'Choose monthly or annual.':!validLabel(project.value)?'Enter a fictional project name.':!validLabel(job.value)?'Enter a fictional job or visit reference.':'Ready for practice only. No payment or account is active.');
  }
  accept.checked=false;accept.disabled=true;accountAccept.checked=false;accountAccept.disabled=true;
  if(management){
    $('entryTitle').textContent='Director / Team Manager review';
    $('entryIntro').textContent='Review the terms and use the fictional management profile to explore the industry workspaces.';
    $('customerFields').hidden=true;$('managementInfo').hidden=false;
    operator.hidden=true;$('operatorLabel').hidden=true;$('managerProfile').hidden=false;
    $('loginNext').textContent='Continue as practice manager';
    next.textContent='Open management review';
  }else{
    industry.value=industries.has(key)?key:'';
    plan.value=transfer?period:'';
    if(transfer){
      $('entryTitle').textContent=handover?'Rostered operator handover':nextJob?'Switch or start another job':'Start another project';
      $('entryIntro').textContent=handover?'Choose the next fictional operator. The same project and job stay selected.':nextJob?'Keep the current industry and project. Enter the next job or site-visit reference.':'Keep the same industry and payment period. Start a distinct named project and its first job.';
      if(nextJob||handover)project.value=oldProject.trim();
      if(handover)job.value=oldJob.trim();
    }
  }
  $('termsLink').addEventListener('click',()=>{if(stage===1){termsOpened=true;accept.disabled=false;update();}});
  accept.addEventListener('change',update);
  $('termsNext').addEventListener('click',()=>{if(!invalidTransfer&&stage===1&&termsOpened&&accept.checked){stage=2;update();}});
  operator.addEventListener('change',update);
  $('loginNext').addEventListener('click',()=>{
    if(stage!==2||!termsOpened||!accept.checked||(!management&&!profiles.has(operator.value)))return;
    signedProfile=management?'manager-review':operator.value;
    const labels=new Map([['technician-01','Technician 01'],['technician-02','Technician 02'],['supervisor-01','Supervisor 01'],['manager-review','Director / Team Manager']]);
    $('accountProfile').textContent='Practice profile: '+labels.get(signedProfile);
    accountAccept.checked=false;
    stage=3;update();
  });
  accountAccept.addEventListener('change',update);
  for(const input of [project,job,industry,plan]){input.addEventListener('input',update);input.addEventListener('change',update);}
  $('accessForm').addEventListener('submit',event=>{
    event.preventDefault();
    if(!eligible()){update();return;}
    const target=management?'director.html':industries.get(industry.value)+'#review-project='+encodeURIComponent(project.value.trim())+'&review-plan='+encodeURIComponent(plan.value)+'&review-job='+encodeURIComponent(job.value.trim())+'&review-operator='+encodeURIComponent(signedProfile);
    location.assign(target);
  });
  update();
})();
