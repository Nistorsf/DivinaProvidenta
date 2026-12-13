import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('removed Q&A section and navigation do not appear',()=>{
  for (const old of ['id="assistant"','href="#assistant"','id="assistantForm"','id="assistantListen"','data-assistant-nav','Întreabă Asociația','/api/ask','/api/speak']) {
    assert.ok(!html.includes(old),'unexpected leftover: '+old);
  }
});
test('guided contact form, consent and routing remain',()=>{
  for(const expected of ['id="contactForm"','id="inquiryTopic"','name="inquiry_type"','name="routing_summary"','name="contact_consent"','id="inquiryHint"']){
    assert.ok(html.includes(expected),expected);
  }
});
test('main website sections and navigation remain intact',()=>{
  for(const id of ['home','about','services','team','gropnita','gallery','news','support','contact']){
    assert.ok(html.includes('id="'+id+'"'),id);
    assert.ok(html.includes('href="#'+id+'"'),id);
  }
});
test('read-aloud buttons and native speech engine remain',()=>{
  assert.ok(html.includes('function speakText('));
  assert.ok(html.includes('function readSection('));
  assert.ok((html.match(/class="ai-read-btn"/g)||[]).length>5);
});
test('all six contact-form translations remain',()=>{
  const dictionaryText=html.split('const contactLabels=')[1]?.split(';\n  const topicSelect=')[0];
  assert.ok(dictionaryText);
  const dict=JSON.parse(dictionaryText);
  for(const lang of ['ro','en','fr','de','it','es']){
    assert.ok(dict[lang].intake);
    assert.ok(dict[lang].reach);
    assert.ok(dict[lang].tips.volunteer);
  }
});
test('all inline scripts compile',()=>{
  const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
  assert.ok(scripts.length>=2);
  for(const js of scripts)assert.doesNotThrow(()=>new Function(js));
});
test('tax redirection destination and Formspree remain unchanged',()=>{
  assert.ok(html.includes('https://redirectioneaza.ro/asociatia-divina-providenta/'));
  assert.ok(html.includes('https://formspree.io/f/xvgpolab'));
});
