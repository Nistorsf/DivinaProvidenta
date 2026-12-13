import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {docs,supported,fallback,narration,retrieve} from '../lib/approved-content.mjs';
import ask from '../api/ask.mjs';
import speak from '../api/speak.mjs';

test('approved sources have valid local anchors',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const doc of docs){assert.match(doc.url,/^#[a-z-]+$/);assert.ok(html.includes('id="'+doc.url.slice(1)+'"'),doc.url);}
});
test('all six languages have fallbacks and approved voice summaries',()=>{
 for(const lang of ['ro','en','fr','de','it','es']){assert.ok(supported.has(lang));assert.ok(fallback[lang].length>25);
  for(const [topic,content] of Object.entries(narration)){assert.ok(content[lang]?.length>25,topic+' '+lang);}
 }
});
test('retrieval finds services, volunteering, tax and contact',()=>{
 for(const [question,id] of [['activitati seniori','services'],['voluntariat','volunteering'],['formular 230','tax'],['telefon contact','contact']]){
  assert.ok(retrieve(question).some(d=>d.id===id),question);
 }
});
test('unknown questions are not sent for generation',()=>assert.equal(retrieve('zoological quantum chemistry').length,0));
const request=(url,method='POST',body={},origin='https://example.vercel.app')=>({
 method,url,headers:new Headers({'host':'example.vercel.app','origin':origin,'content-length':'100'}),
 body
});
test('ask rejects non-POST requests',async()=>{
 const r=await ask(request('https://example.vercel.app/api/ask','GET'));
 assert.equal(r.status,405);
});
test('ask rejects invalid question schemas',async()=>{
 const r=await ask(request('https://example.vercel.app/api/ask','POST',{lang:'ro',question:14}));
 assert.equal(r.status,400);
});
test('ask blocks cross-origin calls',async()=>{
 const r=await ask(request('https://example.vercel.app/api/ask','POST',{lang:'ro',question:'activitati seniori'},'https://other.example'));
 assert.equal(r.status,403);
});
test('ask falls back when secret is absent',async()=>{
 const before=process.env.OPENAI_API_KEY;delete process.env.OPENAI_API_KEY;
 try{const r=await ask(request('https://example.vercel.app/api/ask','POST',{lang:'ro',question:'activitati seniori'}));
  assert.equal(r.status,200);const b=await r.json();assert.equal(b.grounded,false);assert.equal(b.sources.length,0);
 }finally{if(before!==undefined)process.env.OPENAI_API_KEY=before;}
});
test('speech endpoint only accepts allowlisted topic/voice/lang',async()=>{
 const r=await speak({method:'GET',url:'https://example.vercel.app/api/speak?topic=invalid&lang=ro&voice=marin',headers:new Headers()});
 assert.equal(r.status,400);
});
test('speech generation stays off without explicit enablement',async()=>{
 const prev=process.env.AI_TTS_ENABLED;delete process.env.AI_TTS_ENABLED;
 try{const r=await speak({method:'GET',url:'https://example.vercel.app/api/speak?topic=services&lang=ro&voice=marin',headers:new Headers()});
  assert.equal(r.status,503);
 }finally{if(prev!==undefined)process.env.AI_TTS_ENABLED=prev;}
});
test('inline site scripts are valid JS',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
 assert.ok(scripts.length>=2);
 for(const script of scripts){assert.doesNotThrow(()=>new Function(script));}
});

test('assistant answer has one compact free Ascultă control and no voice picker',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.equal((html.match(/id="assistantListen"/g)||[]).length,1);
 assert.match(html,/id="assistantListen"[^>]*class=|"assistant-listen ai-read-btn"/);
 assert.match(html,/speakText\(lastAnswer,listenButton\)/);
 assert.doesNotMatch(html,/id="assistantVoice"/);
 assert.doesNotMatch(html,/id="assistantVoiceNote"/);
 assert.doesNotMatch(html,/id="assistantAnswer"[\s\S]*?<\/div>[\s\S]*?OpenAI — Marin/);
});
