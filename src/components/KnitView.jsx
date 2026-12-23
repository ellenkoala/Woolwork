import { useEffect, useRef, useState } from "react";
import { contrastText, hexToRgba } from "../utils.js";
import { StitchSymbol } from "./StitchSymbol.jsx";
import { fullRepeats, blockTimes, stitchTotal } from "../pieces.js";

const LABEL_W=30,MARK_W=30;

// Read-only chart that fits the screen where it can. Tapping a row makes it the current one.
function MiniChart({theme:C,grid,currentRow,doneRows,block,piece,cellLook,onRow}){
  const boxRef=useRef(null),rowRef=useRef(null);
  const [width,setWidth]=useState(340);
  const cols=Math.max(...grid.map(r=>r.length)),rows=grid.length;
  useEffect(()=>{
    const measure=()=>boxRef.current&&setWidth(boxRef.current.clientWidth);
    measure();
    window.addEventListener("resize",measure);
    return()=>window.removeEventListener("resize",measure);
  },[]);
  // Keep the current row in sight on tall charts, scrolling only this box and not the page
  useEffect(()=>{
    const box=boxRef.current,row=rowRef.current;
    if(box&&row)box.scrollTop=row.offsetTop-box.clientHeight/2+row.clientHeight/2;
  },[currentRow,width,rows]);
  const size=Math.max(15,Math.min(30,Math.floor((width-LABEL_W-(piece?MARK_W:0)-2)/cols)));
  return(
    <div ref={boxRef} style={{position:"relative",overflow:"auto",maxHeight:"44vh",background:C.surface,border:`1px solid ${C.border}`,borderRadius:10}}>
      {grid.map((row,ri)=>{
        const current=ri===currentRow,n=rows-ri;
        return(
          <div key={ri} ref={current?rowRef:null} role="button" aria-label={`Go to row ${n}`} aria-current={current||undefined} onClick={()=>onRow(ri)}
            style={{display:"flex",alignItems:"center",width:"max-content",minWidth:"100%",cursor:"pointer",height:Math.max(24,size),background:current?hexToRgba(C.accent,0.28):"transparent"}}>
            <span style={{width:LABEL_W,flexShrink:0,textAlign:"center",fontSize:12,fontWeight:current?"bold":"normal",color:current?C.text:C.muted}}>{doneRows.has(ri)?"✓":n}</span>
            <div style={{display:"flex",height:"100%",opacity:doneRows.has(ri)&&!current?0.4:1}}>
              {Array.from({length:cols},(_,ci)=>{
                if(!row[ci])return <div key={ci} style={{width:size,flexShrink:0}}/>;
                const look=cellLook(row[ci],ri,ci);
                return <div key={ci} style={{width:size,height:"100%",flexShrink:0,boxSizing:"border-box",display:"flex",alignItems:"center",justifyContent:"center",
                  background:look.blank&&current?"transparent":look.bg,color:look.color,fontSize:Math.max(10,size*0.6),fontWeight:"bold",
                  border:`0.5px solid ${hexToRgba(C.border,0.6)}`,
                  borderLeft:ci===block?.cStart?`2px solid ${C.green}`:undefined,borderRight:ci===block?.cEnd?`2px solid ${C.green}`:undefined}}><StitchSymbol symbol={look.symbol}/></div>;
              })}
            </div>
            {piece&&<span style={{width:MARK_W,flexShrink:0,textAlign:"center",fontSize:12,color:C.muted}}>{piece.tallies[ri]||""}</span>}
          </div>
        );
      })}
    </div>
  );
}

// Phone screen for knitting: what to do on this row, and one big button when it's done
export function KnitView({
  theme:C,btnPrimary,btnSecondary,inp,sections,activeSectionId,onSection,
  grid,currentRow,doneRows,block,pieces,activePiece,instruction,rowNote,cellLook,
  onPiece,onSetup,onMemo,onRow,onDone,onTakeBack,canTakeBack,onDraw,onBackup,lastSaved,
}){
  const rows=grid.length,n=rows-currentRow;
  const times=blockTimes(block,activePiece);
  const memo=activePiece?.memos[currentRow];
  const tap={...btnSecondary,minHeight:44,fontSize:14,padding:"8px 14px",touchAction:"manipulation"};
  return(
    <div style={{display:"flex",flexDirection:"column",gap:10,paddingBottom:"calc(84px + env(safe-area-inset-bottom))"}}>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <select aria-label="Section" value={activeSectionId} onChange={e=>onSection(e.target.value)} style={{...inp,flex:1,minWidth:0,minHeight:44,fontWeight:"bold"}}>
          {sections.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button onClick={onDraw} style={{...tap,flexShrink:0}}>✏ Edit chart</button>
      </div>

      {pieces.length>0
        ?<div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {pieces.map(p=>{
            const on=p.id===activePiece?.id;
            return <button key={p.id} aria-pressed={on} onClick={()=>onPiece(p.id)}
              style={{...tap,flex:"1 1 70px",padding:"4px 6px",lineHeight:1.25,background:on?C.accent:C.surface,color:on?contrastText(C.accent):C.text,borderColor:on?C.accent:C.border}}>
              <strong style={{fontSize:16}}>{p.name}</strong><br/><span style={{fontSize:12}}>{fullRepeats(p,rows)} done</span>
            </button>;
          })}
        </div>
        :<button onClick={onSetup} style={tap}>+ Set up repeats and pieces</button>}

      <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:"10px 12px"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <button onClick={()=>onRow(Math.min(rows-1,currentRow+1))} disabled={currentRow===rows-1} aria-label="Previous row" style={{...tap,width:44,padding:0,opacity:currentRow===rows-1?0.35:1}}>↓</button>
          <div style={{flex:1,textAlign:"center"}}>
            <div style={{fontSize:22,fontWeight:"bold",color:C.text}}>Row {n}<span style={{fontSize:14,fontWeight:"normal",color:C.muted}}> of {rows}</span></div>
            <div style={{fontSize:13,color:C.muted}}>{instruction.direction==="right to left"?"← right to left":"left to right →"}</div>
          </div>
          <button onClick={()=>onRow(Math.max(0,currentRow-1))} disabled={currentRow===0} aria-label="Next row" style={{...tap,width:44,padding:0,opacity:currentRow===0?0.35:1}}>↑</button>
        </div>
        <div data-testid="instruction" style={{fontSize:21,lineHeight:1.45,margin:"10px 0 6px",overflowWrap:"anywhere"}}>{instruction.text}</div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <span style={{fontSize:13,color:C.muted}}>{stitchTotal(grid[currentRow].length,block,times)} stitches</span>
          <button onClick={onMemo} style={{...tap,padding:"4px 12px"}}>📝 {memo||(!activePiece&&rowNote)?"Edit":"Add"} memo</button>
        </div>
        {rowNote&&<div style={{fontSize:15,marginTop:6,padding:"6px 10px",background:C.surface2,borderRadius:6}}>{rowNote}</div>}
        {memo&&<div style={{fontSize:15,marginTop:6,padding:"6px 10px",background:C.surface2,borderRadius:6}}>📝 {memo}</div>}
      </div>

      <MiniChart theme={C} grid={grid} currentRow={currentRow} doneRows={doneRows} block={block} piece={activePiece} cellLook={cellLook} onRow={onRow}/>

      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
        <span style={{fontSize:13,color:C.muted}}>{lastSaved?`✓ Saved on this device at ${lastSaved.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}`:"Saves by itself on this device"}</span>
        <button onClick={onBackup} style={{...tap,flexShrink:0}}>💾 Save a backup</button>
      </div>
      <div style={{position:"fixed",left:0,right:0,bottom:0,zIndex:100,display:"flex",gap:10,padding:"10px calc(12px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left))",background:C.bg,borderTop:`1px solid ${C.border}`}}>
        <button onClick={onTakeBack} disabled={!canTakeBack} style={{...tap,minHeight:56,flex:"0 0 34%",opacity:canTakeBack?1:0.4}}>↶ Take back</button>
        <button onClick={onDone} style={{...btnPrimary,minHeight:56,flex:1,fontSize:19,borderRadius:10,touchAction:"manipulation"}}>✓ Row {n} done</button>
      </div>
    </div>
  );
}
