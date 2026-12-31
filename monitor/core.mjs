// CRSS monitoring data contract, version 1. No network, dependencies or hardware control.
const p = (label, unit, min = null, max = null) => ({label,unit,min,max});
export const PARAMETERS = Object.freeze({
  do_mg_l:p('Dissolved oxygen','mg/L',0), do_sat:p('Dissolved oxygen saturation','%',0),
  water_temp:p('Water temperature','°C',-273.15), air_temp:p('Air temperature','°C',-273.15),
  ph:p('pH','pH'), conductivity:p('Electrical conductivity','µS/cm',0),
  specific_conductance:p('Specific conductance (25 °C)','µS/cm',0),
  salinity:p('Practical salinity','PSS-78',0), turbidity:p('Turbidity','NTU',0),
  nitrate_n:p('Nitrate as nitrogen','mg N/L',0), phosphorus_p:p('Total phosphorus as P','mg P/L',0),
  e_coli_mpn:p('E. coli (MPN method)','MPN/100 mL',0), e_coli_cfu:p('E. coli (culture count)','CFU/100 mL',0),
  chl_a:p('Chlorophyll-a concentration','µg/L',0), phyto:p('Phytoplankton count','cells/mL',0),
  water_depth:p('Sampling depth','m',0), river_level:p('Water level relative to stated datum','m'),
  flow:p('Stream discharge','m³/s',0),
  gas_o2:p('Gas-phase oxygen','% vol',0,100), gas_o2_ppm:p('Gas-phase oxygen','ppmv',0,1000000),
  co2:p('Atmospheric CO₂','ppmv',0,1000000), pm25:p('PM2.5 mass concentration','µg/m³',0),
  pm10:p('PM10 mass concentration','µg/m³',0),
  rainfall:p('Rainfall (measurement interval required)','mm',0),
  rh:p('Relative humidity','%',0,100), pressure:p('Atmospheric pressure','hPa',0),
  wind_speed:p('Wind speed','m/s',0), wind_dir:p('Wind direction (degrees from north)','°',0,360),
  soil_moisture:p('Volumetric soil water content','%',0,100),
  soil_temp:p('Soil temperature','°C',-273.15), soil_ph:p('Soil pH','pH'),
  ammonia_n:p('Total ammonia nitrogen','mg N/L',0), nitrite_n:p('Nitrite as nitrogen','mg N/L',0),
  biomass:p('Stock biomass','kg',0), feed:p('Feed used','kg',0), mortality:p('Mortality count','count',0),
  shell_length:p('Shell length','mm',0), survival:p('Survival rate','%',0,100),
  activity_bq_l:p('Radionuclide activity (laboratory report only)','Bq/L',0),
  dose_rate:p('Ambient radiation dose rate (separate instrument)','µSv/h',0),
  electricity:p('Electricity consumed','kWh',0), fuel:p('Liquid fuel consumed','L',0), travel:p('Travel distance','km',0),
  emissions:p('Reported greenhouse gas emissions','kg CO₂e',0),
  generation:p('Electricity generated','kWh',0), solar_irradiance:p('Solar irradiance','W/m²',0), power:p('Instantaneous electrical power','W',0),
  harvest:p('Harvest mass','kg',0), irrigation:p('Irrigation water used','L',0),
  landfill:p('Waste sent to landfill','kg',0), recycling:p('Material recycled','kg',0),
  reuse:p('Material reused','kg',0), compost:p('Material composted','kg',0)
});
const water = ['do_mg_l','do_sat','water_temp','ph','conductivity','specific_conductance','salinity','turbidity','nitrate_n','phosphorus_p','e_coli_mpn','e_coli_cfu','chl_a','water_depth'];
export const MODULES=Object.freeze({
  freshwater:{title:'Freshwater & rain',description:'River, lake and rain collection monitoring. Record sample depth and methods where applicable.',params:[...water,'rainfall','river_level','flow']},
  ocean:{title:'Ocean & coast',description:'Marine water chemistry, oxygen, depth, plankton and sample evidence.',params:[...water,'phyto']},
  air:{title:'Air & atmosphere',description:'Gas-phase oxygen and air quality observations. This is not a personal gas alarm.',params:['gas_o2','gas_o2_ppm','air_temp','rh','pressure','co2','pm25','pm10']},
  lab:{title:'Laboratory & separate radiation records',description:'Record results from identified lab methods. Oxygen cannot determine radiological contamination.',params:[...water,'gas_o2','gas_o2_ppm','phyto','activity_bq_l','dose_rate']},
  water:{title:'Water quality',description:'Freshwater and marine chemistry and microbiological evidence. Use distinct site and sample identifiers.',params:[...water,'phyto','river_level','flow','ammonia_n','nitrite_n']},
  aquaculture:{title:'Aquaculture',description:'Track stock and habitat measurements for marine and freshwater aquaculture; interpret in species and site context.',params:[...water,'ammonia_n','nitrite_n','biomass','feed','mortality','shell_length','survival','phyto']},
  climate:{title:'Climate resilience',description:'Evidence for absorptive, adaptive and transformative capacity. Enter observed site conditions; not a forecast or emergency alert.',params:['rainfall','river_level','flow','air_temp','rh','pressure','wind_speed','wind_dir','soil_moisture','soil_temp','water_temp']},
  carbon:{title:'Carbon activity records',description:'Collect quantities for a later inventory. Reported emissions must cite factors and boundaries; this is not an audited inventory.',params:['electricity','fuel','travel','emissions']},
  energy:{title:'Renewable energy',description:'Record generation, demand and measured irradiance. No connection to or control of electrical equipment.',params:['generation','electricity','solar_irradiance','power','wind_speed']},
  farming:{title:'Urban farming',description:'Track soil, growing conditions, irrigation and harvest observations.',params:['soil_moisture','soil_temp','soil_ph','air_temp','rainfall','irrigation','harvest']},
  waste:{title:'Waste reduction',description:'Record measured mass by destination and interval. Keep consistent boundaries to avoid double counting.',params:['landfill','recycling','reuse','compost']}
});
export const FIELDS=['module','site','device','sample','parameter','value','unit','observedAt','method','quality','calibrationDate','notes','source'];
const QUALITIES=['unreviewed','checked','suspect','invalid'];
const SOURCES=['manual','instrument-file','laboratory-report','legacy','demo'];
const clean=(x,n,required=false)=>{
  if(typeof x!=='string')throw Error('Expected text');
  const s=x.trim(); if((required&&!s)||s.length>n||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s))throw Error('Invalid or missing text');return s;
};
const own=(obj,k)=>Object.hasOwn(obj,k);
function iso(x) {
  if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(x)||!Number.isFinite(Date.parse(x)))throw Error('Timestamp must include seconds and timezone');
  const [y,m,d]=x.slice(0,10).split('-').map(Number);
  const test=new Date(Date.UTC(y,m-1,d));if(test.getUTCFullYear()!==y||test.getUTCMonth()!==m-1||test.getUTCDate()!==d)throw Error('Invalid calendar date');
  return new Date(x).toISOString();
}
export function recordKey(r){return JSON.stringify([r.module,r.site,r.device,r.sample,r.parameter,r.observedAt]);}
export function normalize(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Expected a reading object');
  const module=clean(input.module,30,true), parameter=clean(input.parameter,40,true);
  if(!own(MODULES,module)||!MODULES[module].params.includes(parameter))throw Error('Parameter is not valid for this workflow');
  const spec=PARAMETERS[parameter],unit=clean(input.unit,30,true);
  if(unit!==spec.unit)throw Error('Expected unit '+spec.unit);
  if(typeof input.value!=='number'&&typeof input.value!=='string')throw Error('Missing number');
  if(typeof input.value==='string'&&!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(input.value.trim()))throw Error('Invalid numeric value');
  const value=Number(input.value);
  if(!Number.isFinite(value)||(spec.min!==null&&value<spec.min)||(spec.max!==null&&value>spec.max))throw Error('Invalid value for '+spec.label);
  if(spec.unit==='count'&&!Number.isInteger(value))throw Error('Count must be a whole number');
  const observedAt=iso(input.observedAt);
  const quality=clean(input.quality,20,true),source=clean(input.source,30,true),
    method=clean(input.method,200,true),notes=clean(input.notes??'',2000),sample=clean(input.sample??'',100);
  if(!QUALITIES.includes(quality)||!SOURCES.includes(source))throw Error('Unknown quality or data source');
  if((quality==='suspect'||quality==='invalid')&&!notes)throw Error('Explain suspect or invalid measurements in notes');
  const calibrationDate=clean(input.calibrationDate??'',10);
  if(calibrationDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(calibrationDate)||iso(calibrationDate+'T00:00:00Z').slice(0,10)!==calibrationDate||calibrationDate>new Date(Date.parse(observedAt)+86400000).toISOString().slice(0,10)))throw Error('Calibration date is invalid or inconsistent with observation date');
  if(parameter==='activity_bq_l'&&(!sample||!notes||!['laboratory-report','demo'].includes(source)))throw Error('Activity requires a lab report, sample ID, radionuclide and reporting-limit details in notes');
  if(['rainfall','electricity','fuel','travel','emissions','generation','feed','mortality','harvest','irrigation','landfill','recycling','reuse','compost'].includes(parameter)&&!notes)throw Error('Record measurement period, boundary or other relevant context in notes');
  return {module,site:clean(input.site,100,true),device:clean(input.device,100,true),sample,parameter,value,unit,observedAt,method,quality,calibrationDate,notes,source};
}
export function mergeRecords(current,incoming){
  if(!Array.isArray(incoming)||!Array.isArray(current)||incoming.length>20000||current.length+incoming.length>40000)throw Error('Too many records (20,000 per import; 40,000 combined)');
  const map=new Map(current.map(r=>[recordKey(r),r])); let added=0,duplicates=0;
  for(let i=0;i<incoming.length;i++){
    let r;try{r=normalize(incoming[i]);}catch(e){throw Error('Record '+(i+1)+': '+e.message);}
    const key=recordKey(r),existing=map.get(key);
    if(existing){if(JSON.stringify(existing)!==JSON.stringify(r))throw Error('Conflicting reading at record '+(i+1)+'; no records imported. Use a distinct sample ID for genuine replicates.');duplicates++;}
    else {map.set(key,r);added++;}
  }
  return {records:[...map.values()],added,duplicates};
}
export function archive(records){return {schema:'CRSS-monitoring',version:1,records};}
export function readArchive(obj){if(!obj||obj.schema!=='CRSS-monitoring'||obj.version!==1||!Array.isArray(obj.records))throw Error('Unknown CRSS archive format');return obj.records;}
export function parseCsv(input){
  if(input.length>10000000)throw Error('File too large');
  let rows=[],row=[],cell='',quoted=false,closed=false;
  const field=()=>{row.push(cell);cell='';closed=false;};
  const line=()=>{field();if(row.some(v=>v!==''))rows.push(row);row=[];};
  const s=input.replace(/^\uFEFF/,'');
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(quoted){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++;}else {quoted=false;closed=true;}}else cell+=c;}
    else if(c===',')field();
    else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;line();}
    else if(c==='"'&&!cell&&!closed)quoted=true;
    else if(closed||c==='"')throw Error('Malformed CSV');
    else cell+=c;
  }
  if(quoted)throw Error('Unclosed CSV quotation');
  if(row.length||cell||closed)line();
  if(!rows.length)throw Error('Empty CSV');
  const header=rows.shift().map(v=>v.trim());
  if(header.length!==FIELDS.length||new Set(header).size!==FIELDS.length||!FIELDS.every(f=>header.includes(f)))throw Error('CSV headers must match the CRSS template');
  return rows.map((r,i)=>{if(r.length!==header.length)throw Error('Row '+(i+2)+' has wrong field count');return Object.fromEntries(header.map((f,j)=>[f,r[j]]));});
}
export function csvTemplate(){return FIELDS.join(',')+'\r\n';}
export function legacyRecords(obj,module){
  if(!['freshwater','ocean','air','lab'].includes(module)||!obj||Array.isArray(obj)||typeof obj!=='object')throw Error('Select a legacy Oxygen Security workflow');
  const site=obj.site??obj.location??obj.lab;
  const base={module,site:clean(site,100,true),device:'Legacy instrument unspecified',sample:clean(obj.userID??'',100,true),observedAt:obj.timestamp,method:'Legacy CRSS manual entry; instrument not documented',quality:'unreviewed',calibrationDate:'',notes:clean(obj.notes??'',2000),source:'legacy'};
  const r=[];
  const add=(parameter,value)=>{if(value!==''&&value!==null&&value!==undefined)r.push({...base,parameter,value,unit:PARAMETERS[parameter].unit});};
  add(module==='air'?'gas_o2':'do_mg_l',obj.oxygen);
  add(module==='air'?'air_temp':'water_temp',obj.temperature);
  // Old plankton count did not specify a unit. Preserve its raw text in notes, not a guessed concentration.
  if(obj.phytoplankton!==undefined&&obj.phytoplankton!=='')r.forEach(x=>{x.notes+=(x.notes?' | ':'')+'Legacy phytoplankton count (unit unknown): '+String(obj.phytoplankton);});
  if(!r.length)throw Error('No usable legacy readings');
  return r;
}
export function seriesKey(r){return JSON.stringify([r.module,r.site,r.device,r.parameter,r.source==='demo'?'demo':'observations']);}
export function getSeries(records,module){
  const map=new Map();
  for(const r of records){if(r.module!==module)continue;const k=seriesKey(r);if(!map.has(k))map.set(k,[]);map.get(k).push(r);}
  for(const rs of map.values())rs.sort((a,b)=>a.observedAt.localeCompare(b.observedAt)||a.sample.localeCompare(b.sample));
  return map;
}
export function demoRecords(){
  const entries={freshwater:['do_mg_l',7.7,8.1,7.9],ocean:['salinity',33.2,33.4,33.1],air:['gas_o2',20.8,20.9,20.8],lab:['water_temp',19.5,19.7,19.6],water:['turbidity',4.1,5.6,4.8],aquaculture:['do_mg_l',7.4,7.0,7.6],climate:['rainfall',2,7,1],carbon:['electricity',42,38,47],energy:['generation',11,13,9],farming:['soil_moisture',24,29,26],waste:['recycling',6,8,7]};
  return Object.entries(entries).flatMap(([module,[parameter,...values]])=>values.map((value,i)=>normalize({module,site:'DEMO site',device:'DEMO instrument',sample:'DEMO-'+(i+1),parameter,value,unit:PARAMETERS[parameter].unit,observedAt:'2026-12-'+(20+i)+'T00:00:00Z',method:'Simulated, not measured',quality:'unreviewed',calibrationDate:'',notes:'Illustrative daily example, not evidence',source:'demo'})));
}
const ITERATIONS=600000;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s);};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const aad=enc.encode('CRSS-monitoring-encrypted-v1');
async function keyFor(pass,salt){
  if(typeof pass!=='string'||pass.length<12||pass.length>256)throw Error('Use a passphrase of at least 12 characters (maximum 256)');
  if(!globalThis.crypto?.subtle)throw Error('Encryption requires Web Crypto in a supported secure browser context (HTTPS, localhost or supported local files)');
  const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptArchive(records,pass){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await keyFor(pass,salt);
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,enc.encode(JSON.stringify(archive(records))));
  return {schema:'CRSS-monitoring-encrypted',version:1,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,cipher:'AES-256-GCM',salt:b64(salt),iv:b64(iv),payload:b64(new Uint8Array(bytes))};
}
export async function decryptArchive(obj,pass){
  if(obj?.schema!=='CRSS-monitoring-encrypted'||obj.version!==1||obj.iterations!==ITERATIONS||obj.kdf!=='PBKDF2-SHA256'||obj.cipher!=='AES-256-GCM'||typeof obj.payload!=='string'||obj.payload.length>14000000)throw Error('Invalid encrypted archive');
  const salt=unb64(obj.salt),iv=unb64(obj.iv);
  if(salt.length!==16||iv.length!==12)throw Error('Invalid archive parameters');
  const key=await keyFor(pass,salt);
  let bytes;try{bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad},key,unb64(obj.payload));}catch{throw Error('Cannot decrypt: wrong passphrase or damaged archive');}
  return readArchive(JSON.parse(dec.decode(bytes)));
}
