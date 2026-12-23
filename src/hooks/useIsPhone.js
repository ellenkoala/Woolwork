import { useEffect, useState } from "react";

// Narrow screens, plus phones turned sideways (wide but very short)
const PHONE="(max-width: 767px), (max-height: 480px) and (pointer: coarse)";

export function useIsPhone(){
  const [isPhone,setIsPhone]=useState(()=>window.matchMedia(PHONE).matches);
  useEffect(()=>{
    const mq=window.matchMedia(PHONE);
    const update=()=>setIsPhone(mq.matches);
    update();
    mq.addEventListener("change",update);
    return()=>mq.removeEventListener("change",update);
  },[]);
  return isPhone;
}
