// End-to-end checks of sign-in, privacy, requests, photos and reports against a running local app:
//   npm run dev        (in one terminal)
//   npm run test:api   (in another)
// It creates throwaway members and listings, so it only ever talks to localhost.
const B = `http://localhost:${process.env.PORT ?? 3000}`, T=Date.now().toString(36);
let pass=0, fail=0;
const ok=(n,c,x)=>{if(c)pass++;else fail++; console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x)?.slice(0,400))};
function client(){let cookie='';return async(path,method='GET',body,h={})=>{
  const form=body instanceof FormData;
  const r=await fetch(B+'/api/'+path,{method,headers:{origin:B,...(cookie&&{cookie}),...(method!=='GET'&&!form&&{'content-type':'application/json'}),...h},body:form?body:method==='GET'?undefined:JSON.stringify(body??{})});
  for(const c of r.headers.getSetCookie()) cookie=[...cookie.split('; ').filter(x=>x&&!x.startsWith(c.split('=')[0]+'=')),c.split(';')[0]].join('; ');
  const ct=r.headers.get('content-type')||''; return {s:r.status,b:ct.includes('json')?await r.json():await r.arrayBuffer(),h:r.headers}}}
const mk=async n=>{const c=client();const r=await c('auth/sign-up/email','POST',{name:n,email:`${n}-${T}@example.com`,password:'local-test-pw-1'});ok(`sign up ${n}`,r.s===200,r);return c};
const giver=await mk('giver'),a=await mk('asker'),b=await mk('other'),anon=client();
let r=await anon('me');ok('anon has no session',r.s===200&&r.b===null,r);
r=await client()('auth/sign-in/email','POST',{email:`giver-${T}@example.com`,password:'wrong-password'});ok('wrong password refused',r.s===401,r);
r=await client()('auth/sign-in/email','POST',{email:`giver-${T}@example.com`,password:'local-test-pw-1'});ok('right password accepted',r.s===200,r);
r=await client()('auth/sign-in/email','POST',{email:'priya@example.com',password:'anything12'});ok('seed member cannot be entered',r.s===401,r);
r=await client()('auth/sign-up/email','POST',{name:'x',email:`short-${T}@example.com`,password:'short'});ok('short password refused',r.s===400,r);
r=await giver('me','PATCH',{phone_private:'+91 90000 00001',is_admin:true});ok('cannot make self admin',r.s===200&&r.b.is_admin===false&&r.b.phone_private==='+91 90000 00001',r);
r=await giver('admin');ok('admin blocked for member',r.s===403,r); r=await anon('admin');ok('admin blocked for anon',r.s===401,r);
const jpg=new Uint8Array(500);jpg.set([0xff,0xd8,0xff,0xe0]);
const item=(photo,over={})=>{const f=new FormData();f.set('item',JSON.stringify({title:'Test Lamp',description:'A lamp',category:'Furniture',condition:'Good',locality:'Bengaluru',pickup_window:'',pickup_instructions_private:'SECRET GATE CODE',...over}));if(photo)f.append('photos',new Blob([photo]),'p');return f};
r=await anon('items','POST',item(jpg));ok('anon cannot post',r.s===401,r);
r=await giver('items','POST',item(new TextEncoder().encode('<svg onload=alert(1)>')));ok('non-image refused',r.s===400,r);
r=await giver('items','POST',item(jpg,{category:'Nope'}));ok('bad category refused',r.s===400,r);
r=await giver('items','POST',item(jpg));ok('post with photo',r.s===200&&r.b.images.length===1,r);const it=r.b;
r=await fetch(B+it.images[0]);ok('photo served from R2',r.status===200&&r.headers.get('content-type')==='image/jpeg'&&(await r.arrayBuffer()).byteLength===500,r.status);
const leak=x=>JSON.stringify(x).includes('SECRET')||JSON.stringify(x).includes('90000 00001');
for(const[n,c]of[['anon',anon],['asker',a]]){r=await c('items/'+it.short_code);ok(`${n} sees item, no private data`,r.s===200&&!leak(r.b),r);r=await c('items');ok(`${n} feed has no private data`,r.s===200&&r.b.some(i=>i.id===it.id)&&!leak(r.b),r.s)}
r=await giver(`items/${it.id}/requests`,'POST',{note:'mine'});ok('cannot request own item',r.s===409,r);
r=await a(`items/${it.id}/requests`,'POST',{note:'please',requester_phone_private:'+91 90000 00002'});ok('request item',r.s===200,r);const ra=r.b;
r=await a(`items/${it.id}/requests`,'POST',{note:'again'});ok('no double request',r.s===409,r);
r=await b(`items/${it.id}/requests`,'POST',{note:'me too',requester_phone_private:'+91 90000 00003'});const rb=r.b;ok('second requester',r.s===200,r);
r=await b(`items/${it.id}/requests`);ok('requester cannot list requests',r.s===200&&r.b.length===0,r);
r=await giver(`items/${it.id}/requests`);ok('giver sees requests without phones',r.b.length===2&&!JSON.stringify(r.b).includes('90000'),r);
r=await b(`items/${it.id}/approve`,'POST',{request_id:rb.id});ok('requester cannot approve self',r.s===409,r);
r=await b(`requests/${ra.id}`,'DELETE');ok("cannot delete another's request",r.s===404,r);
r=await b(`items/${it.id}`,'DELETE');ok("cannot delete another's item",r.s===404,r);
r=await giver(`items/${it.id}/approve`,'POST',{request_id:ra.id});ok('giver approves',r.s===200,r);
r=await a('items/'+it.short_code);ok('approved requester sees contact',leak(r.b)&&r.b.giver.phone_private==='+91 90000 00001'&&r.b.status==='reserved',r);
r=await b('items/'+it.short_code);ok('waitlisted requester does not',!leak(r.b),r);
r=await b('requests');ok('other is waitlisted, no leak',r.b[0].status==='waitlisted'&&!leak(r.b),r);
r=await giver(`items/${it.id}/requests`);ok('giver sees only approved phone',JSON.stringify(r.b).includes('00002')&&!JSON.stringify(r.b).includes('00003'),r);
r=await giver(`items/${it.id}/approve`,'POST',{request_id:rb.id});ok('cannot approve a second',r.s===409,r);
r=await giver(`items/${it.id}/cancel-approval`,'POST');ok('cancel acceptance',r.s===200,r);
r=await a('items/'+it.id);ok('contact hidden again',!leak(r.b)&&r.b.status==='available',r);
r=await a('requests');ok('request pending again',r.b[0].status==='pending',r);
await giver(`items/${it.id}/approve`,'POST',{request_id:ra.id});
r=await a(`requests/${ra.id}`,'DELETE');ok('approved requester withdraws',r.s===200,r);
r=await b('requests');ok('waitlist reopened',r.b[0].status==='pending'&&r.b[0].item.status==='available',r);
await giver(`items/${it.id}/approve`,'POST',{request_id:rb.id});
r=await b(`items/${it.id}/pass-on`,'POST');ok('only giver marks given',r.s===409,r);
r=await giver(`items/${it.id}/pass-on`,'POST');ok('mark as given',r.s===200,r);
r=await giver(`items/${it.id}/pass-on`,'POST');ok('not twice',r.s===409,r);
r=await giver('me');const g=r.b.items_passed_on;r=await b('me');ok('counters 1/1',g===1&&r.b.items_received===1,[g,r.b]);
const its=(await anon('items')).b.filter(i=>i.status==='available').slice(0,7);const codes=await Promise.all(its.map(i=>a(`items/${i.id}/requests`,'POST',{note:'x'}).then(r=>r.s)));ok('5 pending limit holds in parallel',codes.filter(c=>c===200).length===5,codes);
r=await a('items/'+its[0].id,'DELETE',{},{origin:'https://evil.example'});ok('cross-site write blocked',r.s===403,r);
const p=(await giver('items','POST',item(jpg,{title:'Reported'}))).b;for(const c of[a,b]){await c('reports','POST',{item_id:p.id,reason:'No-show'});await c('reports','POST',{item_id:p.id,reason:'No-show'})}
r=await anon('items/'+p.id);ok('2 people cannot hide',r.s===200,r);const d=await mk('third');await d('reports','POST',{item_id:p.id,reason:'No-show'});r=await anon('items/'+p.id);ok('3 reports hide it',r.s===404,r);
for(const c of[a,b,d])await c(`items/${it.id}`);
const q=(await giver('items','POST',item(jpg,{title:'Requester report'}))).b;await b(`requests/${(await b('requests')).b.find(x=>x.status==='pending')?.id??'x'}`,'DELETE');
r=await b(`items/${q.id}/requests`,'POST',{note:'hi'});const bid=r.b.requester_id;ok('request for report test',r.s===200,r);
r=await giver('reports','POST',{item_id:q.id,reported_user_id:bid,reason:'No-show'});ok('giver reports requester',r.s===200,r);
await a('reports','POST',{item_id:q.id,reason:'No-show'});await d('reports','POST',{item_id:q.id,reason:'No-show'});
r=await anon('items/'+q.id);ok('requester report does not count against listing',r.s===200,r);
r=await giver('items/'+p.id,'DELETE');const gone=await fetch(B+p.images[0]);ok('delete removes photo',r.s===200&&gone.status===404,[r.s,gone.status]);
r=await anon('visits','POST',{page:'home'});ok('visit tracked',r.s===200,r);
r=await giver('auth/sign-out','POST');r=await giver('me');ok('signed out',r.b===null,r);
console.log({pass,fail});
process.exitCode = fail ? 1 : 0;
