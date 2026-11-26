from pathlib import Path
import json,re
data=json.loads(Path('contenido.json').read_text())
s=Path('template.html').read_text().replace('__CONTENT__',json.dumps({'blocks':data['blocks'],'questions':[]},ensure_ascii=False).replace('</','<\\/'))
start=s.index('async function api(');end=s.index('function toast(',start)
s=s[:start]+'''let Firebase;
const fbReady=import('./firebase-api.js').then(m=>Firebase=m);
async function api(path,body){await fbReady;try{return await Firebase.requestApi(path,body)}catch(e){if(e.code==='PERMISSION_DENIED'||e.code==='database/permission-denied')throw Error('Firebase no permite esta acción. Comprueba tu acceso o pide al profesor que revise la configuración.');throw e}}
async function enterTeacher(){try{await fbReady;await Firebase.teacherSignIn();token='';student=null;cl=null;rooms=[];sessionStorage.removeItem('duelos-token');teacher=true;canSetup=false;DATA.questions=await api('/api/questions');view='profesor';await loadAdmin()}catch(e){toast(e.message)}}
async function exitTeacher(){try{await fbReady;await Firebase.logoutFirebase();teacher=false;DATA.questions=[];logout()}catch(e){toast(e.message)}}
async function importLegacy(){try{await api('/api/teacher/import-legacy',{});await loadAdmin();toast('Se han importado las listas. Los códigos aparecen junto a cada alumno.')}catch(e){toast(e.message)}}
async function importSeed(){try{const seed=JSON.parse(document.getElementById('seedInput').value);await api('/api/teacher/seed',{seed});await loadAdmin();toast('Alumnos y códigos cargados.')}catch(e){toast(e.message)}}
function exportCodes(){if(!admin)return;const rows=[['Grupo','Alumno','Código'],...admin.classroom.students.map(s=>[classLabel(adminClass),s.name,s.code])];const csv='\\ufeff'+rows.map(r=>r.map(c=>'"'+String(c).replaceAll('"','""')+'"').join(';')).join('\\r\\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Codigos_'+adminClass+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
'''+s[end:]
s=s.replace(".filter(([id])=>id!=='profesor'||teacher||canSetup)","")
s=s.replace("function adminPage(){if(canSetup)","function adminPage(){if(!teacher)return `<section class=\"card\"><div class=\"eyebrow\">Zona del profesor</div><h1 style=\"font-size:34px\">Todo el aula en un solo lugar</h1><p>Entra con tu cuenta de Google para ver los tres grupos, sus códigos, los cuadernos, la asistencia y todos los duelos.</p><button class=\"btn\" onclick=\"enterTeacher()\">Entrar como profesor con Google</button><p class=\"notice\">Cuentas autorizadas: jorgelanchas22@gmail.com y jorge.lanchas@triana.salesianos.edu. Los alumnos entran con su código individual.</p></section>`;if(canSetup)")
s=s.replace('Organización y seguimiento</div>', 'Organización y seguimiento</div>')
s=s.replace('<h2>Añadir alumnos</h2>', '<h2>Alumnos y códigos de acceso</h2><div class="actions"><button class="btn light small" onclick="exportCodes()">Descargar códigos del grupo</button><button class="btn light small" onclick="importLegacy()">Importar listas anteriores</button><button class="btn light small" onclick="exitTeacher()">Cerrar sesión de profesor</button></div>')
s=s.replace("${r.phase==='disputed'?'<button", "${r.phase==='void'?'<button class=\"btn light small\" onclick=\"restartRoom(\\\''+r.id+'\\\')\">Reabrir</button>':''}${r.phase==='disputed'?'<button")
s=s.replace("function cancelRoom(","function restartRoom(id){if(confirm('¿Reabrir este duelo anulado para empezar de nuevo?'))teacherPost('restart',{room:id})}\nfunction cancelRoom(")
s=s.replace('<h2>Materiales para el profesor</h2>', '<details><summary>Importar un archivo inicial de códigos</summary><p>Uso del profesor. Solo se admite cuando el aula está vacía.</p><textarea id="seedInput" rows="3" placeholder="Pegar aquí el archivo JSON de códigos"></textarea><button class="btn light small" onclick="importSeed()">Cargar alumnos y códigos iniciales</button></details><h2>Materiales para el profesor</h2>')
s=s.replace("if(v==='profesor'&&teacher)loadAdmin();", "if(v==='profesor'&&teacher)loadAdmin();")
start=s.index('function startPolling(){');end=s.index('async function act(',start)
s=s[:start]+'''let stopRoomWatch=null;
function startPolling(){clearInterval(poll);stopRoomWatch?.();lastRoom=JSON.stringify(room);fbReady.then(()=>{stopRoomWatch=Firebase.watchRoom(room.id,next=>{if(!room||room.id!==next.id)return;const text=JSON.stringify(next);if(text!==lastRoom){room=next;lastRoom=text;render()}},e=>toast(e.message))})}
'''+s[end:]
s=s.replace("clearInterval(poll);render();window.scrollTo", "clearInterval(poll);stopRoomWatch?.();render();window.scrollTo")
s=s.replace('<p class="room-code">${r.id}</p>','<p class="room-code">${r.id.slice(-8).toUpperCase()}</p>')
s=s.replace('sessionStorage.removeItem(\'duelos-token\');go(\'inicio\')','sessionStorage.removeItem(\'duelos-token\');DATA.questions=[];go(\'inicio\')')
s=s.replace("if(token)await loadStudent();render()", "if(!teacher&&await Firebase.restoreStudent())token='firebase-session';if(token)await loadStudent();render()")
pdfs={'infografias.pdf':'Infografias_Tema_6.pdf','guia.pdf':'Guia_apuntes_y_apoyos_PRA.pdf','preguntas.pdf':'100_preguntas_sin_respuestas.pdf','respuestas.pdf':'100_preguntas_con_respuestas.pdf','reglamento.pdf':'Reglamento_liga_tres_jornadas.pdf','examen.pdf':'Prueba_alternativa_sin_respuestas.pdf','solucionario-examen.pdf':'Prueba_alternativa_solucionario.pdf'}
for route,file in pdfs.items():s=s.replace('/materiales/'+route,'./materiales/'+file)
Path('index.html').write_text(s)
Path('.nojekyll').write_text('')
print('Aplicación Firebase generada')
