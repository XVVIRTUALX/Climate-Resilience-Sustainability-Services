// Build a file:// compatible edition from the maintained CRSS source.
// No dependencies, no network, no customer data or archived experimental pages.
import {readFile,writeFile,mkdir,copyFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const services=['aquaculture','carbon-audits','climate-resilience','renewable-energy','urban-farming','waste-reduction','water-quality'];
export const pages=['index.html','access.html','director.html','terms.html','oxygen-security.html','oxygen-monitor.html','freshwater.html','ocean.html','air.html','lab.html','monitor/index.html','monitor/equipment.html',...services.flatMap(s=>[s+'/index.html',s+'/workspace.html'])];
const assets=['assets/ptech-logo.webp','monitor/monitor.css'];
export async function buildPortable(output){
  output=path.resolve(output);
  if(output===root||root.startsWith(output+path.sep))throw Error('Use a new output directory, not the source directory or its ancestor.');
  try{await stat(output);throw Error('Output directory already exists. Choose a new folder.');}catch(e){if(e.code!=='ENOENT')throw e;}
  // These sources use only top-level named imports/exports, with no dynamic imports.
  const modules=await Promise.all(['core','roles','app'].map(async name=>{
    const source=await readFile(path.join(root,'monitor',name+'.mjs'),'utf8');
    const classic=source.replace(/^import\s*\{[^\n]*\}\s*from\s*['"][^'"]+['"];\s*$/gm,'').replace(/^export\s+(?=(?:async\s+)?function\b|const\b)/gm,'');
    if(/^\s*(?:import|export)\b/m.test(classic)||/\bimport\s*\(/.test(classic))throw Error('Unsupported module syntax: '+name);
    return classic;
  }));
  const bundle='/* CRSS portable edition: generated from core.mjs, roles.mjs and app.mjs. */\n(function(){\n"use strict";\n'+modules.join('\n')+'\n})();\n';
  new Script(bundle,{filename:'app.portable.js'});
  await mkdir(output,{recursive:true});
  async function put(name,value){const target=path.join(output,name);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,value);}
  const css=await readFile(path.join(root,'monitor/monitor.css'),'utf8');
  const access=await readFile(path.join(root,'access.js'),'utf8');
  new Script(access,{filename:'access.js'});
  const hash=value=>"'sha256-"+createHash('sha256').update(value).digest('base64')+"'";
  if(/<\/script/i.test(bundle)||/<\/script/i.test(access)||/<\/style/i.test(css))throw Error('Unsafe inline source delimiter.');
  for(const name of assets){const target=path.join(output,name);await mkdir(path.dirname(target),{recursive:true});await copyFile(path.join(root,name),target);}
  for(const name of pages){
    let html=await readFile(path.join(root,name),'utf8');
    html=html.replace(/href="(\.\/[^"#?]+\/)"/g,'href="$1index.html"');
    if(/<script type="module" src="[^"]*app\.mjs"><\/script>/.test(html)){
      // file:// origins may be opaque: inline exact, hash-authorised code and CSS.
      html=html.replace(/<script type="module" src="[^"]*app\.mjs"><\/script>/,()=>'<script>'+bundle+'</script>');
      html=html.replace(/<link rel="stylesheet" href="[^"]*monitor\.css">/,()=>'<style>'+css+'</style>');
      html=html.replace("script-src 'self'; style-src 'self';","script-src "+hash(bundle)+"; style-src "+hash(css)+";");
    }
    if(name==='access.html'){
      html=html.replace('<script src="access.js"></script>',()=>'<script>'+access+'</script>');
      html=html.replace('<link rel="stylesheet" href="monitor/monitor.css">',()=>'<style>'+css+'</style>');
      html=html.replace("script-src 'self'; style-src 'self';","script-src "+hash(access)+"; style-src "+hash(css)+";");
    }
    if(name==='index.html')html=html.replace('<p class="notice">','<p class="notice"><strong>USB / local edition.</strong> All included workspaces open locally. No connection is needed for manual recording. Online references still need Internet. <br>');
    if(name==='monitor/equipment.html')html=html.replace('<main class="guide">','<main class="guide"><p class="notice">Manufacturer references open online only. The guide itself is local.</p>');
    await put(name,html);
  }
  await put('START-HERE.txt',`PŪTAIAOTECH — CRSS portable review edition
1. Extract the whole ZIP to a folder on a trusted computer or USB drive. Keep all folders together.
2. Double-click index.html (Edge, Chrome or another modern browser). No local server or installation is required by this edition.
3. Open the draft Terms & Conditions first, acknowledge them and continue to simulated sign-in. Choose a fictional rostered profile, confirm the draft individual access conditions, then choose one industry, the monthly or annual proposed plan, a fictional project name and job/visit reference. Director / Team Manager review also requires terms, simulated sign-in and individual access acknowledgement. Try Load simulated data first. The app does not need Wi-Fi for manual recording and CSV/JSON files.
4. Save encrypted archives to your approved drive. The browser may default to Downloads: enable Ask where to save, choose the USB folder, and reopen the archive to verify. Do not store passwords in this folder. Close only after verified save. A browser that does not support Web Crypto on local files cannot use encrypted archives; do not enter sensitive data on it.
5. External manufacturer and guidance links require Internet. Payment and account activation are not available. Read proposed Terms & Conditions from the homepage or Access & payments; the terms page itself works offline.
6. The local edition is a portable review build, not a validated monitoring instrument or licensed commercial release. No real equipment connected; no safety/compliance decisions. Keep HOLD-SEC: use a trusted device, practice data only until security and field validation are accepted.
7. The access workflow is a simulation; direct local or online files are not secured by it. No passwords, identity details or actual customer records. All records are in memory; no automatic persistence or synchronization. Each app has its own session. Export before switching pages. Switch job, start another project or change rostered operator only after current readings are saved and the encrypted archive is verified. Each starts a fresh practice session after terms and simulated sign-in. Switching job retains the project name; handover retains project and job. Previous archives remain separate local files; there is no shared project register or automatic handover of records. The combined hub keeps readings while switching its workspaces.
`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.argv[2])throw Error('Usage: node tools/build-portable.mjs NEW_OUTPUT_DIRECTORY');
  await buildPortable(process.argv[2]);
}
