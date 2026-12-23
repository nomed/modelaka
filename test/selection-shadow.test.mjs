import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {eligibleOffers} from '../examples/selection-shadow.mjs';
const catalog=JSON.parse(readFileSync(new URL('../api.json',import.meta.url),'utf8'));
const query={task:'testing',complexity:'standard',priority:'balanced'};

test('routing eligibility needs an exact task, complexity and priority',()=>{
  assert.deepEqual(eligibleOffers(catalog,query,[]),[]);
  for(const key of Object.keys(query)){
    const {[key]:_,...partial}=query;
    for(const q of [partial,{...query,[key]:'all'},{...query,[key]:undefined}])
      assert.throws(()=>eligibleOffers(catalog,q,[]),new RegExp('exact '+key));
  }
  assert.throws(()=>eligibleOffers(catalog,undefined,[]),/exact task/);
});
