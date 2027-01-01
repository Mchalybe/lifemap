/* Fixed drink: small hot coffee. State changes to the main drink picker must
   not change the question. All distances start at the station representative
   point. Menu starting prices are examples, never a guaranteed branch price. */
function morningData(area='',cap=350,mins=5){
 const record=live?.ja?.list[0];
 const coffee=choices[0].map(({b,v})=>{
  const [tags,note,url,price,order]=menus[0][lists[0].indexOf(b)];
  return {b,label:labels[b],price:order&&Number.isFinite(price)&&price>0?price:null,
   arabica:tags.includes(2),from:note.includes('엔부터'),url,n:record?v:null};
 });
 return morningStudy(plots,coffee,window.routeReview||{},record,area,cap,mins);
}
function morningStudy(stations,coffee,reviews,record,area,cap,mins){
 if(!Number.isFinite(cap)||!Number.isFinite(mins)||cap<0||mins<=0)throw new RangeError('Invalid morning budget');
 const brands=new Map(coffee.map(c=>[c.b,c]));
 const peak=record?Math.max(0,...coffee.map(c=>c.n)):0;
 const leaders=coffee.filter(c=>peak>0&&c.n===peak).map(c=>c.b);
 const rows=[];
 const byPrice=(a,b)=>(a.price??Infinity)-(b.price??Infinity)||a.m-b.m||a.ref.localeCompare(b.ref);
 stations.forEach((p,index)=>{
  if(area&&p.city!==area)return;
  const warning=reviews[p.title];
  const options=p.opts.filter(s=>s.g===0&&brands.has(s.b)&&s.m<=mins*75&&
    !(warning?.indoor&&warning.ref===s.ref))
   .map(s=>({...brands.get(s.b),m:s.m,ref:s.ref,floor:s.floor||''})).sort(byPrice);
  const affordable=c=>c.price!==null&&c.price<=cap;
  const cheap=options.find(affordable)||null;
  const arabica=options.find(c=>c.arabica)||null;
  const both=options.find(c=>c.arabica&&affordable(c))||null;
  const split=!!(cheap&&arabica&&!both);
  const extra=arabica?.price!=null?Math.max(0,arabica.price-cap):null;
  // Compare the least expensive *priced* co-leader with the cheapest in-budget
  // coffee. A missing price is not evidence that a chain is expensive.
  const topOptions=options.filter(c=>leaders.includes(c.b));
  const top=topOptions[0]||null;
  const aiUnknown=topOptions.some(c=>c.price===null);
  const overpay=cheap&&top?.price>cheap.price?top.price-cheap.price:null;
  // Only count strict wins against every local co-leader. Unknown prices
  // and ties in either dimension cannot establish this comparison.
  const nearestTop=topOptions.reduce((a,b)=>b.m<a.m?b:a,top);
  const savedWalk=overpay&&!aiUnknown?Math.max(0,nearestTop.m-cheap.m):0;
  rows.push({index,title:p.title,city:p.city,cheap,arabica,both,split,extra,top,nearestTop,aiUnknown,overpay,savedWalk});
 });
 const count=key=>rows.filter(r=>r[key]).length;
 const extras=rows.flatMap(r=>r.extra===null?[]:[r.extra]);
 const deltas=rows.flatMap(r=>r.overpay===null?[]:[r.overpay]);
 return {area,cap,mins,chains:brands.size,total:rows.length,cheap:count('cheap'),arabica:count('arabica'),both:count('both'),
  split:count('split'),wins:count('savedWalk'),extra:extras.length?Math.min(...extras):null,aiTop:count('top'),aiUnknown:count('aiUnknown'),
  aiCheap:rows.filter(r=>r.top?.price!=null&&r.top.price<=cap).length,overpay:deltas.length,
  overpayUnknown:rows.filter(r=>r.overpay&&r.aiUnknown).length,
  overpayMin:deltas.length?Math.min(...deltas):null,overpayMax:deltas.length?Math.max(...deltas):null,
  week:record?.week??null,models:record?.models??null,leaders,rows};
}
