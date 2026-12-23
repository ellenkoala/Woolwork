// ── Pure helper functions, shared across the app ────────────────────────────
// No React state or hooks here — safe to import from anywhere, and easy to test.

export function createGrid(rows,cols){return Array.from({length:rows},()=>Array.from({length:cols},()=>({stitch:"empty",yarn:null})));}
// 8 random chars, not 4: ids created in the same millisecond share a timestamp prefix,
// so the random part carries all the uniqueness. 4 chars (~1.7M combos) collided often
// enough to matter — and a collision silently deletes two items at once, since deletes
// filter by id.
export function newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,10);}
export function today(){return new Date().toISOString().slice(0,10);}
export function contrastText(hex){if(!hex)return"#000";const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);return(r*299+g*587+b*114)/1000>128?"#222":"#fff";}
export function hexToRgba(hex,a){const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);return`rgba(${r},${g},${b},${a})`;}

export const MONTH_NAMES=["January","February","March","April","May","June","July","August","September","October","November","December"];
export function formatFlexDate(d){if(!d)return"";const[y,m,day]=d.split("-");if(!m)return y;if(!day)return`${MONTH_NAMES[parseInt(m)-1]} ${y}`;return`${parseInt(day)} ${MONTH_NAMES[parseInt(m)-1]} ${y}`;}
export function parsePurchaseDate(d){if(!d)return{y:"",m:"",day:""};const[y="",m="",day=""]= d.split("-");return{y,m,day};};
// Inverse of parsePurchaseDate: builds "YYYY", "YYYY-MM" or "YYYY-MM-DD" from the
// three optional form fields. No year means no date at all.
export function buildPurchaseDate(y,m,d){
  if(!y)return"";
  return [y, m&&m.padStart(2,"0"), d&&String(parseInt(d)).padStart(2,"0")].filter(Boolean).join("-");
}

// ── localStorage ──────────────────────────────────────────────────────────
// Reads and parses a JSON value, falling back if it's missing or unreadable.
export function loadJSON(key,fallback){
  try{const s=localStorage.getItem(key);return s?JSON.parse(s):fallback;}catch{return fallback;}
}

// ── HTML escaping (for exported files) ────────────────────────────────────
export function escapeHtml(v){
  return String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}

export function makeSection(name="Section 1",rows=20,cols=30){
  return {id:newId(),name,rows,cols,grid:createGrid(rows,cols),completedRows:[],currentRow:rows-1,currentCol:null,rowNotes:{},rowWidths:{},rowRepeats:{},mistakeMarkers:{},stitchMarkers:[],repeatMarkers:[],patternRepeats:[],rowRangeTrackers:[],repeatBlock:null,pieces:[],activePieceId:null};
}

// ── Resizing ─────────────────────────────────────────────────────────────
// Adds (positive) or removes (negative) rows/columns at each edge of a section and returns
// the changed fields. Everything tied to a row or stitch — ticks, notes, markers, custom
// widths, trackers — moves with it; only what sits in a removed edge is dropped.
export function resizeSection(section,{dTop=0,dBottom=0,dLeft=0,dRight=0}){
  const s=migrateSection(section);
  const rows=Math.max(1,s.rows+dTop+dBottom),cols=Math.max(1,s.cols+dLeft+dRight);
  const rowOk=r=>r>=0&&r<rows;
  const clamp=(v,max)=>Math.max(0,Math.min(max,v));

  const grid=createGrid(rows,cols),rowWidths={};
  s.grid.forEach((srcRow,ri)=>{
    const r=ri+dTop;
    if(!rowOk(r))return;
    let width=cols;
    if(s.rowWidths[ri]!=null){
      // A custom-width row keeps its own width, less any columns removed from it
      width=srcRow.length+dLeft;
      if(dRight<0)width=srcRow.length>s.cols?width+dRight:Math.min(width,cols);
      width=Math.max(1,Math.min(300,width));
      if(width!==cols)rowWidths[r]=width;
    }
    grid[r]=Array.from({length:width},(_,c)=>srcRow[c-dLeft]?{...srcRow[c-dLeft]}:{stitch:"empty",yarn:null});
  });

  const moveRows=list=>list.map(r=>r+dTop).filter(rowOk);
  const moveRowKeys=obj=>Object.fromEntries(Object.entries(obj).map(([r,v])=>[+r+dTop,v]).filter(([r])=>rowOk(r)));
  // "row_col" keys; null if that stitch no longer exists
  const moveCell=key=>{
    const [r,c]=key.split("_").map(Number);
    return grid[r+dTop]?.[c+dLeft]?`${r+dTop}_${c+dLeft}`:null;
  };

  const moveBlock=b=>{
    if(!b)return null;
    const cStart=Math.max(0,b.cStart+dLeft),cEnd=Math.min(cols-1,b.cEnd+dLeft);
    return cStart<=cEnd?{...b,cStart,cEnd}:null;
  };

  return {
    rows,cols,grid,rowWidths,
    completedRows:moveRows(s.completedRows),
    currentRow:clamp((s.currentRow??s.rows-1)+dTop,rows-1),
    currentCol:s.currentCol==null?null:clamp(s.currentCol+dLeft,cols-1),
    rowNotes:moveRowKeys(s.rowNotes),
    rowRepeats:moveRowKeys(s.rowRepeats),
    mistakeMarkers:Object.fromEntries(Object.entries(s.mistakeMarkers).map(([k,v])=>[moveCell(k),v]).filter(([k])=>k)),
    stitchMarkers:s.stitchMarkers.map(moveCell).filter(Boolean),
    repeatMarkers:s.repeatMarkers
      .map(m=>({...m,rStart:Math.max(0,m.rStart+dTop),rEnd:Math.min(rows-1,m.rEnd+dTop),cStart:Math.max(0,m.cStart+dLeft),cEnd:Math.min(cols-1,m.cEnd+dLeft)}))
      .filter(m=>m.rStart<=m.rEnd&&m.cStart<=m.cEnd),
    // Trackers store row numbers as shown on screen, counted from the bottom
    rowRangeTrackers:s.rowRangeTrackers
      .map(t=>({...t,startDisplay:Math.max(1,t.startDisplay+dBottom),endDisplay:Math.min(rows,t.endDisplay+dBottom),tickedRows:moveRows(t.tickedRows||[])}))
      .filter(t=>t.startDisplay<=t.endDisplay),
    repeatBlock:moveBlock(s.repeatBlock),
    pieces:s.pieces.map(p=>({...p,row:clamp(p.row+dTop,rows-1),tallies:moveRowKeys(p.tallies),memos:moveRowKeys(p.memos)})),
  };
}

// Edge changes that trim a section down to its used cells (any stitch, or a yarn colour).
// Never adds rows or columns; an empty chart is left as it is.
export function fitEdges(grid,rows,cols){
  let top=Infinity,bottom=-1,left=Infinity,right=-1;
  grid.forEach((row,r)=>row.forEach((cell,c)=>{
    if((!cell.stitch||cell.stitch==="empty")&&!cell.yarn)return;
    top=Math.min(top,r);bottom=Math.max(bottom,r);left=Math.min(left,c);right=Math.max(right,c);
  }));
  if(bottom<0)return{dTop:0,dBottom:0,dLeft:0,dRight:0};
  return{dTop:0-top,dBottom:Math.min(0,bottom-(rows-1)),dLeft:0-left,dRight:Math.min(0,right-(cols-1))};
}

// ── Selection helpers ────────────────────────────────────────────────────
export function extractSelection(grid,sel){
  const r1=Math.min(sel.r1,sel.r2),r2=Math.max(sel.r1,sel.r2);
  const c1=Math.min(sel.c1,sel.c2),c2=Math.max(sel.c1,sel.c2);
  return {r1,r2,c1,c2,cells:grid.slice(r1,r2+1).map(row=>row.slice(c1,c2+1).map(c=>({...c})))};
}
export function rotateCW(cells){
  const rows=cells.length,cols=cells[0].length;
  return Array.from({length:cols},(_,ci)=>Array.from({length:rows},(_,ri)=>({...cells[rows-1-ri][ci]})));
}
export function flipH(cells){return cells.map(row=>[...row].reverse().map(c=>({...c})));}
export function flipV(cells){return [...cells].reverse().map(row=>row.map(c=>({...c})));}

// ── Persistence version & migration ───────────────────────────────────────
export function migrateSection(s) {
  return {
    rowRangeTrackers:[],patternRepeats:[],repeatMarkers:[],
    stitchMarkers:[],mistakeMarkers:{},rowRepeats:{},
    rowWidths:{},rowNotes:{},completedRows:[],currentCol:null,
    repeatBlock:null,pieces:[],activePieceId:null,
    ...s,
  };
}
export function migrateProject(p) {
  return {yarnPalette:[],photos:[],log:[],notes:"",...p,sections:(p.sections||[]).map(migrateSection)};
}

// ── Spinning fibre display ────────────────────────────────────────────────
// Backward-compat: supports old {fiberType} and new {fibers:[{type,pct}]}
export function fiberDisplay(p) {
  if(p.fibers?.length) return p.fibers.map(f=>f.pct<100?`${f.pct}% ${f.type}`:f.type).filter(Boolean).join(" / ");
  return p.fiberType||"";
}

// ── Image compression ─────────────────────────────────────────────────────
// Scales an image file down to maxPx on its longest side and returns a
// JPEG data URL. Used for both knitting-project and spinning-project photos.
export function compressImage(file,maxPx=1400,quality=0.75){
  return new Promise((resolve,reject)=>{
    if(!file.type.startsWith("image/")){reject(new Error("Not an image file."));return;}
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error("Could not read file."));
    reader.onload=ev=>{
      const img=new Image();
      img.onerror=()=>reject(new Error("Could not load image."));
      img.onload=()=>{
        let w=img.naturalWidth,h=img.naturalHeight;
        if(w===0||h===0){reject(new Error("Image has no dimensions."));return;}
        const scale=Math.min(1,maxPx/Math.max(w,h));
        w=Math.round(w*scale);h=Math.round(h*scale);
        const canvas=document.createElement("canvas");
        canvas.width=w;canvas.height=h;
        canvas.getContext("2d").drawImage(img,0,0,w,h);
        resolve(canvas.toDataURL("image/jpeg",quality));
      };
      img.src=ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}
