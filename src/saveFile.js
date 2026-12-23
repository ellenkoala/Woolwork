// Gives the user a file. On a phone or tablet this opens the share sheet, where they can pick
// "Save to Files", AirDrop and so on: plain downloads are unreliable from a home screen app.
// Elsewhere, or if sharing isn't possible, it downloads as usual.
export async function saveFile(content,name,type){
  const touch=window.matchMedia("(pointer: coarse)").matches;
  if(touch&&navigator.canShare){
    const file=new File([content],name,{type});
    if(navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file]});return;}
      catch(e){if(e.name==="AbortError")return;} // closed the share sheet
    }
  }
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement("a");
  a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
