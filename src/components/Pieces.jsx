import { useState } from "react";
import { Modal } from "./Modal.jsx";
import { contrastText } from "../utils.js";
import {
  makePiece, setTally, setMemo, fullRepeats, rowsWorked, withFullRepeats, blockTimes, stitchTotal,
} from "../pieces.js";

// Hand-style tally marks: four strokes with a fifth across them
export function Tally({count,color}){
  if(count>20)return <span style={{fontSize:11,fontWeight:"bold",color}}>{count}</span>;
  const groups=Array.from({length:Math.ceil(count/5)},(_,i)=>Math.min(5,count-i*5));
  return groups.map((n,i)=>(
    <svg key={i} width={14} height={13} style={{flexShrink:0}}>
      {Array.from({length:Math.min(4,n)},(_,k)=><line key={k} x1={2.5+k*3} x2={2.5+k*3} y1={1.5} y2={11.5} stroke={color} strokeWidth={1.3}/>)}
      {n===5&&<line x1={0.5} x2={13.5} y1={8.5} y2={4.5} stroke={color} strokeWidth={1.3}/>}
    </svg>
  ));
}

// Piece picker, plus what to knit on the current row
export function PiecesPanel({theme:C,btnSecondary,pieces,activePiece,rows,cols,block,displayRow,instruction,onSelect,onSetup}){
  const times=blockTimes(block,activePiece);
  const memos=activePiece?Object.entries(activePiece.memos).sort((a,b)=>b[0]-a[0]):[];
  return(
    <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 10px",marginBottom:6}}>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
        <span style={{fontSize:10,color:C.muted,letterSpacing:1,fontWeight:600}}>REPEAT &amp; PIECES</span>
        {pieces.map(p=>{
          const on=p.id===activePiece?.id;
          return(
            <button key={p.id} onClick={()=>onSelect(p.id)} title={`Work on ${p.name}`} aria-pressed={on}
              style={{...btnSecondary,padding:"4px 12px",borderRadius:16,background:on?C.accent:"transparent",color:on?contrastText(C.accent):C.text,borderColor:on?C.accent:C.border}}>
              <strong>{p.name}</strong> · {fullRepeats(p,rows)} done
            </button>
          );
        })}
        <button onClick={onSetup} style={{...btnSecondary,fontSize:11,padding:"3px 10px",marginLeft:"auto"}}>{block||pieces.length?"⚙ Edit":"+ Set up"}</button>
      </div>
      {!block&&!pieces.length&&<div style={{fontSize:11,color:C.muted,fontStyle:"italic",marginTop:4}}>Draw the pattern once, then repeat it across and up, with row marks for each piece you knit.</div>}
      {(block||activePiece)&&(
        <div style={{marginTop:8,paddingTop:8,borderTop:`1px solid ${C.border}`,userSelect:"text"}}>
          <div style={{fontSize:14}}><strong style={{color:C.accent}}>Row {displayRow}</strong> <span style={{fontSize:11,color:C.muted}}>{instruction.direction==="right to left"?"←":"→"} read {instruction.direction}</span></div>
          <div style={{fontSize:14,margin:"3px 0"}}>{instruction.text}</div>
          <div style={{fontSize:11,color:C.muted}}>
            {stitchTotal(cols,block,times)} stitches
            {activePiece&&<> · {activePiece.name}: {fullRepeats(activePiece,rows)} full repeats, {rowsWorked(activePiece)} rows in total</>}
            {" "}· blank squares are knit on odd rows, purl on even rows
          </div>
          {memos.length>0&&<div style={{fontSize:12,marginTop:4}}>📝 {memos.map(([ri,text])=>`Row ${rows-ri}: ${text}`).join("  ·  ")}</div>}
        </div>
      )}
    </div>
  );
}

// One piece's marks on one row, drawn beside the chart
export function TallyCell({theme:C,piece,ri,rows,active,width,height,onClick}){
  const count=piece.tallies[ri]||0,memo=piece.memos[ri];
  return(
    <button onClick={onClick} title={`${piece.name}, row ${rows-ri}: ${count} mark${count===1?"":"s"}${memo?`. Memo: ${memo}`:""}. Click to edit`}
      style={{width,height,flexShrink:0,boxSizing:"border-box",display:"flex",alignItems:"center",gap:2,padding:"0 4px",cursor:"pointer",fontFamily:"inherit",
        background:active?C.surface2:"transparent",border:"none",borderLeft:`1.5px solid ${active?C.accent:C.border}`,borderBottom:`0.5px solid ${C.border}`,overflow:"hidden"}}>
      <Tally count={count} color={active?C.text:C.muted}/>
      {memo&&<span style={{marginLeft:"auto",fontSize:10}}>📝</span>}
    </button>
  );
}

export function RowMarkModal({theme:C,btnPrimary,btnSecondary,inp,lbl,piece,ri,rows,onSave,onClose}){
  const [count,setCount]=useState(piece.tallies[ri]||0);
  const [memo,setMemoText]=useState(piece.memos[ri]||"");
  return(
    <Modal theme={C} title={`${piece.name} — Row ${rows-ri}`} onClose={onClose} width={360}>
      <span style={lbl}>Times knitted</span>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
        <button onClick={()=>setCount(c=>Math.max(0,c-1))} aria-label="One fewer" style={btnSecondary}>−</button>
        <strong style={{fontSize:18,minWidth:28,textAlign:"center"}}>{count}</strong>
        <button onClick={()=>setCount(c=>c+1)} aria-label="One more" style={btnSecondary}>+</button>
      </div>
      <span style={lbl}>Memo</span>
      <textarea value={memo} onChange={e=>setMemoText(e.target.value)} rows={3} placeholder="e.g. Check the last stitch here" style={{...inp,resize:"vertical"}}/>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:14}}>
        <button onClick={onClose} style={btnSecondary}>Cancel</button>
        <button onClick={()=>onSave(setMemo(setTally(piece,ri,count),ri,memo))} style={btnPrimary}>Save</button>
      </div>
    </Modal>
  );
}

export function PieceSetupModal({theme:C,btnPrimary,btnSecondary,btnDanger,inp,lbl,rows,cols,block,pieces,onSave,onClose}){
  const [from,setFrom]=useState(block?String(block.cStart+1):"");
  const [to,setTo]=useState(block?String(block.cEnd+1):"");
  const [times,setTimes]=useState(block?String(block.times):"");
  const [list,setList]=useState(()=>(pieces.length?pieces:[makePiece("",rows)]).map(p=>({piece:p,name:p.name,times:p.times?String(p.times):"",full:String(fullRepeats(p,rows))})));
  const [error,setError]=useState("");
  const edit=(i,changes)=>setList(l=>l.map((x,j)=>j===i?{...x,...changes}:x));

  const f=parseInt(from),t=parseInt(to),n=parseInt(times);
  const noBlock=!from&&!to&&!times;
  const blockOk=f>=1&&t>=f&&t<=cols&&n>=1;
  const newBlock=blockOk?{cStart:f-1,cEnd:t-1,times:n}:null;

  const remove=i=>{
    const {piece,name}=list[i];
    if(rowsWorked(piece)&&!window.confirm(`Remove "${name}" and its row marks and memos?`))return;
    setList(l=>l.filter((_,j)=>j!==i));
  };
  const save=()=>{
    if(!noBlock&&!blockOk){setError(`Check the repeat: the stitches must be between 1 and ${cols}, and it needs a number of times.`);return;}
    onSave(newBlock,list.filter(x=>x.name.trim()).map(x=>{
      const piece={...x.piece,name:x.name.trim(),times:parseInt(x.times)>0?parseInt(x.times):null};
      const full=parseInt(x.full);
      return full>=0&&full!==fullRepeats(piece,rows)?withFullRepeats(piece,rows,full):piece;
    }));
  };
  const num={...inp,width:70};
  return(
    <Modal theme={C} title="Repeat & pieces" onClose={onClose} width={540}>
      <span style={lbl}>Repeat across</span>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",fontSize:13}}>
        Repeat stitches <input aria-label="First stitch of the repeat" type="number" min="1" max={cols} value={from} onChange={e=>setFrom(e.target.value)} style={num}/>
        to <input aria-label="Last stitch of the repeat" type="number" min="1" max={cols} value={to} onChange={e=>setTo(e.target.value)} style={num}/>
        × <input aria-label="Times across" type="number" min="1" value={times} onChange={e=>setTimes(e.target.value)} style={num}/> times
      </div>
      <div style={{fontSize:12,color:C.muted,margin:"6px 0 16px"}}>
        {blockOk?<>{f-1} edge + {t-f+1} × {n} + {cols-t} edge = <strong style={{color:C.text}}>{stitchTotal(cols,newBlock,n)} stitches</strong></>
          :`Your chart is ${cols} stitches wide. Count them from the left, using the numbers above the chart.`}
      </div>

      <span style={lbl}>Pieces</span>
      <div style={{display:"grid",gridTemplateColumns:"minmax(90px,1fr) 72px 72px auto",gap:6,alignItems:"center",fontSize:11,color:C.muted}}>
        <span>Name</span><span>Repeats done</span><span>Times across</span><span/>
        {list.map((x,i)=>[
          <input key={x.piece.id+"n"} aria-label="Piece name" value={x.name} onChange={e=>edit(i,{name:e.target.value})} placeholder="e.g. 1A Back, under arm" style={inp}/>,
          <input key={x.piece.id+"f"} aria-label="Repeats done" type="number" min="0" value={x.full} onChange={e=>edit(i,{full:e.target.value})} style={inp}/>,
          <input key={x.piece.id+"t"} aria-label="Times across for this piece" type="number" min="1" value={x.times} onChange={e=>edit(i,{times:e.target.value})} placeholder={times||"same"} style={inp}/>,
          <button key={x.piece.id+"x"} onClick={()=>remove(i)} aria-label={`Remove ${x.name||"piece"}`} style={{...btnDanger,padding:"5px 10px"}}>✕</button>,
        ])}
      </div>
      <button onClick={()=>setList(l=>{const p=makePiece("",rows);return[...l,{piece:p,name:"",times:"",full:"0"}];})} style={{...btnSecondary,fontSize:11,marginTop:8}}>+ Add piece</button>
      <div style={{fontSize:11,color:C.muted,marginTop:8}}>Leave “Times across” empty unless a piece is a different width.</div>
      {error&&<div role="alert" style={{fontSize:12,color:C.red,marginTop:8}}>{error}</div>}
      <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:16}}>
        <button onClick={onClose} style={btnSecondary}>Cancel</button>
        <button onClick={save} style={btnPrimary}>Save</button>
      </div>
    </Modal>
  );
}
