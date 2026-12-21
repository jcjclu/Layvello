/* Local Gregorian dates generated with Node 24, ICU Chinese calendar and two verified holiday dates. See NOTICE. */
const WESSeasonalAppearance = (() => {
  const starts=Object.freeze(["01-29","02-17","02-06","01-26","02-13","02-03","01-23","02-11","01-31","02-19","02-08","01-28","02-15","02-04","01-24","02-12","02-01","01-22","02-10","01-30","02-17","02-06","01-26","02-14","02-02","01-23","02-11","02-01","02-19","02-08","01-28","02-15","02-04","01-24","02-12","02-02","01-21","02-09","01-29","02-17","02-05","01-26","02-14","02-03","01-23","02-11","01-31","02-19","02-07","01-27","02-15","02-05","01-24","02-12","02-02","01-22","02-09","01-29","02-17","02-06","01-26","02-14","02-03","01-24","02-10","01-30","02-18","02-07","01-27","02-15","02-05","01-25","02-12","02-01","01-21","02-09"]);
  const DAY=86400000;
  const day=(year,month,date)=>Date.UTC(year,month-1,date)/DAY;
  const family=palette=>/^noel(?:-night)?$/.test(palette)?'noel':/^lunar(?:-night)?$/.test(palette)?'lunar':'';
  function season(date=new Date()){
    const y=date.getFullYear(),m=date.getMonth()+1,d=date.getDate();
    if(!Number.isFinite(y))return '';
    if(m===12&&d>=18&&d<=27)return 'noel:'+y;
    const today=day(y,m,d);
    for(const year of [y,y+1]){
      const value=starts[year-2025];
      if(!value)continue;
      const [month,first]=value.split('-').map(Number),newYear=day(year,month,first);
      if(today>=newYear-21&&today<=newYear+7)return 'lunar:'+year;
    }
    return '';
  }
  const available=(palette,active)=>!family(palette)||active.startsWith(family(palette)+':');
  function activeOverride(override,active){
    return !!(active&&override&&typeof override==='object'&&override.season===active&&family(override.palette)&&available(override.palette,active));
  }
  function resolve(base,override,active,dark){
    if(activeOverride(override,active))return override.palette;
    if(family(base))base='system';
    if(base==='system'&&active)return active.split(':')[0]+(dark?'-night':'');
    return base;
  }
  function clock(date=new Date()){
    if(!Number.isFinite(date.getTime()))return '';
    return String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');
  }
  const nextMinute=date=>60000-((date.getTime()%60000+60000)%60000)+20;
  return Object.freeze({starts,family,season,available,activeOverride,resolve,clock,nextMinute});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESSeasonalAppearance;
