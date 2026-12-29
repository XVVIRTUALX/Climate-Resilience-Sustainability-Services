import test from 'node:test';
import assert from 'node:assert/strict';
import {MODULES,PARAMETERS,FIELDS,normalize,mergeRecords,archive,readArchive,parseCsv,csvTemplate,legacyRecords,getSeries,demoRecords,encryptArchive,decryptArchive} from '../monitor/core.mjs';
const base={module:'freshwater',site:'SITE-A',device:'S-001',sample:'R1',parameter:'do_mg_l',value:7.5,unit:'mg/L',observedAt:'2026-12-29T10:00:00+13:00',method:'Optical probe',quality:'unreviewed',calibrationDate:'2026-12-27',notes:'',source:'manual'};
const record=normalize(base);
test('validate water observation, normalize timezone',()=>{assert.equal(record.observedAt,'2026-12-28T21:00:00.000Z');assert.equal(record.value,7.5);});
test('prevent gas and dissolved oxygen from being conflated',()=>{
  assert.throws(()=>normalize({...base,module:'air'}),/not valid/);
  assert.throws(()=>normalize({...base,unit:'% vol'}),/Expected unit/);
  assert.throws(()=>normalize({...base,module:'air',parameter:'gas_o2',unit:'% vol',value:101}),/Invalid value/);
  assert.equal(normalize({...base,parameter:'do_sat',unit:'%',value:130}).value,130);
});
test('invalid or missing numbers, dates and prototype keys rejected',()=>{
  for(const v of ['',null,'Infinity','0x3',NaN,-1])assert.throws(()=>normalize({...base,value:v}));
  assert.throws(()=>normalize({...base,observedAt:'2026-02-30T00:00:00Z'}));
  assert.throws(()=>normalize({...base,observedAt:'2026-12-29T10:00:00'}));
  assert.throws(()=>normalize({...base,calibrationDate:'2026-12-30'}));
  assert.throws(()=>normalize({...base,module:'__proto__'}));
});
test('quality and specialist context validation',()=>{
  assert.throws(()=>normalize({...base,quality:'suspect'}),/Explain/);
  assert.throws(()=>normalize({...base,module:'lab',parameter:'activity_bq_l',unit:'Bq/L'}),/lab report/);
  assert.throws(()=>normalize({...base,module:'climate',parameter:'rainfall',unit:'mm'}),/period/);
  assert.doesNotThrow(()=>normalize({...base,module:'lab',parameter:'activity_bq_l',unit:'Bq/L',source:'laboratory-report',notes:'Cs-137, lab report and reporting limit recorded'}));
});
test('all or nothing conflict; exact duplicate dedupe; replicate separate',()=>{
  const first=mergeRecords([], [base]);
  assert.equal(first.added,1);
  assert.equal(mergeRecords(first.records,[base]).duplicates,1);
  assert.throws(()=>mergeRecords(first.records,[{...base,sample:'R2'},{...base,value:8}]),/Conflicting/);
  assert.equal(first.records.length,1);
  assert.equal(mergeRecords(first.records,[{...base,sample:'R2'}]).records.length,2);
});
test('CSV strict schema and quoted multi-line notes',()=>{
  assert.equal(csvTemplate().trim(),FIELDS.join(','));
  const vals=FIELDS.map(k=>'"'+String(k==='notes'?'wind, rain\n"wet"':base[k]).replaceAll('"','""')+'"');
  const r=parseCsv(csvTemplate()+vals.join(',')+'\r\n')[0];
  assert.equal(r.notes,'wind, rain\n"wet"');assert.equal(normalize(r).value,7.5);
  assert.throws(()=>parseCsv('value,unit\n1,mg/L'));
  assert.throws(()=>parseCsv(csvTemplate()+'"bad'));
});
test('legacy data keeps original metadata, no invented plankton unit',()=>{
  const r=legacyRecords({timestamp:'2026-12-28T10:00:00Z',userID:'S1',site:'Bay',oxygen:'7.3',temperature:'20',phytoplankton:'55',notes:'original'},'ocean');
  assert.equal(normalize(r[0]).parameter,'do_mg_l');assert.equal(normalize(r[1]).quality,'unreviewed');assert.match(r[0].notes,/unit unknown/);assert.equal(r.length,2);
  const gas=legacyRecords({timestamp:'2026-12-28T10:00:00Z',userID:'S1',location:'Station',oxygen:'20.9'},'air');
  assert.equal(normalize(gas[0]).unit,'% vol');
});
test('all workflows have simulated data and defined parameters',()=>{
  const rs=demoRecords();for(const [module,conf] of Object.entries(MODULES)){assert.equal(rs.filter(r=>r.module===module).length,3);for(const p of conf.params)assert.ok(PARAMETERS[p]);}
  const dem={...record,source:'demo'};assert.equal(getSeries([record,dem],'freshwater').size,2);
});
test('archive format validation and encrypted round trip, wrong passphrase rejected',async()=>{
  assert.deepEqual(readArchive(archive([record])),[record]);
  assert.throws(()=>readArchive({version:2,records:[record]}));
  const pass='CRSS-example-only-123',encrypted=await encryptArchive([record],pass);
  assert.equal(encrypted.cipher,'AES-256-GCM');assert.ok(!JSON.stringify(encrypted).includes('SITE-A'));
  assert.deepEqual(await decryptArchive(encrypted,pass),[record]);
  await assert.rejects(decryptArchive(encrypted,'not-the-passphrase'),/Cannot decrypt/);
  const altered={...encrypted,payload:(encrypted.payload[0]==='A'?'B':'A')+encrypted.payload.slice(1)};
  await assert.rejects(decryptArchive(altered,pass),/Cannot decrypt/);
});
