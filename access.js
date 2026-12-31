(function(){
  "use strict";
  const $=id=>document.getElementById(id);
  const services=new Map([
    ['aquaculture','aquaculture/workspace.html'],
    ['carbon-audits','carbon-audits/workspace.html'],
    ['climate-resilience','climate-resilience/workspace.html'],
    ['renewable-energy','renewable-energy/workspace.html'],
    ['urban-farming','urban-farming/workspace.html'],
    ['waste-reduction','waste-reduction/workspace.html'],
    ['water-quality','water-quality/workspace.html'],
    ['oxygen-security','oxygen-monitor.html']
  ]);
  const query=new URL(location.href).searchParams;
  const management=query.get('mode')==='management';
  const plans=new Map([['monthly','Monthly — proposed NZ$39 per project, per month.'],['annual','Annual — one selected service for 12 months. Annual fee to be confirmed.']]);
  const nextProject=!management&&query.get('mode')==='next-project'&&services.has(query.get('service'))&&plans.has(query.get('plan'));
  let termsOpened=false;
  const project=$('project'),service=$('service'),accept=$('accept'),next=$('continue'),plan=$('plan');
  const validName=()=>{const name=project.value.trim();return name.length>0&&name.length<=80&&!/[\u0000-\u001f\u007f]/.test(name);};
  const eligible=()=>termsOpened&&accept.checked&&(management||(services.has(service.value)&&plans.has(plan.value)&&validName()&&(!nextProject||(service.value===query.get('service')&&plan.value===query.get('plan')))));
  function update(){
    $('planDetail').textContent=plans.get(plan.value)||'Both options are proposed licences for one selected service. No money is collected in this review.';
    next.disabled=!eligible();
    $('entryStatus').textContent=!termsOpened?'Open the Terms & Conditions first.':!accept.checked?'Acknowledge the draft terms to continue.':!management&&!services.has(service.value)?'Select one service.':!management&&!plans.has(plan.value)?'Choose monthly or annual.':!management&&!validName()?'Enter a fictional project name.':'Ready for practice review. No payment or account is active.';
  }
  accept.checked=false;accept.disabled=true;
  if(management){
    $('entryTitle').textContent='Director / Team Manager review';
    $('entryIntro').textContent='Review all CRSS services through a separate management preview.';
    $('customerFields').hidden=true;$('managementInfo').hidden=false;
    service.required=false;project.required=false;plan.required=false;
    next.textContent='Open management review';
  }else{
    service.value=services.has(query.get('service'))?query.get('service'):'';
    plan.value=nextProject?query.get('plan'):'';
    if(nextProject){
      service.disabled=true;plan.disabled=true;
      $('entryTitle').textContent='Start another project';
      $('entryIntro').textContent='Keep the same proposed service and payment period. Give the new practice project its own name and review the terms. No additional payment is taken in this preview.';
      next.textContent='Open new practice project';
    }
  }
  $('termsLink').addEventListener('click',()=>{termsOpened=true;accept.disabled=false;update();});
  for(const input of [project,service,plan,accept]){input.addEventListener('input',update);input.addEventListener('change',update);}
  $('accessForm').addEventListener('submit',event=>{
    event.preventDefault();
    if(!eligible()){update();return;}
    const target=management?'director.html':services.get(service.value)+'#review-project='+encodeURIComponent(project.value.trim())+'&review-plan='+encodeURIComponent(plan.value);
    location.assign(target);
  });
  update();
})();
