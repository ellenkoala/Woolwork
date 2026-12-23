// ── Project backups ─────────────────────────────────────────────────────────
// Backup files hold {woolwork:"knitting"|"spinning", projects:[…], customStitches:[…]}.
// Older backups were a bare project or list of projects; those can be imported too.
// Pure functions only. Importing never replaces an existing project.
import { newId, makeSection, migrateProject } from "./utils.js";

const isObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
const objOf=v=>isObj(v)?v:{};
const listOf=v=>Array.isArray(v)?v.filter(isObj):[];
const str=v=>v==null?"":String(v);

export function buildBackup(kind,projects,customStitches=[]){
  const used=new Set(projects.flatMap(p=>(p.sections||[]).flatMap(s=>s.grid.flatMap(row=>row.map(c=>c.stitch)))));
  return {woolwork:kind,projects,customStitches:customStitches.filter(s=>used.has(s.id))};
}

function cleanSection(s){
  if(!isObj(s)||!Array.isArray(s.grid)||!s.grid.length||!s.grid.every(r=>Array.isArray(r)&&r.length))return null;
  const grid=s.grid.map(row=>row.map(c=>({stitch:str(c?.stitch)||"empty",yarn:c?.yarn??null})));
  const rows=grid.length;
  const row=r=>Number.isInteger(r)&&r>=0&&r<rows?r:rows-1;
  const {id,name,cols,...rest}=s;
  return {
    ...makeSection(str(name)||"Section",1,1),...rest,
    id:str(id)||newId(),grid,rows,cols:cols>0?cols:Math.max(...grid.map(r=>r.length)),currentRow:row(s.currentRow),
    pieces:listOf(s.pieces).map(p=>({...p,id:str(p.id)||newId(),name:str(p.name),times:p.times>0?p.times:null,row:row(p.row),tallies:objOf(p.tallies),memos:objOf(p.memos)})),
  };
}

// Returns a project the app can safely open, or null if it isn't one of this kind
function cleanProject(p,kind){
  if(!isObj(p)||!str(p.name).trim())return null;
  const base={...p,id:str(p.id)||newId(),name:str(p.name),photos:listOf(p.photos),log:listOf(p.log)};
  if(kind==="spinning")return Array.isArray(p.sections)?null:base;
  const sections=listOf(p.sections).map(cleanSection).filter(Boolean);
  if(!sections.length)return null;
  return migrateProject({
    ...base,sections,yarn:str(p.yarn),needles:str(p.needles),notes:str(p.notes),
    yarnPalette:listOf(p.yarnPalette).map(y=>({...y,name:str(y.name),color:/^#[0-9a-f]{6}$/i.test(y.color)?y.color:"#d4c5b0"})),
    activeSectionId:sections.some(s=>s.id===p.activeSectionId)?p.activeSectionId:sections[0].id,
  });
}

export function parseBackup(text,kind){
  let data;
  try{data=JSON.parse(text);}catch{throw new Error("This isn't a Woolwork backup file. Choose the .json file you got from Backup (JSON).");}
  const wrapped=isObj(data)&&Array.isArray(data.projects);
  const list=wrapped?data.projects:Array.isArray(data)?data:[data];
  const looksKnitting=wrapped&&data.woolwork?data.woolwork==="knitting":list.some(p=>Array.isArray(p?.sections));
  const looksSpinning=wrapped&&data.woolwork?data.woolwork==="spinning":list.some(p=>isObj(p)&&("fibers" in p||"fiberType" in p||"plies" in p));
  if(kind==="knitting"&&looksSpinning&&!looksKnitting)throw new Error("This is a spinning backup. Import it from the Spinning page.");
  if(kind==="spinning"&&looksKnitting)throw new Error("This is a knitting backup. Import it from the Knitting page.");
  const projects=(kind==="spinning"&&!looksSpinning?[]:list).map(p=>cleanProject(p,kind)).filter(Boolean);
  if(!projects.length)throw new Error(`No ${kind} projects were found in this file.`);
  return {
    projects,
    unreadable:list.length-projects.length,
    customStitches:wrapped?listOf(data.customStitches).filter(s=>str(s.id).startsWith("custom_")&&s.symbol).map(s=>({...s,label:str(s.label),abbr:str(s.abbr),symbol:str(s.symbol),desc:str(s.desc),group:"custom"})):[],
  };
}

function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;
  const ka=Object.keys(a),kb=Object.keys(b);
  return ka.length===kb.length&&ka.every(k=>k in b&&same(a[k],b[k]));
}

// Adds incoming projects in front of the existing ones. An identical project is skipped; one
// that shares an id but differs comes in as a separate copy.
export function mergeImported(existing,incoming,kind){
  const added=[];let skipped=0;
  incoming.forEach(p=>{
    const match=[...existing,...added].find(e=>e.id===p.id);
    if(!match)added.push(p);
    else if(same(cleanProject(match,kind),p))skipped++;
    else added.push({...p,id:newId(),name:`${p.name} (imported)`});
  });
  return {projects:[...added,...existing],added,skipped};
}

export function importSummary({added,skipped},unreadable){
  const n=(count,word)=>`${count} project${count===1?"":"s"} ${word}`;
  return [
    added.length?`Imported: ${added.map(p=>p.name).join(", ")}.`:"Nothing new to import.",
    skipped?`${n(skipped,skipped===1?"was":"were")} already here.`:"",
    unreadable?`${n(unreadable,"couldn't be read")}.`:"",
  ].filter(Boolean).join("\n");
}
