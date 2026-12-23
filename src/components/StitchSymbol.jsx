import { GLYPHS } from "../glyphs.js";

// A stitch's chart symbol: drawn if there is a drawing for it, otherwise as text
export function StitchSymbol({symbol}){
  const d=GLYPHS[symbol];
  if(!d)return symbol||null;
  return <svg viewBox="0 0 24 24" aria-label={symbol} style={{width:"1.7em",height:"1.7em",flexShrink:0,display:"block",pointerEvents:"none"}}>
    <path d={d} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"/>
  </svg>;
}
