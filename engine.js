const topics='음식|동물|직업|스포츠|역사 인물|유명인|만화 캐릭터|영화 캐릭터|게임 캐릭터|드라마 등장인물|가수|영화|나라와 도시|학교에 있는 것|생활용품|탈것|자연과 우주|식물|인터넷 유행어|브랜드|취미|전자 기기|여행지|상상 속 존재'.split('|')
const pick=a=>a[Math.floor(Math.random()*a.length)]
function mix(a){
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const ids=r=>Object.keys(r.people||{}), clean=s=>s.normalize('NFC').toLowerCase().replace(/\s/g,'')
const left=r=>r.order.filter(x=>r.people[x]&&!r.people[x].win)
function phase(r,state,t,seconds=0){
 r.state=state;r.end=seconds?t+seconds*1000:0;r.seq++
}
function reset(r,t){
 for(let p of Object.values(r.people)){delete p.win;delete p.word;delete p.target}
 delete r.writeUntil;delete r.answer;r.round=1;r.wins=0;r.chat=[];delete r.loser;delete r.order;delete r.topic;delete r.turn
 phase(r,'wait',t)
}
function start(r,t){
 reset(r,t)
 r.topic=r.custom||pick(topics)
 r.order=mix(ids(r))
 let a=mix(ids(r))
 a.forEach((x,i)=>r.people[x].target=a[(i+1)%a.length])
 phase(r,'write',t,30);r.writeUntil=r.end
}
function talk(r,t){
 if(ids(r).some(x=>!r.people[x].word)){
 reset(r,t);r.chat=[{n:'사회자',m:'제시어가 비었어요. 전원 대기실로 후진!'}];return
 }
 phase(r,'talk',t,r.time)
}
function next(r,t,first=false){
 let a=left(r)
 if(a.length<=1){r.loser=a[0]||'';phase(r,a.length?'roast':'done',t,a.length?15:0);return}
 let x=first?a[0]:a.find(k=>r.order.indexOf(k)>r.order.indexOf(r.turn))
 if(!x){
  if(r.limit&&r.round>=r.limit){phase(r,'done',t);return}
  r.round++;phase(r,'talk',t,r.time);return
 }
 r.turn=x;phase(r,'guess',t,20)
}
function guess(r,t,s){
 let ok=!!s&&clean(s)===clean(r.people[r.turn].word)
 if(ok)r.people[r.turn].win=++r.wins
 r.answer=s||'시간 초과';phase(r,ok?'hit':'miss',t,3)
}
function tick(r,t){
 if(!r.end||t<r.end)return
 switch(r.state){
 case 'write':talk(r,t);break
 case 'talk':next(r,t,true);break
 case 'guess':guess(r,t,'');break
 case 'hit':case 'miss':next(r,t);break
 case 'roast':phase(r,'done',t)
 }
}
function removePlayer(r,x,t){
 delete r.people[x]
 if(!ids(r).length)return null
 if(r.host===x)r.host=ids(r)[0]
 if(!['wait','done'].includes(r.state)){
 reset(r,t);r.chat=[{n:'사회자',m:'누군가 퇴장해서 대기실로 돌아왔어요.'}]
 }
 return r
}

