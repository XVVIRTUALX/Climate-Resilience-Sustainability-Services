// CRSS job-role app catalogue. These are scoped local workspaces, not authentication or authorization.
import {MODULES,PARAMETERS} from './core.mjs';
const workflow=(id,title,description,params=null,target='record')=>({id,title,description,params,target});
const review=(title='Reporting & review',description='Review measurement records, document exclusions and export evidence for qualified review.')=>workflow('review',title,description,null,'register');
const guide=(title='Resources & guidance',description='Review the role-specific recording guidance and retain original evidence.')=>workflow('guide',title,description,null,'guidance');
export const ROLE_APPS=Object.freeze({
  carbon:{title:'Carbon Audits',path:'carbon-audits/workspace.html',landing:'carbon-audits/index.html',roles:'Carbon inventory assistant · emissions data analyst · sustainability reporting officer',site:'Organisation / facility code',device:'Activity source / meter or document ID',sample:'Record / transaction ID',method:'Evidence / methodology reference',context:'Reporting period, organisational boundary, activity category, source document and factor reference if applicable.',hint:'e.g. electricity invoice; factor version',workflows:[
    workflow('tracking','Emission Tracking','Record energy, fuel and travel activity quantities. Keep billing periods and source identifiers distinct.',['electricity','fuel','travel']),
    workflow('estimate','Emissions estimate','Calculate a draft estimate from a documented activity quantity and a user-verified factor. The original source and reporting boundary are required.',['emissions'],'estimate'),
    review('Reporting & Compliance','Review activity and estimated emissions evidence against the chosen inventory methodology; export for verification, not as a compliance certificate.'),
    guide('Resources & Guides','Use the appropriate reporting-year emissions factor source and document any assumptions or exclusions.')
  ],guidance:['Collect original invoices, fuel records and travel logs before calculating emissions. Identify period, activity unit and organisation boundary.','Keep the activity value, factor value, factor unit, reporting year and method reference together. The estimate tool does not supply a factor or infer emissions scope.','Avoid double counting and retain a separate record of exclusions and adjustments. A qualified reviewer must determine any reporting obligations.'],resources:[{title:'NZ Ministry for the Environment – Measuring Emissions Guide',url:'https://environment.govt.nz/what-you-can-do/calculate-your-emissions/measuring-emissions-guide/'},{title:'GHG Protocol – Corporate Standard',url:'https://ghgprotocol.org/corporate-standard'}]},
  aquaculture:{title:'Aquaculture',path:'aquaculture/workspace.html',landing:'aquaculture/index.html',roles:'Aquaculture technician · marine farm worker · hatchery technician',site:'Farm / tank or farm-zone code',device:'Probe / instrument or batch ID',sample:'Stock / sample or replicate ID',method:'Sampling / husbandry protocol',context:'Species, stock stage, depth, tide or flow, feeding interval and site conditions.',hint:'e.g. optical DO; stock observation',workflows:[
    workflow('marine','Marine Farming','Track marine habitat and stock observations for shellfish, seaweed and marine fish.',['do_mg_l','do_sat','water_temp','salinity','ph','turbidity','water_depth','chl_a','phyto','biomass','shell_length','survival','mortality']),
    workflow('freshwater','Freshwater Aquaculture','Track freshwater stock, water chemistry, feeding and mortality.',['do_mg_l','do_sat','water_temp','ph','conductivity','ammonia_n','nitrite_n','nitrate_n','feed','biomass','survival','mortality']),
    review('Environmental Compliance','Prepare measurement evidence for review against site-, species- and consent-specific conditions; no automatic compliance determination.'),
    guide('Resources & Guides')
  ],guidance:['Use a stable farm, stock and sample identifier. Record species, life stage and environmental context.','Check dissolved oxygen units, temperature, salinity and the method used to determine each measurement.','Monitor instruments and calibration as required by the manufacturer. Retain original records for review; this app does not control aeration or feeding.']},
  climate:{title:'Climate Resilience',path:'climate-resilience/workspace.html',landing:'climate-resilience/index.html',roles:'Climate adaptation officer · environmental field officer · resilience project coordinator',site:'Community / monitoring station code',device:'Weather station / gauge ID',sample:'Observation or survey ID',method:'Observation / survey protocol',context:'Site, event and measurement interval; describe reference datum and relevant changes.',hint:'e.g. rain gauge daily total; surveyed datum',workflows:[
    workflow('adaptive','Adaptive capacity','Record environmental changes relevant to longer-term adaptation.',['rainfall','soil_moisture','soil_temp','air_temp','water_temp','flow']),
    workflow('absorptive','Absorptive capacity','Document conditions during and after disturbances; preserve observed intervals.',['rainfall','river_level','flow','wind_speed','wind_dir','rh','pressure','air_temp']),
    workflow('transformative','Transformative capacity','Compare repeatable observations across longer-term land, water and infrastructure interventions.',['rainfall','river_level','flow','soil_moisture','soil_temp','air_temp','water_temp']),
    review('Outputs & evidence'),guide('Services & guidance')
  ],guidance:['Record the reference datum, observation interval, location and instrument deployment conditions.','Repeat observations using comparable methods; document relocation, disturbance or instrument changes.','Use the evidence to inform community-led decisions; no forecasts, emergency warnings or resilience rating are generated.']},
  energy:{title:'Renewable Energy',path:'renewable-energy/workspace.html',landing:'renewable-energy/index.html',roles:'Renewable energy technician · solar project technician · energy data officer',site:'Project / generation site code',device:'Asset / meter or instrument ID',sample:'Measurement / test ID',method:'Meter / test protocol',context:'Reporting interval, system configuration, meter reference and environmental conditions.',hint:'e.g. meter interval; irradiance measurement',workflows:[
    workflow('solar','Solar Projects','Record electrical energy and power, irradiance and demand. Record intervals to distinguish energy from instantaneous power.',['generation','electricity','solar_irradiance','power']),
    workflow('wind','Wind Energy','Record wind speed, generation, demand and instantaneous electrical power.',['wind_speed','generation','electricity','power']),
    review('Performance records'),guide('Resources & Tools')
  ],guidance:['Keep energy (kWh), power (W) and irradiance (W/m²) as separate measured quantities.','Document time interval, instrument ID and calibration where applicable; use comparable test conditions.','This app records data only. It does not connect to, certify or control electrical systems.']},
  farming:{title:'Urban Farming',path:'urban-farming/workspace.html',landing:'urban-farming/index.html',roles:'Urban grower · community garden coordinator · regenerative farming assistant',site:'Garden / growing bed code',device:'Soil probe / scale or meter ID',sample:'Plot / crop or replicate ID',method:'Growing / sampling method',context:'Crop, bed, soil, irrigation period, measurement depth and weather conditions.',hint:'e.g. soil-moisture probe; harvest weigh-in',workflows:[
    workflow('community','Community Projects','Record plot conditions, irrigation and harvest evidence.',['soil_moisture','soil_temp','soil_ph','irrigation','harvest','rainfall','air_temp']),
    workflow('workforce','Workforce Development','Practise and document consistent growing observations. Use simulated data for training, not field evidence.',['soil_moisture','soil_temp','soil_ph','irrigation','harvest']),
    review('Growing records'),guide('Resources')
  ],guidance:['Use a consistent garden, bed and crop identifier. Record soil measurement depth and method.','Use an appropriate measurement interval for irrigation and harvest. Document precipitation and growing conditions separately.','Keep simulated practice readings separate from actual site records.']},
  waste:{title:'Waste Reduction',path:'waste-reduction/workspace.html',landing:'waste-reduction/index.html',roles:'Waste minimisation officer · recycling coordinator · circular economy technician',site:'Project / collection point code',device:'Scale / weighbridge or record ID',sample:'Batch / collection ID',method:'Weighing / classification method',context:'Material category, destination, time interval, weighing method and contamination or uncertainty notes.',hint:'e.g. calibrated scale; material manifest',workflows:[
    workflow('recycling','Recycling Programs','Record recycling, reuse, composting and landfill masses by destination.',['recycling','reuse','compost','landfill']),
    workflow('training','Training & Upskilling','Practise recording material streams and their measured masses.',['recycling','reuse','compost','landfill']),
    review('Material flow records'),guide('Resources')
  ],guidance:['Use a consistent reporting interval and material category. Record actual mass and destination, not just bin volume.','Avoid double counting transfers and reprocessing. Report contamination, uncertainty and exclusions in notes.','Retain weighbridge tickets or other source evidence. No waste diversion or compliance claim is generated automatically.']},
  water:{title:'Water Quality',path:'water-quality/workspace.html',landing:'water-quality/index.html',roles:'Water quality technician · environmental scientist · field sampling officer',site:'Sampling station code',device:'Sonde / probe or laboratory ID',sample:'Sample / replicate ID',method:'Analytical / field method',context:'Water body, matrix, sampling depth, tide or flow, weather, reporting limit and preservation details where relevant.',hint:'e.g. calibrated sonde; lab method version',workflows:[
    workflow('field','Water-quality measurements','Record physical and chemical measurements with a documented method.',['do_mg_l','do_sat','water_temp','ph','conductivity','specific_conductance','salinity','turbidity','water_depth','river_level','flow']),
    workflow('lab','Evidence & laboratory methods','Record validated nutrient, microbiological and biological results; identify method and reporting limit.',['nitrate_n','phosphorus_p','ammonia_n','nitrite_n','e_coli_mpn','e_coli_cfu','chl_a','phyto']),
    review('Water quality register'),guide('Resources & Guides')
  ],guidance:['Record actual sampling matrix, depth, location and calibrated instrument or analytical method.','Do not interchange microbiological MPN and CFU results or nitrate and nitrate-as-nitrogen without a verified conversion.','Keep original laboratory results and reporting limits; no water safety or regulatory determination is made.']},
  freshwater:{title:'Freshwater & Rain',path:'freshwater.html',landing:'oxygen-security.html',roles:'Freshwater field monitoring technician · hydrology assistant',site:'River / lake or rain station code',device:'Probe / gauge or laboratory ID',sample:'Sample / observation ID',method:'Sampling / gauge method',context:'Water body, depth, flow, rainfall interval and environmental conditions.',hint:'e.g. optical DO; gauge daily total',workflows:[
    workflow('water','Dissolved oxygen & water chemistry','Record calibrated water chemistry and oxygen observations.',['do_mg_l','do_sat','water_temp','ph','conductivity','specific_conductance','salinity','turbidity','nitrate_n','phosphorus_p','e_coli_mpn','e_coli_cfu','chl_a','water_depth']),
    workflow('rain','Rain & hydrology','Record rainfall intervals, relative water level and stream discharge.',['rainfall','river_level','flow']),review(),guide()
  ],guidance:['Differentiate dissolved oxygen concentration from saturation. Record sample depth and temperature.','Record rain gauge interval and reference datum for river level.','Retain original field records and method details.']},
  ocean:{title:'Ocean & Coast',path:'ocean.html',landing:'oxygen-security.html',roles:'Marine monitoring technician · coastal environmental scientist',site:'Marine station / transect code',device:'Marine sonde / lab instrument ID',sample:'Sample / replicate ID',method:'Marine sampling / analytical method',context:'Depth, tide, salinity, sea state, sample matrix and analytical method.',hint:'e.g. optical DO; marine profile',workflows:[
    workflow('chemistry','Marine oxygen & chemistry','Record dissolved oxygen, marine chemistry and sampling conditions.',['do_mg_l','do_sat','water_temp','ph','conductivity','specific_conductance','salinity','turbidity','nitrate_n','phosphorus_p','e_coli_mpn','e_coli_cfu','water_depth']),
    workflow('biology','Plankton & biological observations','Record measured plankton and chlorophyll results, keeping the method and sample identity distinct.',['phyto','chl_a','water_temp','water_depth','salinity']),review(),guide()
  ],guidance:['Record tide, depth, sampling time and salinity.','Identify the sample and analytical method used for plankton and chlorophyll measurements.','No automated interpretation of marine habitat safety or ecological status.']},
  air:{title:'Air & Atmosphere',path:'air.html',landing:'oxygen-security.html',roles:'Air quality monitoring technician · atmospheric research assistant',site:'Air monitoring station code',device:'Gas / air quality instrument ID',sample:'Observation / replicate ID',method:'Air sampling / instrument method',context:'Indoor/outdoor context, environmental conditions, interval and calibration details.',hint:'e.g. gas-phase analyser; interval',workflows:[
    workflow('oxygen','Gas-phase Oxygen','Record measured gas oxygen fraction in the instrument-reported units.',['gas_o2','gas_o2_ppm','air_temp','rh','pressure']),
    workflow('quality','Atmospheric observations','Record independent atmospheric gas and particle measurements.',['co2','pm25','pm10','air_temp','rh','pressure']),review(),guide()
  ],guidance:['Gas-phase oxygen is not dissolved oxygen. Keep percentage by volume and ppmv units distinct.','Record the actual instrument, measurement conditions and method.','The app is not a personal gas alarm, confined-space safety assessment or emergency warning tool.']},
  lab:{title:'Laboratory & Separate Radiation Records',path:'lab.html',landing:'oxygen-security.html',roles:'Laboratory technician · analytical sample records officer',site:'Laboratory / sampling station code',device:'Laboratory instrument or report ID',sample:'Sample / laboratory accession ID',method:'Analytical method / report reference',context:'Matrix, sample ID, validated method, reporting limit, units and report reference.',hint:'e.g. laboratory method and report reference',workflows:[
    workflow('laboratory','Laboratory measurements','Record identified physical, chemical, gas and biological results from specific methods.',['do_mg_l','do_sat','water_temp','ph','conductivity','specific_conductance','salinity','turbidity','nitrate_n','phosphorus_p','e_coli_mpn','e_coli_cfu','chl_a','water_depth','gas_o2','gas_o2_ppm','phyto']),
    workflow('radiation','Separate radiation records','Record independently measured radionuclide activity or ambient dose rate. Never infer radiation from oxygen readings.',['activity_bq_l','dose_rate']),review(),guide()
  ],guidance:['Retain original reports and source methods. Use separate test and sample identifiers.','Radiological activity records require the radionuclide, reporting-limit details and laboratory report identity; dose rate is a separate measurement.','No radiation safety or emergency determinations are made.']}
});
export const OXYGEN_MODULES=Object.freeze(['freshwater','ocean','air','lab']);
export function allowedModules(scope='all'){
  if(scope==='all')return Object.keys(MODULES);
  if(scope==='oxygen')return [...OXYGEN_MODULES];
  if(Object.hasOwn(ROLE_APPS,scope))return [scope];
  throw Error('Unknown app scope');
}
export function initialMode(scope,requested,fallback){
  const allowed=allowedModules(scope);
  return allowed.includes(requested)?requested:allowed.includes(fallback)?fallback:allowed[0];
}
export function assertAppRecords(scope,records){
  const allowed=allowedModules(scope);
  if(!Array.isArray(records))throw Error('Expected a list of readings');
  if(records.some(r=>!r||!allowed.includes(r.module)))throw Error('This file contains records for another CRSS app. No records were imported. Use the combined monitoring hub for mixed archives.');
  return records;
}
export function selectWorkflow(mode,id){
  const role=ROLE_APPS[mode];if(!role)throw Error('Unknown workspace');
  return role.workflows.find(w=>w.id===id)||role.workflows[0];
}
export function workflowParameters(mode,workflow){
  const all=MODULES[mode].params;
  return workflow?.params?all.filter(p=>workflow.params.includes(p)):all;
}
export function emissionEstimate(activityType,amount,factor,reference,period){
  const activity=PARAMETERS[activityType];
  if(!['electricity','fuel','travel'].includes(activityType)||!activity)throw Error('Choose a supported activity type');
  if(typeof amount==='string'&&!amount.trim()||typeof factor==='string'&&!factor.trim()||!['number','string'].includes(typeof amount)||!['number','string'].includes(typeof factor))throw Error('Enter the activity quantity and factor');
  const a=Number(amount),f=Number(factor);
  if(!Number.isFinite(a)||!Number.isFinite(f)||a<0||f<0||!Number.isFinite(a*f))throw Error('Use finite non-negative quantities and factors');
  if(typeof reference!=='string'||!reference.trim()||reference.length>500||typeof period!=='string'||!period.trim()||period.length>500)throw Error('Document factor source, version, reporting period and boundary');
  return {value:a*f,unit:'kg CO₂e',method:'Calculated: activity × documented emission factor',notes:'Draft estimate: '+activity.label+' '+a+' '+activity.unit+' × '+f+' kg CO₂e/'+activity.unit+'; factor source: '+reference.trim()+'; period/boundary: '+period.trim()+'. Review before reporting.'};
}
