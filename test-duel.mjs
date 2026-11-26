import {replay} from './duel.mjs';import assert from 'node:assert/strict';import fs from 'node:fs';
const questions=JSON.parse(fs.readFileSync('contenido.json')).questions;
assert.equal(questions.length,100);assert.equal(new Set(questions.map(q=>q.id)).size,100);
for(const desired of [[0,0,0],[0,1,0,0],[0,1,0,1,0]]){
 const m={id:'a_b',classid:'2A',p0:'a',p1:'b',name0:'Ana',name1:'Bruno',creator:'a',blocks:{'1':true},day:1,created:0},events={};let seq=0,r;
 function emit(actor,type,payload={}){events[String(++seq).padStart(3,'0')]={actor,type,payload,ts:seq};r=replay(m,events,questions);}
 emit('b','join');emit('a','start',{first:'a'});
 for(const winner of desired){const before=r.used.length,ask=r.asker;emit(r.players[ask],'question',{question:String(before+1).padStart(3,'0')});assert.equal(r.solution,undefined);emit(r.players[1-ask],'attempt');assert.equal(r.solution,undefined);emit(r.players[ask],'attempt');assert.ok(r.solution.answer);emit('a','propose',{outcome:winner===ask?'asker':'bothwrong'});const score=[...r.score];emit('a','accept');assert.deepEqual(r.score,score);emit('b','accept');if(r.phase==='choose'){emit(r.players[r.asker],'question',{question:String(before+1).padStart(3,'0')});assert.equal(r.phase,'choose');}}
 assert.deepEqual(r.score,[3,desired.length-3]);emit('a','confirm');assert.equal(r.phase,'finished');emit('b','confirm');assert.equal(r.phase,'complete');emit('b','confirm');assert.deepEqual(r.score,[3,desired.length-3]);console.log('Duelo '+r.score.join('–')+' y doble confirmación verificados.');
}
