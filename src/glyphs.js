// ── Hand-drawn chart symbols ────────────────────────────────────────────────
// Some chart symbols have no exact keyboard character. The stitch keeps a look-alike character
// as its symbol, and wherever it is shown that character is swapped for this drawing.
// Paths are strokes in a 24×24 box.
export const GLYPHS={
  "人":"M16.5 3L6.5 21M11.3 13L17.5 20",                 // k2tog: long stroke leaning right, short leg
  "入":"M8 3.5L21 15.5M3.5 9.5L17.5 21M16 9L5 20.5",     // ssk: two strokes leaning left, one across
  "个":"M12 3V21M12 3L4.5 17M12 3.5L20.5 14",            // s2kp2: upright with a leg each side
};

// For exported web pages
export function glyphSvg(symbol,size,color){
  const d=GLYPHS[symbol];
  return d?`<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="display:block;margin:auto"><path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/></svg>`:"";
}
