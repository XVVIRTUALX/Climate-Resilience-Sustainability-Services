import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {MODULES,PARAMETERS,demoRecords,mergeRecords,archive,readArchive,normalize,encryptArchive,decryptArchive} from '../monitor/core.mjs';
import {ROLE_APPS,OXYGEN_MODULES,allowedModules,initialMode,assertAppRecords,selectWorkflow,workflowParameters,emissionEstimate} from '../monitor/roles.mjs';
const root=new URL('../',import.meta.url);
test('eleven individual workspaces plus grouped oxygen app preserve all existing modules',()=>{
  assert.deepEqual(Object.keys(ROLE_APPS).sort(),Object.keys(MODULES).sort());
  assert.equal(Object.keys(ROLE_APPS).length+1,12);
  assert.deepEqual(allowedModules('oxygen'),OXYGEN_MODULES);
  assert.equal(allowedModules('all').length,11);
  assert.throws(()=>allowedModules('__proto__'));
});
test('dedicated URLs have fixed scope and cannot switch through module query',()=>{
  for(const [id,app] of Object.entries(ROLE_APPS)){
    const html=readFileSync(new URL(app.path,root),'utf8');
    assert.match(html,new RegExp('data-start="'+id+'" data-scope="'+id+'"'));
    const landing=readFileSync(new URL(app.landing,root),'utf8');
    assert.ok(landing.includes(app.path.split('/').at(-1)),app.path);
    assert.deepEqual(allowedModules(id),[id]);
    assert.equal(initialMode(id,'carbon','energy'),id);
  }
  assert.equal(initialMode('oxygen','carbon','air'),'air');
  assert.equal(initialMode('all','carbon','energy'),'carbon');
  assert.match(readFileSync(new URL('oxygen-monitor.html',root),'utf8'),/data-scope="oxygen"/);
  assert.match(readFileSync(new URL('monitor/index.html',root),'utf8'),/data-scope="all"/);
});
test('workflow groups are unique and use only parameters supported by their original scientific module',()=>{
  for(const [mode,app] of Object.entries(ROLE_APPS)){
    const ids=app.workflows.map(w=>w.id);
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(app.workflows.some(w=>w.target==='register'));
    assert.ok(app.workflows.some(w=>w.target==='guidance'));
    for(const w of app.workflows){
      assert.ok(['record','register','guidance','estimate'].includes(w.target));
      assert.equal(selectWorkflow(mode,w.id),w);
      const params=workflowParameters(mode,w);
      assert.ok(params.length>0);
      if(w.params)assert.deepEqual([...params].sort(),[...w.params].sort());
      assert.ok(params.every(x=>PARAMETERS[x]&&MODULES[mode].params.includes(x)));
    }
  }
});
test('reject mixed or other-role files before any merge, preserve existing readings',()=>{
  const all=demoRecords(),carbon=all.filter(x=>x.module==='carbon'),other=all.find(x=>x.module==='water');
  const existing=mergeRecords([],assertAppRecords('carbon',carbon)).records;
  assert.throws(()=>mergeRecords(existing,assertAppRecords('carbon',[...carbon,other])),/No records were imported/);
  assert.equal(existing.length,carbon.length);
  assert.throws(()=>assertAppRecords('oxygen',carbon));
  assert.doesNotThrow(()=>assertAppRecords('oxygen',all.filter(x=>OXYGEN_MODULES.includes(x.module))));
  assert.doesNotThrow(()=>assertAppRecords('all',all));
});
test('encrypted archives retain individual scope across apps without relabelling',async()=>{
  const source=demoRecords().filter(x=>x.module==='carbon');
  const encrypted=await encryptArchive(source,'test-only-passphrase');
  const restored=await decryptArchive(encrypted,'test-only-passphrase');
  assert.deepEqual(assertAppRecords('carbon',restored),source);
  assert.throws(()=>assertAppRecords('energy',restored));
});
test('carbon estimate requires a verified source and period; correct dimensional product; no supplied factor',()=>{
  const r=emissionEstimate('fuel','100','2.5','TEST factor only','2026; demo site');
  assert.equal(r.value,250);assert.equal(r.unit,'kg CO₂e');
  assert.match(r.notes,/100 L × 2.5 kg CO₂e\/L/);
  const seed=demoRecords().find(x=>x.module==='carbon');
  assert.equal(normalize({...seed,parameter:'emissions',value:r.value,unit:r.unit,method:r.method,notes:r.notes}).value,250);
  for(const args of [['fuel','','2.5','source','period'],['fuel','100','-2','source','period'],['fuel','100','2.5','','period'],['fuel','100','2.5','source',''],['do_mg_l','100','2.5','source','period']])
    assert.throws(()=>emissionEstimate(...args));
});
