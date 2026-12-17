const $=id=>document.getElementById(id), app=$('app'), box=$('modal'), demo=!window.firebaseConfig
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(s,a,c='')=>`<button type="button" class="${c}" data-act="${a}">${s}</button>`
const mini=(s,a)=>btn(s,a,'small')
const colors=['#ff846f','#63e9ce','#f8d84e','#ba91ff','#72caff','#ff99cd','#b3eb61','#ffaf59','#fff5df','#a2aade','#d8ad87','#58d8fa']
function pet(i){
 return `<svg class="pet" viewBox="0 0 120 115" style="animation-delay:-${i*.31}s" aria-hidden="true"><ellipse cx="60" cy="104" rx="42" ry="7" fill="#0c092c77"/><g fill="${colors[i]}" stroke="#19142b" stroke-width="4" stroke-linecap="round">
 <path d="M30 86q-15 22 9 17l9-13m26 0q19 25 22 5l-9-13M53 30Q23 0 61 18Q81 -4 78 12L66 29"/>
 <path d="M19 63Q6 18 59 22Q104 18 102 61Q132 104 60 97Q-8 102 19 63Z"/>
 <g fill="white"><ellipse cx="45" cy="51" rx="14" ry="17"/><ellipse cx="74" cy="49" rx="15" ry="18"/></g>
 <path d="M${41+i%4*3} 49v4M${79-i%4*3} 46v5M49 74q11 ${[12,-9,0,20][i%4]} 23 -2" fill="none"/>
 <path stroke="#fb6679" d="M29 68l8 1m46-1l8-2"/></g></svg>`
}
let draft='',auth,db,user,code='',room,off,offset=0,key='',timer,audio,busy=false,listing='',lastPing=0
const now=()=>Date.now()+offset
function notice(s){
 let e=box.open?$('error'):$('toast')
 e.textContent=s;clearTimeout(timer);timer=setTimeout(()=>e.textContent='',3500)
}
function fail(e){
 notice(({'auth/invalid-credential':'아이디 또는 비밀번호를 확인해 줘.','auth/email-already-in-use':'이미 사용 중인 아이디야.','auth/requires-recent-login':'다시 로그인한 후 탈퇴해 줘.'})[e.code]||e.message)
}
const local=k=>JSON.parse(localStorage.getItem('nm:'+k)||'null')
async function change(k,f){
 if(demo)return navigator.locks.request('nm:'+k,()=>{
  let v=f(local(k))
  if(v===undefined)return false
  localStorage.setItem('nm:'+k,JSON.stringify(v))
  if(k==='rooms/'+code)receive(v)
  return true
 })
 let ref=db.ref(k)
 let hold=()=>{}
 ref.on('value',hold)
 try{await ref.once('value');return (await ref.transaction(v=>f(v),undefined,false)).committed}
 finally{ref.off('value',hold)}
}
function edit(f,strict=true){
 let seq=room.seq,k=code
 return change('rooms/'+k,r=>{
  if(!r||!r.people[user.id]||k!==code||(strict&&seq!==r.seq))return
  if(f(r,r.people[user.id])===false)return;return r
 })
}
function publish(r){
 if(demo||r.host!==user.id)return
 let entry=r.open?{name:r.name,count:ids(r).length,state:r.state,host:r.host,stamp:Math.floor(now()/60000)}:null
 let sig=JSON.stringify(entry)
 if(sig===listing)return
 listing=sig
 db.ref('public/'+code).set(entry).catch(fail)
}
function receive(r){
 if(!r?.people?.[user.id])return home()
 room=r;syncEmotes(r);publish(r);render();cool()
}
function watch(k){
 code=k;sessionStorage.nmRoom=k;key=listing='';lastPing=now()
 if(demo)receive(local('rooms/'+k))
 else{
  const ref=db.ref('rooms/'+k)
  const onRoom=snapshot=>{if(code===k)receive(snapshot.val())}
  off=()=>ref.off('value',onRoom)
  ref.on('value',onRoom,fail)
 }
}
window.onstorage=e=>{if(demo&&code&&e.key==='nm:rooms/'+code)receive(local('rooms/'+code))}
function home(){
 draft='';known=null;queue=[];document.querySelectorAll('.floating').forEach(el=>el.remove())
 off?.();off=null;code=key='';room=null;delete sessionStorage.nmRoom;box.close()
 $('account').innerHTML=user?esc(user.name)+' '+mini('내 계정','profile'):mini('로그인','login')
 app.innerHTML=`<div class="home">${[[3,4,-23],[81,8,18],[6,75,23],[80,75,-13]].map(([x,y,a],i)=>`<div class="float" style="--x:${x}%;--y:${y}%;--r:${a}deg">${pet(i)}</div>`).join('')}
 <small>친구끼리 하는 양세찬 게임 · 2–12인</small><h1>나만 몰라!</h1>
 ${btn('＋ 방 만들기','create')}${btn('↗ 방 참여하기','browse','alt')}
 <p>내가 누군지 나 빼고 다 안다.</p></div>
 ${demo?'<small>로컬 체험판 · 같은 브라우저의 다른 탭에서 친구로 입장해 봐!</small>':''}`
}
function modal(title,html){
 box.innerHTML=`<div class="row"><h2>${title}</h2>${mini('닫기','close')}</div>${html}<div id="error" style="color:#ffb4a7"></div>`
 if(!box.open)box.showModal()
}
function login(reg=false){
 modal(demo?'체험용 닉네임':reg?'회원가입':'로그인',`<form id="auth">
 ${demo||reg?'<input name="nick" required maxlength="12" placeholder="닉네임">':''}
 ${demo?'<small>계정 없이 이 탭에서만 사용해요.</small>':`<input name="uid" required pattern="[A-Za-z0-9_]{3,24}" placeholder="아이디 (영문, 숫자, _ 3~24자)"><input name="pw" type="password" required minlength="6" placeholder="비밀번호 6자 이상">${reg?'<input type="password" required name="repeat" placeholder="비밀번호 재확인">':''}`}
 <button>${demo?'입장':reg?'가입하기':'로그인'}</button>${demo?'':btn(reg?'로그인으로':'회원가입',reg?'login':'register','alt')}</form>`)
}
async function browse(){
 key='';app.innerHTML=`<div class="list panel"><div class="row">${mini('← 처음','home')}<h2>공개방</h2>${mini('↻ 새로고침','browse')}</div>${btn('🔒 비공개방 · 코드로 참여','private','alt')}<div id="rooms" class="list">탐색 중…</div></div>`
 let data={}
 if(demo){
  for(let k of Object.keys(localStorage).filter(k=>k.startsWith('nm:rooms/'))){
   let r=local(k.slice(3));if(r?.open)data[k.slice(9)]={...r,count:ids(r).length,stamp:Math.floor(r.updated/60000)}
  }
 }else data=(await db.ref('public').once('value')).val()||{}
 if($('rooms'))$('rooms').innerHTML=Object.entries(data).filter(([,v])=>v.state==='wait'&&v.count<12&&v.stamp>=now()/60000-3).map(([k,v])=>btn(esc(v.name)+'　'+v.count+'/12','join-'+esc(k))).join('')||'<p>썰렁하네… 첫 방의 주인공이 돼 봐!</p>'
}
function settings(r){
 modal(r?'방 설정':'방 만들기',`<form id="settings">
 <label>방 이름<input name="name" required maxlength="24" value="${esc(r?.name||user.name+'의 수상한 모임')}"></label>
 <label>방 코드<input name="code" pattern="[A-Za-z0-9]{4,10}" required maxlength="10" value="${code||crypto.randomUUID().slice(0,6).toUpperCase()}" ${r?'readonly':''}></label><small>영문·숫자 4~10자리</small>
 <label>비공개<input type="checkbox" name="open" ${r&&!r.open?'':'checked'}>공개</label>
 <label>무제한<input type="checkbox" name="clock" ${r&&!r.time?'':'checked'} data-toggle="slider">시간 제한</label>
 <label id="slider" ${r&&!r.time?'hidden':''}><input type="range" name="time" min="60" max="300" value="${r?.time||120}" oninput="this.nextElementSibling.value=this.value"><output>${r?.time||120}</output>초</label>
 <label>라운드 제한<input type="checkbox" data-toggle="rounds" ${r?.limit?'checked':''} name="limit"></label>
 <label id="rounds" ${r?.limit?'':'hidden'}>${mini('▼','down')}<input id="num" name="num" type="number" min="2" max="15" required value="${r?.limit||5}">${mini('▲','up')}</label>
 <button>${r?'저장':'만들기'}</button></form>`)
}
document.onchange=e=>{if(e.target.dataset.toggle)$(e.target.dataset.toggle).hidden=!e.target.checked}
async function enter(k,opts){
 k=k.trim().toUpperCase()
 if(!/^[A-Z0-9]{4,10}$/.test(k))return notice('코드는 영문·숫자 4~10자리!')
 let msg='방이 없어요.'
 let ok=await change('rooms/'+k,r=>{
  if(opts){
   if(r&&now()-r.updated<180000){msg='이미 쓰는 코드야.';return}
   r={...opts,host:user.id,people:{},seq:0,state:'wait',round:1}
  }
  if(!r)return
  if(!r.people[user.id]){
   if(r.state!=='wait'||ids(r).length>=12){msg='게임 중이거나 만석이야.';return}
   if(Object.values(r.people).some(p=>p.name===user.name)){msg='같은 닉네임이 있어.';return}
   let color=colors.findIndex((_,i)=>!Object.values(r.people).some(p=>p.color===i))
   r.people[user.id]={name:user.name,color,seen:now()}
  }
  r.updated=now();return r
 })
 if(ok){box.close();watch(k)}else notice(msg)
}
function effect(hit){
 if(!audio)return
 let b=audio.createBuffer(1,audio.sampleRate*.6,audio.sampleRate),d=b.getChannelData(0)
 for(let i=0;i<d.length;i++)d[i]=(Math.random()-.5)*(1-i/d.length)**4*.65
 for(let delay of hit?[0,.19,.32]:[0]){
  let s=audio.createBufferSource(),f=audio.createBiquadFilter();s.buffer=b;f.frequency.value=hit?6500:260;s.connect(f).connect(audio.destination);s.start(audio.currentTime+delay)
 }
}
function card(x,reveal=false){
 let p=room.people[x]
 return `<div class="card">${room.state==='wait'?'':`<div class="word">${x===user.id&&!reveal&&!p.win?'???':esc(p.word)}</div>`}${pet(p.color)}${p.win?'🏅':room.host===x?'👑':''}${esc(p.name)}${x===user.id?' (나)':''}</div>`
}
const emotes='😍 🥰 ❤️ 💋 😡 😭 ☠️ 👍 👎 🖕 🙏 🤌 👀 💩'.split(' ')
let sending=false, known=null, queue=[], flushing=false
function sticker(n){
 return Number.isInteger(n)&&n>=0&&n<10? `<img src="reaction-${n}.webp" width="108" height="108" alt="스티커 ${n+1}">`:''
}
function social(){
 return `<small hidden id="emojiWait" role="status"></small><div class="reactions">${emotes.map((s,i)=>btn(s,'react-'+i)).join('')}</div>
 <div hidden id="pack">${Array.from({length:10},(_,i)=>btn(sticker(i),'pic-'+i)).join('')}</div>`
}
function admitEmoji(state,t){
 if(t<(state.lock||0))return false
 state.taps=(state.taps||[]).filter(at=>t-at<=5000)
 state.taps.push(t)
 if(state.taps.length>=6){state.lock=t+5000;state.taps=[]}
 return true
}
function emojiKey(){return 'nm:emotes:'+user.id}
function react(i){
 const t=now(),state=JSON.parse(localStorage.getItem(emojiKey())||'{}')
 if(t<(room.people[user.id].rate?.lock||0)||!admitEmoji(state,t))return
 localStorage.setItem(emojiKey(),JSON.stringify(state))
 floatEmoji(user.name,i);queue.push({i,t});cool()
}
function cool(){
 if(!room||!$('chat'))return
 const lock=Math.max(room.people[user.id].rate?.lock||0,JSON.parse(localStorage.getItem(emojiKey())||'{}').lock||0)
 const wait=Math.max(0,Math.ceil((lock-now())/1000))
 const label=$('emojiWait')
 if(label.dataset.wait!==String(wait)){
 label.dataset.wait=wait;label.hidden=!wait
 label.textContent=wait?'🔒 이모티콘 '+wait+'초 후 사용 가능':''
 for(const b of document.querySelectorAll('.reactions button'))b.disabled=!!wait
 }
 let secs=Math.ceil(((room.people[user.id].lastChat||0)+3000-now())/1000)
 let send=$('send')
 send.disabled=sending||secs>0
 send.textContent=secs>0?secs+'초':sending?'…':'전송'
 for(let b of $('pack').children)b.disabled=send.disabled
}
async function say(payload){
 if(sending||now()-(room.people[user.id].lastChat||0)<3000)return false
 sending=true;cool()
 try{
 let ok=await edit((r,p)=>{
 let t=now()
 if(t-(p.lastChat||0)<3000)return false
 p.lastChat=t
 r.chat=[...(r.chat||[]).slice(-49),{n:p.name,...payload}]
 },false)
 if(ok&&$('pack'))$('pack').hidden=true
 return ok
 }finally{sending=false;cool()}
}
function floatEmoji(name,i){
 if(!emotes[i]||!room)return
 const el=document.createElement('div')
 el.className='floating';el.style.left=(15+Math.random()*70)+'%'
 el.style.bottom=(10+Math.random()*17)+'%'
 el.textContent=emotes[i]
 let tag=document.createElement('span');tag.textContent=name;el.append(tag)
 document.body.append(el);setTimeout(()=>el.remove(),1900)
}
function syncEmotes(r){
 let batches=Array.isArray(r.reactions)?r.reactions:[]
 for(let b of batches){
 if(!known||known.has(b.id)||b.uid===user.id||!r.people[b.uid]||now()-b.at>4000||!Array.isArray(b.items))continue
 b.items.slice(0,32).forEach(i=>floatEmoji(r.people[b.uid].name,i))
 }
 known=new Set(batches.map(b=>b.id))
}
async function flushEmotes(){
 if(flushing||!room||!queue.length)return
 flushing=true
 const pending=queue.splice(0,32),id=crypto.randomUUID(),uid=user.id
 try{await edit((r,p)=>{
 const rate=p.rate||{}
 const items=pending.filter(a=>admitEmoji(rate,a.t)).map(a=>a.i)
 if(!items.length)return false
 p.rate=rate
 const at=now()
 r.reactions=[...(r.reactions||[]).filter(b=>at-b.at<4000).slice(-31),{uid,at,id,items}]
 },false)}
 catch(e){fail(e)}finally{flushing=false}
}
setInterval(flushEmotes,160)
setInterval(cool,150)

function render(){
 let r=room,u=user.id,p=r.people[u],host=r.host===u,a=ids(r),s=r.state
 let sig=JSON.stringify([r.seq,a,host,p.target,r.people[p.target]?.word,r.name,r.time,r.limit,r.open])
 if(sig!==key){
 const chatDraft=$('chat')?.elements.msg.value||''
 const customDraft=$('start')?{manual:$('start').elements.manual.checked,text:$('custom').value}:null
 key=sig
 let content='',grid='<div class="grid">'+a.map(x=>card(x)).join('')+'</div>'
 if(s==='wait')content=`<p>${r.time?r.time+'초':'무제한'} · ${r.limit?r.limit+'라운드':'끝장전'} · ${a.length}/12명</p>${grid}${host?`<form id="start"><label>랜덤 주제<input type="checkbox" data-toggle="custom" name="manual" ${r.custom?'checked':''}>직접 정하기</label><input id="custom" name="custom" maxlength="32" placeholder="예) 전 세계 음식" value="${esc(r.custom)}" ${r.custom?'':'hidden'}><button>게임 시작!</button></form>`:'👑 방장이 시작 버튼을 노려보는 중…'}`
 if(s==='write'){
 let target=p.target
 content=`<h2>${esc(r.people[target].name)}의 제시어를 정해 줘!</h2>${pet(r.people[target].color)}<p id="count"></p><form id="write"><input name="word" required maxlength="30" placeholder="친구가 맞힐 단어" value="${esc(r.people[target].word||draft)}" ${r.people[target].word?'readonly':''}><button>${r.people[target].word?'취소':'확인'}</button></form>`
 }
 if(s!=='write')draft='';if(s==='talk')content='<h3>나는 사람인가요? 먹을 수 있나요?</h3><small>채팅으로 질문해 봐. 정답은 네 차례에만!</small>'+grid+(host?btn('정답 턴 시작','next'):r.time?'':'방장이 정답 턴을 시작할 수 있어요.')
 if(['guess','hit','miss','roast'].includes(s)){
 let roast=s==='roast',x=roast?r.loser:r.turn,hit=s==='hit'
 content=`<div class="stage"><h2>${roast?'오늘의 눈치 꼴찌':s==='guess'?'자신의 주제를 맞혀 보세요!!':hit?'정답! 빠밤~':'오답!'}</h2>${card(x,roast)}
 ${s==='guess'?x===u?'<form id="guess"><input required name="answer" maxlength="30" placeholder="나는 누구?"><button>정답 제출</button></form>':'두뇌 풀가동 중…':`<div class="fx">${roast?'🤡 🫵 🤣':hit?'🎉':'💀'}</div><h3>${roast?pick(['본인 빼고 전원 정답자','눈치가 잠시 외출했습니다','뇌 로딩 중… 1%']):hit?esc(r.answer):'아쉬워요~ · '+esc(r.answer)}</h3>`}
 ${hit||roast?Array.from({length:28},(_,i)=>`<i style="--x:${Math.random()*600-300}px;--y:${Math.random()*500-250}px;animation-delay:-${i/23}s;color:${colors[i%12]}">${roast?pick(['ㅋ','🍅','🤡']):'◆'}</i>`).join(''):''}</div>${roast?'15초간 놀리기 타임! 채팅으로 한마디씩 👇':''}`
 if(s!=='guess')effect(hit)
 }
 if(s==='done')content='<h2>🏆 최종 순위</h2>'+a.sort((x,y)=>(r.people[x].win||99)-(r.people[y].win||99)).map(x=>{let q=r.people[x];return `<div class="rank row"><span>${q.win?q.win+'위':r.loser?'꼴찌':'공동 '+(r.wins+1)+'위'}　${esc(q.name)}</span><span>${esc(q.word)}</span></div>`}).join('')+(host?btn('다시 플레이','again'):'방장이 다시 플레이하면 대기실로 이동해요.')
 app.innerHTML=`<div class="panel row"><strong>${r.open?'🌐':'🔒'} ${esc(r.name)}</strong>${mini(code+' ⧉','copy')}${host&&s==='wait'?mini('⚙ 설정','settings'):''}${mini('나가기','leave')}</div><div class="layout"><section class="panel">${s==='wait'?'':`<div class="row"><span>ROUND ${r.round}${r.limit?'/'+r.limit:''}</span><strong>${esc(r.topic)}</strong><time id="clock"></time></div>`}${content}</section><section class="panel chat"><div class="row"><h3>💬 수다방</h3><small>채팅 · 스티커 3초</small></div><div class="log" id="log"></div>${social()}<form id="chat">${mini("스티커","pack")}<input name="msg" required maxlength="140" placeholder="한마디 해 봐!" autocomplete="off"><button id="send">전송</button></form></section></div>`
 $('chat').elements.msg.value=chatDraft
 if(customDraft&&$('start')){
 $('start').elements.manual.checked=customDraft.manual
 $('custom').hidden=!customDraft.manual
 $('custom').value=customDraft.text
 }
 }
 if($('count')){
 const n=a.filter(x=>r.people[x].word).length
 $('count').textContent='제시어 완료 '+n+'/'+a.length+(n===a.length?' · 곧 질문 시작!':r.people[p.target].word?' · 다른 친구를 기다리는 중':'')
 }
 let log=$('log'),html=(r.chat||[]).map(c=>`<div><b>${esc(c.n)}</b>　${sticker(c.pic)||esc(c.m)}</div>`).join('')
 if(log.dataset.prev!==html){log.innerHTML=html;log.dataset.prev=html;log.scrollTop=log.scrollHeight}
 clock()
}
function clock(){if($('clock')&&room)$('clock').textContent=room.end?'⏱ '+Math.max(0,Math.ceil((room.end-now())/1000))+'초':room.state==='done'?'종료':'∞'}
setInterval(async()=>{
 clock()
 if(!room||busy)return
 let t=now(),ping=t-lastPing>25000
 if(!ping&&(!room.end||room.end>t))return
 busy=true
 try{
 await edit((r,p)=>{
 if(ping){
 p.seen=t;r.updated=t
 for(let x of ids(r))if(t-r.people[x].seen>120000)removePlayer(r,x,t)
 }
 tick(r,t)
 })
 if(ping)lastPing=t
 }catch(e){fail(e)}finally{busy=false}
},400)
document.onclick=async e=>{
 try{
 if(!audio&&window.AudioContext)audio=new AudioContext()
 audio?.resume()
 let a=e.target.closest('button')?.dataset.act
 if(!a)return
 if(room&&a==='pack'){ $('pack').hidden=!$('pack').hidden;return }
 if(room&&a.startsWith('react-')){react(+a.slice(6));return}
 if(room&&a.startsWith('pic-'))return await say({pic:+a.slice(4)})
 if(['create','browse'].includes(a)&&!user)return login()
 if(a.startsWith('join-'))return await enter(a.slice(5))
 switch(a){
 case 'login':case 'register':login(a==='register');break
 case 'profile':modal(esc(user.name),code?'방에서 나간 후 계정을 관리할 수 있어요.':`<form id="nick"><input name="nick" maxlength="12" required value="${esc(user.name)}"><button>닉네임 변경</button>${btn('로그아웃','logout','alt')}${demo?'':mini('회원 탈퇴','delete')}</form>`);break
 case 'logout':if(!demo)await auth.signOut();delete sessionStorage.nmUser;user=null;home();break
 case 'delete':if(confirm('계정을 영구 삭제할까요?')){await auth.currentUser.delete();user=null;home()}break
 case 'home':home();break
 case 'create':settings();break
 case 'settings':settings(room);break
 case 'close':box.close();break
 case 'browse':await browse();break
 case 'private':modal('코드로 참여','<form id="join"><input name="code" required maxlength="10" placeholder="방 코드"><button>입장</button></form>');break
 case 'up':$('num').stepUp();break
 case 'down':$('num').stepDown();break
 case 'copy':await navigator.clipboard.writeText(code);notice('방 코드 복사 완료!');break
 case 'next':await edit(r=>{if(r.host===user.id&&r.state==='talk')next(r,now(),true)});break
 case 'again':await edit(r=>{if(r.host===user.id&&r.state==='done')reset(r,now())});break
 case 'leave':{
 if(!['wait','done'].includes(room.state)&&!confirm('나가면 모두 대기실로 돌아가요. 나갈까요?'))return
 let k=code,id=user.id
 if(!demo&&room.host===id&&ids(room).length===1)await db.ref('public/'+k).remove()
 await change('rooms/'+k,r=>r?.people[id]?removePlayer(r,id,now()):undefined)
 home();break
 }
 }
 }catch(err){fail(err)}
}
document.onsubmit=async e=>{
 e.preventDefault()
 let f=e.target,d=Object.fromEntries(new FormData(f)),b=f.querySelector('button:not([type=button])')
 if(b.disabled)return
 b.disabled=true
 try{
 if(d.nick!==undefined&&!d.nick.trim())return notice('닉네임을 입력해 줘.')
 switch(f.id){
 case 'auth':
 if(demo)user={id:crypto.randomUUID(),name:d.nick.trim()}
 else{
 if(d.repeat!==undefined&&d.repeat!==d.pw)return notice('비밀번호가 달라!')
 let email=d.uid.toLowerCase()+'@players.example.com'
 let res=await auth[d.nick?'createUserWithEmailAndPassword':'signInWithEmailAndPassword'](email,d.pw)
 if(d.nick)await res.user.updateProfile({displayName:d.nick.trim()})
 user={id:res.user.uid,name:res.user.displayName||d.uid}
 }
 if(demo)sessionStorage.nmUser=JSON.stringify(user)
 home();break
 case 'nick':
 if(!demo)await auth.currentUser.updateProfile({displayName:d.nick.trim()})
 user.name=d.nick.trim();if(demo)sessionStorage.nmUser=JSON.stringify(user);home();break
 case 'settings':{
 if(!d.name.trim())return notice('방 이름을 입력해 줘.')
 let opts={name:d.name.trim(),open:!!d.open,time:d.clock?+d.time:0,limit:d.limit?+d.num:0}
 if(room){await edit(r=>{if(r.host===user.id&&r.state==='wait')Object.assign(r,opts)});box.close()}
 else await enter(d.code,opts)
 break}
 case 'join':await enter(d.code);break
 case 'start':
 if(ids(room).length<2)return notice('혼자서는 너무 쉽잖아!')
 if(d.manual&&!d.custom.trim())return notice('대주제를 적어 줘.')
 await edit(r=>{if(r.host===user.id&&r.state==='wait'&&ids(r).length>=2){r.custom=d.manual?d.custom.trim():'';start(r,now())}});break
 case 'write':{
 const cancel=f.elements.word.readOnly,word=d.word.trim(),target=room.people[user.id].target
 if(!cancel&&!word)return notice('공백 말고 단어를 적어 줘!')
 draft=word
 const saved=await edit((r,p)=>{
 const t=now()
 if(r.state!=='write'||t>=r.end||target!==p.target||target===user.id)return false
 const q=r.people[target]
 if(!q||!!q.word!==cancel)return false
 if(cancel)delete q.word
 else q.word=word
 r.writeUntil=r.writeUntil||r.end
 r.end=ids(r).every(x=>r.people[x].word)?Math.min(r.writeUntil,t+5000):r.writeUntil
 })
 if(!saved&&room?.state==='write')notice('제시어 상태가 바뀌었어. 남은 시간을 확인해 줘.')
 break}
 case 'guess':if(d.answer.trim())await edit(r=>{if(r.turn===user.id&&r.state==='guess'&&now()<r.end)guess(r,now(),d.answer.trim())});break
 case 'chat':if(d.msg.trim()&&await say({m:d.msg.trim()})){if(f.elements.msg.value===d.msg)f.reset();f.elements.msg.focus()}break
 }
 }catch(err){fail(err)}finally{b.disabled=false}
}
async function init(){
 if(demo)user=JSON.parse(sessionStorage.nmUser||'null')
 else{
 for(let lib of ['app','auth','database'])await new Promise((ok,bad)=>{
 let s=document.createElement('script');s.src='https://www.gstatic.com/firebasejs/10.14.1/firebase-'+lib+'-compat.js';s.onload=ok;s.onerror=()=>bad(Error('Firebase SDK 로딩 실패'));document.head.append(s)
 })
 firebase.initializeApp(window.firebaseConfig);db=firebase.database();auth=firebase.auth()
 db.ref('.info/serverTimeOffset').on('value',s=>offset=s.val()||0)
 await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION)
 let current=await new Promise(ok=>{let unsub=auth.onAuthStateChanged(v=>{unsub();ok(v)})})
 if(current)user={id:current.uid,name:current.displayName||current.email.split('@')[0]}
 }
 let k=sessionStorage.nmRoom;home();if(k&&user)watch(k)
}
init().catch(fail)



