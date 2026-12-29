/* Initial default result for crawlers and script failures, evaluated by the production scorer. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'docs',name+'.js'),'utf8');
const window={};
for(const name of ['geo','feed'])vm.runInNewContext(read(name),{window});
const scope={window};
vm.runInNewContext(read('app').split('function prefs()')[0]+read('translate')+read('taste')+read('reach')+`
const a=plots.filter(p=>p.city===city).map(p=>score(p)).sort(rankPlaces)[0];
this.data={reach:reachLine(reachData(0)),title:a.p.title,station:plots.indexOf(a.p),visits:a.kept,requested:sum(),city,results:a.stops.map((s,i)=>s&&{name:labels[s.b],m:s.m,question:ids[i],week:live.ja.list[i].week,mentions:numbers(i,s.b).n,models:live.ja.list[i].models})};`,scope);
process.stdout.write(JSON.stringify(scope.data));
