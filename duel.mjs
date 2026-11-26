export function replay(meta,events,questions){
 const r={id:meta.id,classid:meta.classid,players:[meta.p0,meta.p1],names:[meta.name0,meta.name1],blocks:Object.keys(meta.blocks||{}).filter(k=>meta.blocks[k]).map(Number),day:meta.day,phase:'waiting',joined:[meta.creator===meta.p0,meta.creator===meta.p1],score:[0,0],asker:null,question:null,used:[],rounds:[],attempts:[false,false],confirm:[false,false],created:meta.created,updated:meta.created};
 const sorted=Object.entries(events||{}).sort(([ka,a],[kb,b])=>(a.ts-b.ts)||ka.localeCompare(kb));
 for(const [eventId,e] of sorted){const me=r.players.indexOf(e.actor),d=e.payload||{};if(me<0&&e.actor!=='__teacher')continue;
  if(e.actor==='__teacher'){
   if(e.type==='resolve'&&r.phase==='disputed'){r.phase=r.previousPhase;r.issue='';}
   if(e.type==='cancel'&&r.phase!=='complete'){r.phase='void';r.issue=d.reason||'Anulado por el profesor';}
   if(e.type==='restart'&&r.phase==='void'){r.phase='start';r.joined=[true,true];r.score=[0,0];r.used=[];r.rounds=[];r.question=null;r.proposal=null;r.asker=null;r.confirm=[false,false];}
   continue;
  }
  if(e.type==='join'&&r.phase==='waiting'){r.joined[me]=true;if(r.joined.every(Boolean))r.phase='start';}
  else if(e.type==='start'&&r.phase==='start'&&r.players.includes(d.first)){r.asker=r.players.indexOf(d.first);r.phase='choose';}
  else if(e.type==='question'&&r.phase==='choose'&&r.asker===me){const q=questions.find(q=>q.id===d.question);if(!q||!r.blocks.includes(q.block)||r.used.includes(q.id))continue;r.question={id:q.id,q:q.q,block:q.block};r.used.push(q.id);r.attempts=[false,false];r.confirm=[false,false];r.phase='answer';}
  else if(e.type==='attempt'&&r.phase==='answer'){if(me===r.asker&&!r.attempts[1-me])continue;r.attempts[me]=true;if(r.attempts.every(Boolean))r.phase='reveal';}
  else if(e.type==='propose'&&r.phase==='reveal'&&['receiver','asker','bothwrong'].includes(d.outcome)){r.proposal={winner:d.outcome==='asker'?r.asker:1-r.asker,outcome:d.outcome,by:me};r.phase='proposed';}
  else if(e.type==='accept'&&r.phase==='proposed'&&r.proposal.by!==me){r.score[r.proposal.winner]++;r.rounds.push({question:r.question.id,asker:r.asker,winner:r.proposal.winner,outcome:r.proposal.outcome});r.proposal=null;r.confirm=[false,false];r.asker=1-r.asker;r.phase=r.score.includes(3)?'finished':'choose';r.question=null;}
  else if(e.type==='confirm'&&r.phase==='finished'){r.confirm[me]=true;if(r.confirm.every(Boolean))r.phase='complete';}
  else if(e.type==='dispute'&&!['complete','void','waiting','disputed'].includes(r.phase)){r.previousPhase=r.phase;r.phase='disputed';r.issue=String(d.issue||'Desacuerdo en la corrección').slice(0,500);}
  r.updated=e.ts;r.lastEvent=eventId;
 }
 if(['reveal','proposed','disputed'].includes(r.phase)&&r.question){const q=questions.find(q=>q.id===r.question.id);r.solution={answer:q.answer,minimum:q.minimum};}
 return r;
}
