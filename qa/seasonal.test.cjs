const test=require('node:test'),A=require('node:assert/strict');
const S=require('../source/seasonal-appearance.js'),P=require('../source/appearance-preferences.js');
const date=(year,month,day,hour=12,min=0)=>new Date(year,month-1,day,hour,min);
const shift=(d,days)=>date(d.getFullYear(),d.getMonth()+1,d.getDate()+days);
for (let year=2025;year<=2100;year++){
 const [m,d]=S.starts[year-2025].split('-').map(Number),ny=date(year,m,d);
 test(year+' lunar date boundaries',()=>{
  A.equal(S.season(shift(ny,-22)),'');
  A.equal(S.season(shift(ny,-21)),'lunar:'+year);
  A.equal(S.season(ny),'lunar:'+year);
  A.equal(S.season(shift(ny,7)),'lunar:'+year);
  A.equal(S.season(shift(ny,8)),'');
  A.equal(S.season(date(year,12,17,23,59)),'');
  A.equal(S.season(date(year,12,18,0,0)),'noel:'+year);
  A.equal(S.season(date(year,12,27,23,59)),'noel:'+year);
  A.equal(S.season(date(year,12,28,0,0)),'');
 });
}
test('exact canonical 2027 dates and December rollover',()=>{
 for(const [d,expect] of [
  [date(2026,12,21),'noel:2026'],[date(2027,1,15,23,59),''],
  [date(2027,1,16,0,0),'lunar:2027'],[date(2027,2,13,23,59),'lunar:2027'],
  [date(2027,2,14,0,0),''],[date(2098,12,31),'lunar:2099']])A.equal(S.season(d),expect);
});
test('auto is local seasonal and system-aware; nonseason manual overrides',()=>{
 for(const active of ['','noel:2026','lunar:2027'])for(const dark of [true,false]){
  A.equal(S.resolve('system',null,active,dark),active?active.split(':')[0]+(dark?'-night':''):'system');
  for(const manual of ['light','dark','sand','forest','forest-night','clay','deep-sea'])A.equal(S.resolve(manual,null,active,dark),manual);
 }
});
test('per-season temporary manual override never leaks into next season or year',()=>{
 const o={palette:'noel-night',season:'noel:2026'};
 A.equal(S.resolve('forest',o,'noel:2026',false),'noel-night');
 A.equal(S.resolve('forest',o,'',false),'forest');
 A.equal(S.resolve('forest',o,'noel:2027',false),'forest');
 A.equal(S.resolve('forest',o,'lunar:2027',false),'forest');
 A.equal(S.available('noel-night','noel:2026'),true);
 A.equal(S.available('noel-night',''),false);
 A.equal(S.available('lunar-night','noel:2026'),false);
 A.equal(S.available('lunar-night','lunar:2027'),true);
 A.equal(S.resolve('lunar-night',null,'',false),'system');
 A.equal(S.resolve('system',{palette:'noel',season:'lunar:2027'},'lunar:2027',false),'lunar');
});
test('legacy safe backup retains base, no schema added',()=>{
 for(const base of ['system','sand','dark','forest-night']){
  const p=P.encode(base,'lively');A.equal(P.decode(p).palette,base);
  A.ok(!JSON.stringify(p).includes('season'));
 }
});
test('minutes, rollover and minute-aligned timer',()=>{
 for(const [d,clock] of [[date(2026,12,21,0,0),'00:00'],[date(2026,12,21,9,7),'09:07'],[date(2026,12,21,23,59),'23:59']])A.equal(S.clock(d),clock);
 let d=date(2026,12,21,12,34);d.setSeconds(59,900);A.equal(S.nextMinute(d),120);
 A.equal(S.clock(new Date(+d+S.nextMinute(d))),'12:35');
 A.equal(S.season(new Date(NaN)),'');A.equal(S.clock(new Date(NaN)),'');
 A.equal(S.season(date(2101,2,9)),'');A.equal(S.season(date(2101,12,21)),'noel:2101');
});
