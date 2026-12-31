import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash,webcrypto} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {buildPortable,pages} from '../tools/build-portable.mjs';

function mockPage(html,url){
  class Element {
    constructor(tag='div'){Object.assign(this,{tag,children:[],dataset:{},listeners:{},hidden:false,value:'',textContent:'',files:[],disabled:false});}
    append(...v){this.children.push(...v);}
    replaceChildren(...v){this.children=v;}
    get options(){return this.children;}
    querySelectorAll(tag){return this.children.filter(x=>x.tag===tag);}
    querySelector(){return this.option??=new Element('option');}
    setAttribute(k,v){this[k]=v;}
    addEventListener(k,fn){this.listeners[k]=fn;}
    scrollIntoView(){}
    getContext(){return new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});}
    click(){return this.listeners.click?.({preventDefault(){}});}
    remove(){}
    reportValidity(){return true;}
  }
  const ids=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const $=id=>{assert.ok(ids.has(id),'HTML ID missing: '+id);return ids.get(id);};
  const [_,start,scope]=html.match(/data-start="([^"]+)" data-scope="([^"]+)"/);
  const body=new Element('body');body.dataset={start,scope};
  const form=$('reading');form.elements=Object.fromEntries(['site','device','sample','observedAt','parameter','value','method','calibrationDate','source','quality','notes'].map(k=>[k,new Element('input')]));
  form.elements.parameter=$('parameter');
  $('chart').width=680;$('chart').height=280;$('qualityFilter').value='all';$('activityType').value='electricity';
  const note=new Element(),notice=new Element();
  const document={body,getElementById:$,querySelector:s=>s==='.aside-note'?note:notice,createElement:tag=>new Element(tag),title:''};
  const listeners={},downloads=[],destinations=[];
  class LocalURL extends URL{static createObjectURL(blob){downloads.push(blob);return 'blob:local-test';}static revokeObjectURL(){}}
  const window={addEventListener:(k,fn)=>{listeners[k]=fn;}};
  const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const location=new LocalURL(url);location.assign=target=>destinations.push(target);
  runInNewContext(source,{document,window,location,URL:LocalURL,URLSearchParams,TextEncoder,TextDecoder,crypto:webcrypto,Blob,btoa,atob,setTimeout:()=>0,confirm:()=>true});
  return {$,listeners,downloads,destinations,scope,start};
}

test('portable review: exact CSP hashes, local navigation, and all 13 monitoring screens execute',async()=>{
  const temp=await mkdtemp(path.join(os.tmpdir(),'crss-test-')),out=path.join(temp,'portable');
  try{
    await buildPortable(out);
    let monitors=0,links=0;
    for(const name of pages){
      const filename=path.join(out,name),html=await readFile(filename,'utf8');
      assert.doesNotMatch(html,/<base\b|<script\b[^>]*\bsrc=|<script type="module"/i);
      assert.match(html,/© 2027 PūtaiaoTech/);
      assert.match(html,/Management on behalf of PūtaiaoTech: VOCC/);
      assert.match(html,/AI Assist: AI-assisted development/);
      for(const [,target] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
        if(target.startsWith('#')||/^https:\/\//.test(target))continue;
        const uri=new URL(target,pathToFileURL(filename));assert.equal(uri.protocol,'file:');
        const targetPath=decodeURIComponent(uri.pathname);
        assert.ok(targetPath.startsWith(out+path.sep));assert.ok((await stat(targetPath)).isFile(),target);links++;
      }
      if(!html.includes('data-scope='))continue;
      monitors++;
      for(const [tag,directive] of [['script','script-src'],['style','style-src']]){
        const content=html.match(new RegExp('<'+tag+'>([\\s\\S]*?)<\\/'+tag+'>'))[1];
        const hash=createHash('sha256').update(content).digest('base64');
        assert.ok(html.includes(directive+" 'sha256-"+hash+"'"),name);
      }
      const p=mockPage(html,pathToFileURL(filename).href);
      assert.ok(p.$('parameter').options.length>0,name);
      p.$('demo').click();
      assert.equal(p.$('demoCount').textContent,3,name);
      assert.equal(p.$('count').textContent,0,name);
      if(name==='monitor/index.html'){
        const warning=()=>{let prevented=false;p.listeners.beforeunload({preventDefault(){prevented=true;}});return prevented;};
        assert.ok(warning(),'unsaved changes protect session');
        p.$('pass').value='test-only-passphrase';
        await p.$('save').click();
        assert.equal(p.downloads.length,1);
        assert.ok(warning(),'download request alone is not proof of save');
        p.$('pass').value='wrong-test-passphrase';
        p.$('encryptedFile').files=[p.downloads[0]];
        await p.$('encryptedFile').listeners.change();
        assert.ok(warning(),'wrong passphrase cannot mark saved');
        p.$('pass').value='test-only-passphrase';p.$('encryptedFile').files=[p.downloads[0]];
        await p.$('encryptedFile').listeners.change();
        assert.match(p.$('status').textContent,/Saved encrypted archive verified/);
        assert.equal(warning(),false,'exact decrypted copy verifies snapshot');
        p.$('nav').children.find(x=>x.dataset.mode==='carbon').click();
        p.$('demo').click();
        assert.ok(warning(),'new readings restore warning');
      }
    }
    assert.equal(monitors,13);
    assert.ok(links>70);
    assert.match(await readFile(path.join(out,'access.html'),'utf8'),/No card details/);
    const terms=await readFile(path.join(out,'terms.html'),'utf8');
    assert.match(terms,/Proposed terms — not a commercial agreement/);
    assert.match(terms,/id="digital-currency"/);
    assert.match(terms,/id="security-responsibility"/);
    assert.match(terms,/id="ai-assist"/);
    assert.match(terms,/does not prevent any party from making a lawful complaint/);
    assert.match(terms,/if introduced in the future/);
    assert.match(terms,/PūtaiaoTechPro/);
    assert.doesNotMatch(terms,/<(?:form|script|input)\b/i);
    assert.match(await readFile(path.join(out,'access.html'),'utf8'),/href="terms.html"/);
    assert.match(await readFile(path.join(out,'index.html'),'utf8'),/href="terms.html"/);
    await assert.rejects(()=>buildPortable(out),/already exists/);
  }finally{await rm(temp,{recursive:true,force:true});}
});

test('terms-first access: all eight industries, both billing periods, roster and safe job/project switching',async()=>{
  const temp=await mkdtemp(path.join(os.tmpdir(),'crss-access-')),out=path.join(temp,'portable');
  try{
    await buildPortable(out);
    const html=await readFile(path.join(out,'access.html'),'utf8');
    const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const hash=createHash('sha256').update(source).digest('base64');
    assert.ok(html.includes("script-src 'sha256-"+hash+"'"));
    const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
    assert.ok(html.includes("style-src 'sha256-"+createHash('sha256').update(css).digest('base64')+"'"));
    const keys=['aquaculture','carbon-audits','climate-resilience','renewable-energy','urban-farming','waste-reduction','water-quality','oxygen-security'];
    const home=await readFile(path.join(out,'index.html'),'utf8');
    const managerPage=await readFile(path.join(out,'director.html'),'utf8');
    assert.match(home,/Explore all eight industries/);
    function setup(query){
      const ids=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],{value:'',checked:false,disabled:false,hidden:false,required:true,events:{},setAttribute(k,v){this[k]=v;},addEventListener(event,fn){this.events[event]=fn;}}]));
      const $=id=>{assert.ok(ids.has(id),id);return ids.get(id);};
      const destinations=[];
      const location={href:pathToFileURL(path.join(out,'access.html')).href+query,assign:x=>destinations.push(x)};
      runInNewContext(source,{document:{getElementById:$},location,URL,URLSearchParams});
      const submit=()=>$('accessForm').events.submit({preventDefault(){}});
      const click=id=>$(id).events.click();
      return {$,destinations,submit,click};
    }
    function signIn(a,profile='technician-01'){
      const $=a.$;
      assert.equal($('termsStep').hidden,false);
      assert.equal($('loginStep').hidden,true);
      assert.equal($('assignmentStep').hidden,true);
      assert.equal($('industry').disabled,true);
      a.submit();a.click('termsNext');assert.equal($('loginStep').hidden,true);
      $('accept').checked=true;a.click('termsNext');assert.equal($('loginStep').hidden,true,'terms must be opened');
      $('accept').checked=false;a.click('termsLink');a.click('termsNext');assert.equal($('loginStep').hidden,true,'terms must be acknowledged');
      $('accept').checked=true;$('accept').events.change();a.click('termsNext');
      assert.equal($('termsStep').hidden,true);assert.equal($('loginStep').hidden,false);assert.equal($('assignmentStep').hidden,true);
      if(profile!=='manager'){
        a.click('loginNext');assert.equal($('assignmentStep').hidden,true,'profile required');
        $('operator').value=profile;$('operator').events.change();
      }
      a.click('loginNext');assert.equal($('assignmentStep').hidden,false);
      assert.equal($('loginStep').hidden,true);
      assert.equal($('customerFields').hidden,true);
      a.submit();assert.equal(a.destinations.length,0,'individual account confirmation is required');
      $('accountAccept').checked=true;$('accountAccept').events.change();
      assert.equal($('customerFields').hidden,profile==='manager');
    }
    const project='Sample <harbour> & test',job='JOB-01';
    const fragment=(name,period,task,operator)=>'#review-project='+encodeURIComponent(name)+'&review-plan='+period+'&review-job='+encodeURIComponent(task)+'&review-operator='+operator;
    function action(p,label){return p.$('roleContext').children.find(x=>x.className==='project-actions').children.find(x=>x.tag==='button'&&x.textContent===label);}
    for(const key of keys)for(const period of ['monthly','annual']){
      assert.ok(home.includes('access.html?industry='+key+'"'));
      const target=key==='oxygen-security'?'oxygen-monitor.html':key+'/workspace.html';
      assert.ok(managerPage.includes('href="'+target+'"'));
      const a=setup('?industry='+key),$=a.$;
      $('project').value=project;$('job').value=job;$('plan').value=period;
      a.submit();assert.equal(a.destinations.length,0);
      signIn(a);
      assert.equal($('industry').value,key);assert.equal($('industry').disabled,false);
      $('job').value='';$('job').events.change();a.submit();assert.equal(a.destinations.length,0,'job reference required');
      $('job').value=job;$('job').events.input();assert.equal($('continue').disabled,false);
      a.submit();assert.equal(a.destinations[0],target+fragment(project,period,job,'technician-01'));
      const workspace=await readFile(path.join(out,target),'utf8');
      const make=(name=project,jobRef=job,operator='technician-01')=>mockPage(workspace,pathToFileURL(path.join(out,target)).href+fragment(name,period,jobRef,operator));
      const p=make();
      assert.ok(p.$('description').textContent.includes('Practice project: '+project));
      assert.ok(p.$('description').textContent.includes('Job: '+job));
      assert.ok(p.$('description').textContent.includes('Roster review: Technician 01'));
      assert.notEqual(p.scope,'all');
      assert.ok(p.$('description').textContent.includes(period==='monthly'?'Monthly review':'Annual review'));
      p.$('demo').click();
      for(const label of ['Switch or start another job','Start another project','Change rostered operator'])action(p,label).click();
      assert.equal(p.destinations.length,0,'dirty readings block all assignment switches');
      assert.match(p.$('status').textContent,/Save and verify/);
      for(const [label,mode] of [['Switch or start another job','next-job'],['Start another project','next-project'],['Change rostered operator','handover']]){
        const empty=make();action(empty,label).click();const destination=new URL(empty.destinations[0]);
        assert.equal(destination.searchParams.get('mode'),mode);
        assert.equal(destination.searchParams.get('industry'),key);
        assert.equal(destination.searchParams.get('plan'),period);
        const follow=setup(destination.search+destination.hash);
        follow.submit();assert.equal(follow.destinations.length,0);
        signIn(follow,mode==='handover'?'technician-02':'technician-01');
        assert.equal(follow.$('industry').disabled,true);assert.equal(follow.$('industry').value,key);
        assert.equal(follow.$('plan').disabled,true);assert.equal(follow.$('plan').value,period);
        if(mode==='next-project'){assert.equal(follow.$('project').value,'');follow.$('project').value='Second project';follow.$('job').value='JOB-01';}
        if(mode==='next-job'){assert.equal(follow.$('project').value,project);assert.equal(follow.$('project').readOnly,true);follow.$('job').value='JOB-02';}
        if(mode==='handover'){assert.equal(follow.$('project').value,project);assert.equal(follow.$('job').value,job);assert.equal(follow.$('job').readOnly,true);}
        follow.submit();const expected=target+fragment(mode==='next-project'?'Second project':project,period,mode==='next-job'?'JOB-02':job,mode==='handover'?'technician-02':'technician-01');
        assert.equal(follow.destinations[0],expected);
        const fresh=mockPage(workspace,pathToFileURL(path.join(out,expected.split('#')[0])).href+'#'+expected.split('#')[1]);
        assert.equal(fresh.$('demoCount').textContent,0);
      }
      if(key==='aquaculture'&&period==='monthly'){
        p.$('pass').value='practice-only-passphrase';
        await p.$('save').click();
        p.$('pass').value='practice-only-passphrase';p.$('encryptedFile').files=[p.downloads[0]];
        await p.$('encryptedFile').listeners.change();action(p,'Switch or start another job').click();
        assert.equal(p.destinations.length,1,'verified encrypted archive permits job switch');
        assert.match(p.$('status').textContent,/Saved encrypted archive verified/);
        // Five jobs with the same project name; each has a fresh distinct session.
        for(let n=1;n<=5;n++){
          const f=make(project,'JOB-0'+n,n%2?'technician-01':'technician-02');
          assert.ok(f.$('description').textContent.includes('Job: JOB-0'+n));assert.equal(f.$('demoCount').textContent,0);
        }
      }
    }
    const invalid=setup('?industry=../../other');
    signIn(invalid);assert.equal(invalid.$('industry').value,'');
    invalid.$('project').value='Sample';invalid.$('job').value='JOB-01';invalid.$('plan').value='monthly';invalid.$('industry').value='../../other';
    invalid.submit();assert.equal(invalid.destinations.length,0);
    const brokenTransfer=setup('?mode=next-job&industry=aquaculture&plan=annual');
    brokenTransfer.click('termsLink');brokenTransfer.$('accept').checked=true;brokenTransfer.click('termsNext');
    assert.equal(brokenTransfer.$('loginStep').hidden,true);
    const manager=setup('?mode=management');signIn(manager,'manager');manager.submit();assert.deepEqual(manager.destinations,['director.html']);
  }finally{await rm(temp,{recursive:true,force:true});}
});
