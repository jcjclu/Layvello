/* Only trim transparent or near-white borders and retain the original pixels inside the bounds. */
const WESLogoTrim=(()=>{
 function detect({data,width,height}){
  const corners=[0,(width-1)*4,(height-1)*width*4,(width*height-1)*4];
  const clear=index=>data[index+3]===0;
  const white=index=>data[index+3]===255&&data[index]>=248&&data[index+1]>=248&&data[index+2]>=248;
  const background=corners.some(clear)?'transparent':corners.every(white)?'white':null;
  if(!background)return {state:'unsupported'};
  const isMargin=background==='white'?white:clear;
  let left=width,top=height,right=-1,bottom=-1;
  for(let y=0,index=0;y<height;y++){
   for(let x=0;x<width;x++,index+=4){
    if(isMargin(index))continue;
    if(x<left)left=x;
    if(x>right)right=x;
    if(y<top)top=y;
    bottom=y;
   }
  }
  if(right<left)return {state:'empty',background};
  return {state:'detected',background,x:left,y:top,w:right-left+1,h:bottom-top+1};
 }
 function padded(bounds,width,height,padding){
  const x=Math.max(0,bounds.x-padding),y=Math.max(0,bounds.y-padding);
  return {x,y,w:Math.min(width,bounds.x+bounds.w+padding)-x,h:Math.min(height,bounds.y+bounds.h+padding)-y};
 }
 return Object.freeze({detect,padded});
})();
