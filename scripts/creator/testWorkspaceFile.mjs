import assert from 'node:assert/strict';
import {workspaceFile,restoreWorkspace} from './workspaceFile.mjs';
import {plans} from './spellPlans.mjs';
import {analyze,fork} from './spellDrafts.mjs';
const rows=analyze(Object.keys(plans).map(spell_key=>{
 const [slug,source]=spell_key.split('|');
 return {slug,source,spell_key,name:slug,description:'Synthetic.'};
}));
const catalog=new Map(rows.map(r=>[r.key,r]));
const settings={ordinary:true,expensive:false};
const scenarios=new Map([['Test',[{type:'activate',cards:[0],phase:'',consent:false,useName:'',
 steps:{'Higher slot level':0,'Additional target':1,'Additional use':0}}]]]);
let count=0;
const read=x=>restoreWorkspace(JSON.stringify(x),catalog);
for(const row of rows)for(const kind of ['spell','item','potion']){
 const d=JSON.parse(JSON.stringify(fork(row,kind)));
 const legacy=read({...d,dependencyWarnings:['obsolete'],sharedCosts:{ignored:true}});
 assert.equal(legacy.legacy,true);
 assert.deepEqual(legacy.draft,d);
 d.blocks[0].terms={limit:'2',period:'Day'};
 d.blocks[0].operation='customized';
 d.blocks.push({sourceKey:'custom',operation:'custom',when:'activation',params:{}});
 const restored=read(workspaceFile(d,scenarios,settings,catalog));
 assert.deepEqual(restored,{draft:d,materials:settings,scenarios,legacy:false});
 count++;
}
const d=fork(rows[0],'item');
d.blocks[0].terms={limit:'1',period:'Never'};
for(const mutate of [
 x=>x.format='future',x=>x.draft.draftOnly=false,x=>x.draft.sourceKey='unknown',
 x=>x.draft.blocks[0].requires=[500],x=>x.origins=[],x=>x.origins[0][2]=[],
 x=>x.scenarios[0][1][0].cards=[-1],x=>x.scenarios[0][1][0].consent='yes',
 x=>x.scenarios.push(x.scenarios[0]),x=>x.materials.ordinary='true',
 x=>x.draft.blocks[0].params=JSON.parse('{"__proto__":{}}')
]){
 const data=structuredClone(workspaceFile(d,scenarios,settings,catalog));
 mutate(data);assert.throws(()=>read(data));
}
assert.throws(()=>restoreWorkspace('{',catalog));
console.log('Workspace and legacy draft round trips passed',count,'each');
