// ── Pieces: one chart, worked several times ─────────────────────────────────
// A section can be knitted as several pieces (e.g. back under the arm, back above the arm).
// They share the chart, and each keeps its own row marks, position and memos:
//   piece       {id, name, times, row, tallies:{[ri]:count}, memos:{[ri]:text}}
//   repeatBlock {cStart, cEnd, times} — the columns repeated across, or null
// ri counts from the top of the chart, so row 1 is ri = rows-1, as elsewhere in the app.
// Pure functions only.
import { newId } from "./utils.js";

export function makePiece(name,rows){
  return {id:newId(),name,times:null,row:rows-1,tallies:{},memos:{}};
}

const tally=(piece,ri)=>piece.tallies[ri]||0;
const allRows=rows=>Array.from({length:rows},(_,ri)=>ri);

export function setTally(piece,ri,count){
  const tallies={...piece.tallies};
  if(count>0)tallies[ri]=count;else delete tallies[ri];
  return {...piece,tallies};
}

export function setMemo(piece,ri,text){
  const memos={...piece.memos};
  if(text.trim())memos[ri]=text.trim();else delete memos[ri];
  return {...piece,memos};
}

// Marks the current row and moves up one; after the top row it starts again at row 1.
export function markRow(piece,rows){
  return {...setTally(piece,piece.row,tally(piece,piece.row)+1),row:piece.row===0?rows-1:piece.row-1};
}

// Takes back the last mark, i.e. the one on the row below the current one.
export function unmarkRow(piece,rows){
  const prev=piece.row===rows-1?0:piece.row+1;
  if(!tally(piece,prev))return piece;
  return {...setTally(piece,prev,tally(piece,prev)-1),row:prev};
}

// How many times the whole chart has been completed
export function fullRepeats(piece,rows){
  return Math.min(...allRows(rows).map(ri=>tally(piece,ri)));
}

export function rowsWorked(piece){
  return Object.values(piece.tallies).reduce((a,b)=>a+b,0);
}

// Rows already done in the repeat being worked now
export function rowsDoneThisRepeat(piece,rows){
  const full=fullRepeats(piece,rows);
  return new Set(allRows(rows).filter(ri=>tally(piece,ri)>full));
}

// Sets the number of finished repeats, keeping any partly worked one
export function withFullRepeats(piece,rows,count){
  const diff=Math.max(0,count)-fullRepeats(piece,rows);
  return allRows(rows).reduce((p,ri)=>setTally(p,ri,tally(piece,ri)+diff),piece);
}

export function blockTimes(block,piece){
  return block?(piece?.times||block.times):1;
}

// Stitches in a row of `cells` charted stitches once the repeat is worked `times` times
export function stitchTotal(cells,block,times){
  if(!block)return cells;
  const width=Math.max(0,Math.min(block.cEnd,cells-1)-block.cStart+1);
  return cells+width*(times-1);
}

// ── Written instructions ────────────────────────────────────────────────────
// Odd rows read right to left and even rows left to right, as in flat knitting. A blank
// square is the plain stitch for its row: knit on odd rows, purl on even ones.
export function rowInstruction(row,displayRow,block,times,abbrOf){
  const odd=displayRow%2===1;
  const names=row.map(cell=>{
    if(!cell.stitch||cell.stitch==="empty")return odd?"k":"p";
    if(cell.stitch==="knit")return "k";
    if(cell.stitch==="purl")return "p";
    return abbrOf(cell.stitch);
  });
  const direction=odd?"right to left":"left to right";
  if(names.length&&names.every(n=>n===names[0])&&(names[0]==="k"||names[0]==="p"))
    return {direction,text:`${names[0]==="k"?"Knit":"Purl"} all ${stitchTotal(row.length,block,times)} stitches`};

  const write=list=>{
    const runs=[];
    (odd?[...list].reverse():list).forEach(n=>{
      const last=runs[runs.length-1];
      if(last&&last.n===n)last.count++;else runs.push({n,count:1});
    });
    return runs.map(({n,count})=>n==="k"||n==="p"?`${n}${count}`:count>1?`${n} ×${count}`:n).join(", ");
  };
  if(!block)return {direction,text:write(names)};
  const left=write(names.slice(0,block.cStart)),right=write(names.slice(block.cEnd+1));
  const middle=write(names.slice(block.cStart,block.cEnd+1));
  const parts=[left,middle&&`[${middle}] × ${times}`,right];
  return {direction,text:(odd?parts.reverse():parts).filter(Boolean).join(", ")};
}
