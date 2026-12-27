// Pure character fixtures. Caller supplies resolved rolls, effects and earned attack limits.
import assert from 'node:assert/strict';
import {projectVitalityShadow} from './vitalityShadow.mjs';

function check(s) {
  assert(['ready','dying','stable','dead'].includes(s.phase));
  for(const n of [s.success,s.failure]) assert(Number.isInteger(n)&&n>=0&&n<=2);
  if(s.phase!=='dying') assert.equal(s.success+s.failure,0);
  assert.equal(s.phase==='ready',s.body.hp>0);
  projectVitalityShadow(s.body,{kind:'heal',amount:0});
}
export function startDecision(s) {
  check(s);
  return {ready:'regular-turn',dying:'death-save',stable:'skip-stable',dead:'skip-dead'}[s.phase];
}
export function recover(s,event,effects=[]) {
  check(s);
  assert.notEqual(s.phase,'dead','ordinary healing cannot resurrect');
  const settled=(phase,body=s.body)=>({phase,body,success:0,failure:0});
  const fail=n=>s.failure+n>=3?settled('dead'):{...s,phase:'dying',failure:s.failure+n};
  switch(event.kind) {
    case 'stabilized': // Successful stabilization was adjudicated externally.
      assert.equal(s.phase,'dying');
      return settled('stable');
    case 'save': {
      assert.equal(s.phase,'dying');
      const d=event.face;
      assert(Number.isInteger(d)&&d>=1&&d<=20);
      if(d===20) return recover(s,{kind:'heal',amount:1},effects);
      if(d<10) return fail(d===1?2:1);
      return s.success===2?settled('stable'):{...s,success:s.success+1};
    }
    case 'heal': {
      const {state}=projectVitalityShadow(s.body,event,effects);
      return state.hp>0?settled('ready',state):s;
    }
    case 'damage': {
      const {critical,...op}=event;
      assert.equal(typeof critical,'boolean');
      const {state,result}=projectVitalityShadow(s.body,op,effects);
      if(state.hp>0) return settled('ready',state);
      if(s.body.hp>0) return settled(result.overkill>=state.maxHp?'dead':'dying',state);
      if(!result.damage) return s;
      if(result.damage>=state.maxHp) return settled('dead',state);
      return {...fail(critical?2:1),body:state};
    }
    default: throw Error('unsupported recovery event');
  }
}

// A regular Attack action already authorized by the server. Each receipt is
// from one accepted weapon roll. No entitlement inference or dice execution.
export function attackBudget(scope,receipts) {
  const {actor,epoch,limit}=scope;
  assert(typeof actor==='string'&&actor.trim()&&Number.isSafeInteger(epoch)&&epoch>0);
  assert(Number.isInteger(limit)&&limit>=1&&limit<=4);
  assert(Array.isArray(receipts)&&receipts.length<=64);
  const seen=new Map();
  for(const r of receipts){
    assert.equal(r.actor,actor);assert.equal(r.epoch,epoch);assert.equal(r.kind,'attack-action');
    for(const id of [r.request,r.target,r.item]) assert(typeof id==='string'&&id.trim());
    assert.equal(typeof r.hit,'boolean');
    if(seen.has(r.request)){assert.deepEqual(r,seen.get(r.request));continue;}
    assert(seen.size<limit,'attack allowance exhausted');
    seen.set(r.request,r);
  }
  return {spentAction:seen.size>0,remaining:limit-seen.size};
}

// Trusted encounter metadata only. Never infer importance from a display name
// or infer PC status from whoever currently controls a token.
export function zeroHpPolicy(profile, override=null) {
  const flags=['player','companion','named','important','hostile','boss','legendary','summoned'];
  assert(profile && Object.getPrototypeOf(profile)===Object.prototype);
  assert.deepEqual(Object.keys(profile).sort(),flags.sort());
  for(const key of flags) assert.equal(typeof profile[key],'boolean');
  if(override!==null) {
    assert(['death-saves','defeated'].includes(override));
    return override;
  }
  if(profile.summoned) return 'summoning-rules';
  if(profile.player) return 'death-saves';
  if(profile.boss||profile.legendary) return 'dm-review';
  if(profile.companion||profile.named||profile.important) return 'death-saves';
  return profile.hostile?'defeated':'dm-review';
}

// The caller supplies encounter-local decisions already authorized by the GM.
// No timer or missed-turn strike for a mandatory roll or unresolved ruling.
export function rosterDecision(state,profile,override=null) {
  const step=startDecision(state);
  if(step==='regular-turn'||step==='skip-dead'||step==='skip-stable') return step;
  const policy=zeroHpPolicy(profile,override);
  return policy==='death-saves'?'death-save':policy==='defeated'?'skip-defeated':policy;
}
