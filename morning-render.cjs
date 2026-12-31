const fs=require('node:fs'),vm=require('node:vm');
const read=n=>fs.readFileSync(__dirname+'/docs/'+n+'.js','utf8');
const scope={window:{}};
for(const n of ['geo','feed','route-review'])vm.runInNewContext(read(n),scope);
const app=read('app').split('function prefs()')[0];
vm.runInNewContext(app+read('taste')+read('morning-data')+read('morning-view')+read('trip')+
 "\nthis.output=morningRender(plots.find(q=>q.title==='오카치마치'));",scope);
process.stdout.write(scope.output);
