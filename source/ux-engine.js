/* Pure, UTF-16 index-based inline emphasis operations. */
const WESUX=(()=>{
 function normalize(r,n){const out=[];for(const [a,b] of r.filter(x=>Array.isArray(x)&&x.length===2&&x.every(Number.isInteger)&&x[0]>=0&&x[1]<=n&&x[0]<x[1]).sort((a,b)=>a[0]-b[0])){const p=out.at(-1);if(p&&a<=p[1])p[1]=Math.max(p[1],b);else out.push([a,b]);}return out;}
 function covered(r,a,b,n){return b>a&&normalize(r,n).some(x=>x[0]<=a&&x[1]>=b)}
 function toggleMarks(r,a,b,n){const x=normalize(r,n);if(a<0||b>n||a>=b)return x;if(!covered(x,a,b,n))return normalize([...x,[a,b]],n);return x.flatMap(([c,d])=>d<=a||c>=b?[[c,d]]:[...(c<a?[[c,a]]:[]),...(d>b?[[b,d]]:[])]);}
 function rebaseMarks(old,next,r){let a=0,z=0;while(a<Math.min(old.length,next.length)&&old[a]===next[a])a++;while(z<Math.min(old.length-a,next.length-a)&&old[old.length-1-z]===next[next.length-1-z])z++;const end=old.length-z,delta=next.length-old.length;return normalize(normalize(r,old.length).flatMap(([c,d])=>d<=a?[[c,d]]:c>=end?[[c+delta,d+delta]]:[...(c<a?[[c,a]]:[]),...(d>end?[[end+delta,d+delta]]:[])]),next.length)}
 return {normalize,covered,toggleMarks,rebaseMarks};})();if(typeof module!=='undefined')module.exports=WESUX;
