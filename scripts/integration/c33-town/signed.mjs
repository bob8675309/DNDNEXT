import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {randomUUID as id} from 'node:crypto';
import assert from 'node:assert/strict';
const root='http://127.0.0.1:54321';
const env=Object.fromEntries(execFileSync(process.argv[2],['status','-o','env'],{encoding:'utf8'})
 .split(/\r?\n/).map(line=>line.split('="').map(s=>s.replace(/"$/,''))));
assert.equal(env.API_URL,root);
const sql=input=>execFileSync('docker',['exec','-i','supabase_db_c33town','psql','-XqAt','-v','ON_ERROR_STOP=1','-U','postgres','postgres'],{input,encoding:'utf8'}).trim();
async function post(path,body,token){
 const res=await fetch(root+path,{method:'POST',redirect:'error',headers:{apikey:env.ANON_KEY,
 'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
 return res.json();
}
assert.equal(sql("select count(*) from auth.users"),'0');
const target=id(), plan=id(), base={p_plan:plan,p_target:target};
assert.equal(sql("select to_regnamespace('town_test') is null and to_regprocedure('public.c33_town_review(uuid,uuid,uuid,integer,text)') is null"),'t');
const users=[];
try {
 sql("set c33.fixture='town-synthetic';"+readFileSync(new URL('authority.sql',import.meta.url),'utf8'));
 for(const role of ['Admin','GM','DM','player']){
  const body={email:id()+'@example.invalid',password:id()+'Aa!'};
  await post('/auth/v1/signup',body);
  const s=await post('/auth/v1/token?grant_type=password',body);
  assert.ok(s.access_token && s.user?.id);
  users.push(args=>post('/rest/v1/rpc/c33_town_review',{...base,...args},s.access_token));
  sql("insert into town_test.scope values ('"+s.user.id+"','"+target+"','"+role+"',true)");
 }
 sql("insert into town_test.terms values ('"+plan+"','"+target+"',15,3,null,'"+target+"',false)");
 const [admin,gm,dm,player]=users;
 const deny=async (req,code='42501')=>assert.equal((await req).code,code);
 await deny(admin()); await deny(player()); await deny(dm({p_target:id()}));
 sql("update town_test.terms set fee=125");
 const [r,b]=await Promise.all([admin(),gm()]);
 assert.ok(r.attempt && r.die>=1 && r.die<=20 && r.total===r.die+3 && r.fee===125 && !r.settled);
 assert.deepEqual(b,r); assert.deepEqual(await dm(),r);
 await deny(dm({p_attempt:id()}),'22023');
 const change={p_attempt:r.attempt,p_reason:'synthetic correction',p_total:24};
 await deny(dm({...change,p_reason:' '}),'22023');
 const corrected=await dm(change);
 assert.equal(corrected.total,24); assert.deepEqual(await dm(change),corrected);
 assert.equal(sql("select count(*) from town_test.audit a join town_test.scope s on s.actor=a.actor and s.target=a.target where manager_role='DM' and before_total="+r.total+" and after_total=24"),'1');
 await deny(dm({...change,p_total:25}),'22023');
 sql("update town_test.scope set permitted=false where manager_role='DM'");
 await deny(dm(change));
 sql("update town_test.terms set fee=0");
 await deny(admin(),'22023');
 sql("update town_test.terms set payer=gen_random_uuid()");
 await deny(gm());
 console.log('PASS signed authority, concurrent roll, replay, fee drift, payer, audit, revocation. Settlement excluded.');
} finally {
 sql('drop function if exists public.c33_town_review(uuid,uuid,uuid,int,text); drop schema if exists town_test cascade;');
 assert.equal(sql("select to_regnamespace('town_test') is null and to_regprocedure('public.c33_town_review(uuid,uuid,uuid,integer,text)') is null"),'t');
}
