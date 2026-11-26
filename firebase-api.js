import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,setPersistence,browserSessionPersistence,signInAnonymously,signInWithPopup,GoogleAuthProvider,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getDatabase,ref,get,set,update,push,onValue,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js';
import {replay} from './duel.mjs';
const config={apiKey:'AIzaSyA8Dr1k7TzEram4OlqO1oYNqu2C_5eZq-0',authDomain:'duelos-historia2eso.firebaseapp.com',databaseURL:'https://duelos-historia2eso-default-rtdb.europe-west1.firebasedatabase.app',projectId:'duelos-historia2eso',storageBucket:'duelos-historia2eso.firebasestorage.app',messagingSenderId:'527185660099',appId:'1:527185660099:web:fa5be5fa2d89d06175ba76'};
const app=initializeApp(config),auth=getAuth(app),db=getDatabase(app),NS='duelosMedievalesV1',TEACHERS=['jorgelanchas22@gmail.com','jorge.lanchas@triana.salesianos.edu'];
const content=await fetch('./contenido.json').then(r=>r.json());
await setPersistence(auth,browserSessionPersistence);await auth.authStateReady();if(!auth.currentUser)await signInAnonymously(auth);
const path=p=>ref(db,NS+'/'+p),read=async p=>(await get(path(p))).val();
const isTeacher=()=>auth.currentUser?.emailVerified&&TEACHERS.includes(auth.currentUser.email?.toLowerCase());
const rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
let binding=null;
async function bound(){binding=await read('bindings/'+auth.currentUser.uid);if(!binding)throw Error('Entra con tu código de alumno.');return binding;}
async function studentData(){const b=await bound();const [profiles,priv,day]=await Promise.all([read('profiles/'+b.classid),read('private/'+b.classid+'/'+b.student),read('classes/'+b.classid)]);const students=Object.values(profiles||{}).sort((a,b)=>a.order-b.order);const own=students.find(s=>s.id===b.student);if(!own)throw Error('Tu alumno no aparece en esta clase. Consulta al profesor.');return {b,profiles,students,own,priv:priv||{},classroom:{id:b.classid,day:day?.day||1,students:students.map(s=>({id:s.id,name:s.name,available:s.available!==false}))}};}
async function roomData(classid,id){const [meta,events]=await Promise.all([read('rooms/'+classid+'/'+id),read('events/'+classid+'/'+id)]);if(!meta)throw Error('No se encuentra el duelo.');return replay(meta,events,content.questions);}
async function allRooms(classid){const [metas,events]=await Promise.all([read('rooms/'+classid),read('events/'+classid)]);return Object.entries(metas||{}).map(([id,m])=>replay(m,events?.[id],content.questions));}
const summary=r=>({id:r.id,players:r.players,names:r.names,phase:r.phase,score:r.score,day:r.day,created:r.created,updated:r.updated});
async function emit(classid,id,type,payload={},actor){const b=isTeacher()&&actor==='__teacher'?null:await bound();await push(path('events/'+classid+'/'+id),{actor:actor||b.student,type,payload,ts:serverTimestamp()});return roomData(classid,id);}
const normalizePrivate=p=>({code:p.code,attendance:[p.attendance?.[0]||null,p.attendance?.[1]||null,p.attendance?.[2]||null],feedback:p.feedback||{}});
export async function teacherSignIn(){const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await signInWithPopup(auth,provider);if(!isTeacher()){await signOut(auth);await signInAnonymously(auth);throw Error('Utiliza la cuenta del profesor: jorgelanchas22@gmail.com o jorge.lanchas@triana.salesianos.edu.');}return true;}
export async function logoutFirebase(){await signOut(auth);await signInAnonymously(auth);binding=null;}
export async function restoreStudent(){if(isTeacher())return false;try{return !!await read('bindings/'+auth.currentUser.uid)}catch{return false}}
export async function requestApi(url,body){const u=new URL(url,'https://aula.local'),p=u.pathname;
 if(p==='/api/me')return {teacher:!!isTeacher(),canSetup:false};
 if(p==='/api/questions'){if(isTeacher())return content.questions;const {own}=await studentData();return content.questions.filter(q=>own.approved?.[q.block]);}
 if(p==='/api/login'){
  if(isTeacher()){await logoutFirebase();}
  const code=String(body.code||'').trim().toUpperCase(),record=await read('accessCodes/'+code);if(!record||!record.enabled||record.classid!==body.classid)throw Error('Código incorrecto. Comprueba tu grupo y tu código.');
  await set(path('bindings/'+auth.currentUser.uid),{classid:record.classid,student:record.student,code});binding={...record,code};return {token:'firebase-session'};
 }
 if(p==='/api/student'){
  const {b,own,priv,classroom}=await studentData();return {student:{id:own.id,name:own.name,approved:Object.keys(own.approved||{}).filter(k=>own.approved[k]).map(Number),...normalizePrivate(priv)},classroom,rooms:(await allRooms(b.classid)).map(summary)};
 }
 if(p.startsWith('/api/teacher')){
  if(!isTeacher())throw Error('Solo el profesor puede realizar esta acción.');const classid=u.searchParams.get('class')||body?.classid||'2A';
  if(p==='/api/teacher'){
   const [profiles,privateData,day]=await Promise.all([read('profiles/'+classid),read('private/'+classid),read('classes/'+classid)]);
   return {classroom:{id:classid,day:day?.day||1,students:Object.values(profiles||{}).sort((a,b)=>a.order-b.order).map(s=>({...s,approved:Object.keys(s.approved||{}).filter(k=>s.approved[k]).map(Number),...normalizePrivate(privateData?.[s.id]||{})}))},rooms:(await allRooms(classid)).map(summary)};
  }
  if(p==='/api/teacher/roster'){
   const existing=Object.values(await read('profiles/'+classid)||{}),names=[...new Set(String(body.names||'').split('\n').map(s=>s.trim()).filter(Boolean))];if(!names.length||existing.length+names.filter(n=>!existing.some(s=>s.name===n)).length>50)throw Error('Admite hasta 50 alumnos por clase.');
   const updates={};let order=Math.max(0,...existing.map(s=>s.order));for(const name of names){if(existing.some(s=>s.name===name))continue;const id=crypto.randomUUID().replaceAll('-',''),code=rand();updates['profiles/'+classid+'/'+id]={id,name,order:++order,available:true};updates['private/'+classid+'/'+id]={code};updates['accessCodes/'+code]={classid,student:id,enabled:true};}await update(path(''),updates);return {ok:true};
  }
  if(p==='/api/teacher/student'){
   const base='profiles/'+classid+'/'+body.student,privateBase='private/'+classid+'/'+body.student,updates={};
   if(body.approved!==undefined)updates[base+'/approved']=Object.fromEntries(body.approved.map(n=>[n,true]));
   if(body.feedback!==undefined)updates[privateBase+'/feedback']=body.feedback;
   if(body.attendance!==undefined){updates[privateBase+'/attendance']=Object.fromEntries(body.attendance.map((v,i)=>[i,v]).filter(([i,v])=>v));updates[base+'/available']=body.attendance.filter(v=>v==='absent').length<2;}
   await update(path(''),updates);return {ok:true};
  }
  if(p==='/api/teacher/day'){await update(path('classes/'+classid),{day:body.day});return {ok:true};}
  if(['/api/teacher/resolve','/api/teacher/cancel','/api/teacher/restart'].includes(p)){await emit(classid,body.room,p.split('/').pop(),{reason:body.reason||''},'__teacher');return {ok:true};}
  if(p==='/api/teacher/import-legacy'){
   const old=(await get(ref(db,'duelosHistoria/alumnos'))).val()||{};for(const [legacy,names]of Object.entries(old)){const id={'2ºA':'2A','2ºB':'2B','2ºC':'2C'}[legacy];if(id)await requestApi('/api/teacher/roster',{classid:id,names:(Array.isArray(names)?names:Object.values(names)).join('\n')});}return {ok:true};
  }
  if(p==='/api/teacher/seed'){const updates=body.seed;if(!updates?.profiles||!updates?.private||!updates?.accessCodes)throw Error('Archivo de códigos no válido.');const old=await read('profiles');if(old&&Object.keys(old).length)throw Error('El aula ya tiene alumnos. Para conservar sus códigos, utiliza Añadir alumnos.');await update(path(''),updates);return {ok:true};}
  throw Error('Acción del profesor no disponible.');
 }
 const b=await bound();
 if(p==='/api/room/create'){
  const {own,students,classroom}=await studentData(),rival=students.find(s=>s.id===body.rival);if(!rival||rival.id===own.id)throw Error('Elige otro compañero.');if(own.available===false||rival.available===false)throw Error('Uno de los participantes realizará la prueba alternativa.');
  const blocks=Object.fromEntries(Object.keys(own.approved||{}).filter(k=>own.approved[k]&&rival.approved?.[k]).map(k=>[k,true]));if(!Object.keys(blocks).length)throw Error('Necesitáis al menos un bloque validado en común.');
  const active=(await allRooms(b.classid)).find(r=>!['complete','void'].includes(r.phase)&&r.players.some(p=>p===own.id||p===rival.id));if(active)throw Error('Hay un duelo abierto. Termínalo antes de crear otro.');
  const [p0,p1]=[own,rival].sort((a,b)=>a.order-b.order),id=p0.id+'_'+p1.id,meta={id,classid:b.classid,p0:p0.id,p1:p1.id,name0:p0.name,name1:p1.name,creator:own.id,blocks,day:classroom.day,created:Date.now()};
  const result=await runTransaction(path('rooms/'+b.classid+'/'+id),current=>current?undefined:meta);if(!result.committed){const r=await roomData(b.classid,id);if(r.phase==='void')throw Error('Pide al profesor que reabra vuestro duelo anulado.');throw Error('Ya existe un duelo entre vosotros. Ábrelo desde la lista.');}return {...replay(meta,{},content.questions),me:[p0.id,p1.id].indexOf(own.id)};
 }
 if(p.startsWith('/api/room/')){
  const id=u.searchParams.get('id')||body.id;let r=await roomData(b.classid,id);const me=r.players.indexOf(b.student);if(me<0)throw Error('Este duelo corresponde a otros compañeros.');
  if(body){const type=p.split('/').pop(),payload={...body};delete payload.id;
   if(type==='question'&&(r.phase!=='choose'||r.asker!==me||r.used.includes(body.question)))throw Error('Pregunta no disponible o turno incorrecto.');
   if(type==='attempt'&&(r.phase!=='answer'||(me===r.asker&&!r.attempts[1-me])))throw Error('Primero responde tu compañero.');
   if(type==='accept'&&(r.phase!=='proposed'||r.proposal.by===me))throw Error('Debe confirmar el otro participante.');
   if(type==='confirm'&&r.phase!=='finished')throw Error('El duelo no espera confirmación.');
   r=await emit(b.classid,id,type,payload);
  }return {...r,me};
 }
 throw Error('Acción no disponible.');
}
export function watchRoom(id,callback,onError){let stopMeta,stopEvents;let meta=null,events=null;bound().then(b=>{const render=()=>{if(meta)callback({...replay(meta,events||{},content.questions),me:[meta.p0,meta.p1].indexOf(b.student)})};stopMeta=onValue(path('rooms/'+b.classid+'/'+id),snap=>{meta=snap.val();render()},onError);stopEvents=onValue(path('events/'+b.classid+'/'+id),snap=>{events=snap.val();render()},onError)}).catch(onError);return ()=>{stopMeta?.();stopEvents?.()};}
