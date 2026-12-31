import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const scope={}; runInNewContext(readFileSync(new URL('../assets/js/palinoir-plate.js',import.meta.url),'utf8'),scope);
const {graph,hops,artist}=scope.PalinoirPlate;
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);}
test('plate graph is deterministic, simple, undirected and connected',()=>{
  for(let seed=1;seed<=15;seed++){
    const g=graph(rng(seed));assert.equal(JSON.stringify(g),JSON.stringify(graph(rng(seed))));
    assert.equal(g.nodes.length,189);assert.equal(new Set(g.nodes.map(n=>n.group)).size,7);
    assert.equal(new Set(g.edges.map(([a,b])=>[Math.min(a,b),Math.max(a,b)].join(','))).size,g.edges.length);
    for(const [a,b] of g.edges){assert.notEqual(a,b);assert.ok(g.adj[a].includes(b));assert.ok(g.adj[b].includes(a));}
    const d=hops(g.adj,0);assert.ok(d.every(x=>x>=0));assert.equal(d[0],0);
    for(const [a,b] of g.edges)assert.ok(Math.abs(d[a]-d[b])<=1);
  }
});
test('hop distances handle a disconnected example',()=>assert.equal(JSON.stringify(hops([[1],[0,2],[1],[]],0)), '[0,1,2,-1]'));
test('artist renders and advances without errors at desktop and mobile sizes',()=>{
  let strokes=0;const ctx=new Proxy({}, {get(o,k){if(k==='createRadialGradient')return ()=>({addColorStop(){}});if(k==='stroke')return ()=>strokes++;return o[k]||(()=>{});}});
  for(const [w,h] of [[1200,675],[360,270]]) {const a=artist(ctx,w,h,rng(3));for(let i=0;i<260;i++)a.frame(100);}
  assert.ok(strokes>0);
});
