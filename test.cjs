const assert=require('node:assert/strict')
eval(require('fs').readFileSync(__dirname+'/engine.js','utf8')+`
for(let n=2;n<=12;n++)for(let i=0;i<100;i++){
 let r={people:{},seq:0,time:60,limit:2}
 for(let j=0;j<n;j++)r.people['p'+j]={}
 start(r,0)
 let targets=ids(r).map(x=>r.people[x].target)
 assert.equal(new Set(targets).size,n)
 for(let x of ids(r)){assert.notEqual(r.people[x].target,x);r.people[x].word='내 정답'}
 tick(r,30000)
 for(let j=1;j<=2;j++){
 assert.equal(r.round,j);assert.equal(r.state,'talk')
 tick(r,r.end)
 for(let x of r.order){assert.equal(r.turn,x);tick(r,r.end);assert.equal(r.state,'miss');tick(r,r.end)}
 }
 assert.equal(r.state,'done')
 start(r,0);tick(r,30000);assert.equal(r.state,'wait')
 start(r,0);for(let x of ids(r))r.people[x].word='내 정답'
 tick(r,30000);tick(r,r.end)
 for(let x of r.order.slice(0,-1)){assert.equal(r.turn,x);guess(r,r.end-100,'내정답');assert.equal(r.state,'hit');tick(r,r.end)}
 assert.equal(r.loser,r.order.at(-1));assert.equal(r.state,'roast');tick(r,r.end);assert.equal(r.state,'done')
}
`)
console.log('1100 games passed')
