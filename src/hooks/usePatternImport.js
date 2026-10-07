import { useState } from "react";
import { createGrid, compressImage } from "../utils.js";
import { SYSTEM_PROMPT } from "../constants.js";

// AI pattern import: sends pattern text and/or an image to Claude (via the
// /api/claude proxy) and writes the returned stitch grid into the active section.
export function usePatternImport({ grid, gridRows, gridCols, allStitches, pushUndo, updateActiveSection, closeModal }) {
  const [importText,    setImportText]    = useState("");
  const [importImage,   setImportImage]   = useState(null);
  const [importing,     setImporting]     = useState(false);
  const [importError,   setImportError]   = useState("");
  const [importSuccess, setImportSuccess] = useState("");

  const handleImport = async()=>{
    if(!importText.trim()&&!importImage)return;
    setImporting(true);setImportError("");
    try{
      const msgContent=importImage?[{type:"image",source:{type:"base64",media_type:importImage.type,data:importImage.data}},{type:"text",text:importText.trim()||"Convert this knitting pattern."}]:importText;
      const res=await fetch("/api/claude",{
        method:"POST",
        headers:{"Content-Type":"application/json","anthropic-beta":"server-side-fallback-2026-07-01"},
        // max_tokens leaves room for a full 300×300 grid of JSON; the old 1000 cut big patterns off mid-reply
        body:JSON.stringify({model:"claude-opus-5-5",max_tokens:16000,fallbacks:"default",system:SYSTEM_PROMPT,messages:[{role:"user",content:msgContent}]}),
      });
      const data=await res.json().catch(()=>({}));
      if(!res.ok)throw new Error(`AI request failed (${res.status}): ${data.error?.message||res.statusText||"unknown error"}`);
      if(data.stop_reason==="refusal")throw new Error("The AI declined to convert this pattern.");
      if(data.stop_reason==="max_tokens")throw new Error("This pattern is too large to convert in one go — try importing it in smaller parts.");
      const raw=data.content?.find(b=>b.type==="text")?.text||"";
      let parsed;
      try{parsed=JSON.parse(raw.replace(/```json|```/g,"").trim());}catch{throw new Error("AI returned unexpected format.");}
      if(!parsed.rows?.length)throw new Error("No rows found.");
      const numR=Math.min(parsed.rows.length,gridRows),numC=Math.min(parsed.rows[0]?.length||0,gridCols);
      const ng=createGrid(gridRows,gridCols);
      const stitches=allStitches();
      for(let ri=0;ri<numR;ri++){const gi=gridRows-numR+ri;for(let ci=0;ci<numC;ci++){const id=parsed.rows[ri][ci];if(stitches.find(s=>s.id===id))ng[gi][ci]={stitch:id,yarn:null};}}
      pushUndo(grid);
      updateActiveSection({grid:ng,completedRows:[],currentRow:gridRows-1,mistakeMarkers:{},stitchMarkers:[]});
      setImportSuccess(parsed.notes||"Pattern imported.");
      setImportText("");setImportImage(null);closeModal();
    }catch(err){setImportError(err.message||"Something went wrong.");}
    finally{setImporting(false);}
  };

  // Resizes to max 1400px on longest side and compresses to JPEG
  const handleImageFile=e=>{
    const file=e.target.files?.[0];if(!file)return;
    compressImage(file,1400,0.82)
      .then(dataUrl=>setImportImage({data:dataUrl.split(",")[1],type:"image/jpeg"}))
      .catch(err=>alert(`Image error: ${err.message}`));
  };

  return {
    importText, setImportText,
    importImage, setImportImage,
    importing, importError, setImportError,
    importSuccess, setImportSuccess,
    handleImport, handleImageFile,
  };
}
