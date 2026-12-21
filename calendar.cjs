const fmt=new Intl.DateTimeFormat('en-u-ca-chinese',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric'});
const out=[];
for(let y=2025;y<=2100;y++){
 let d;
 for(let i=1;i<=65;i++){const t=new Date(Date.UTC(y,0,i,4));const p=Object.fromEntries(fmt.formatToParts(t).map(x=>[x.type,x.value]));if(+p.month===1&&+p.day===1){d=t.toISOString().slice(5,10);break}}
 if(!d)throw Error(y);out.push(({2027:'02-06',2030:'02-03'})[y]||d)
}
console.log(JSON.stringify(out))
