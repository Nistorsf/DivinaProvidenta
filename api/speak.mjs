import { narration, supported } from "../lib/approved-content.mjs";
const voices=new Set(["marin","cedar"]),times=new Map(),audioCache=new Map();
const asJson=(message,status)=>Response.json({error:message},{status,headers:{"Cache-Control":"no-store"}});
function limited(req){const key=(req.headers.get("x-vercel-forwarded-for")||req.headers.get("x-real-ip")||"unknown").split(",")[0].slice(0,75);const now=Date.now();const v=(times.get(key)||[]).filter(t=>now-t<60000);if(v.length>=8)return true;v.push(now);times.set(key,v);if(times.size>300)times.delete(times.keys().next().value);return false;}
export default async function handler(req){
 if(req.method!=="GET")return asJson("Method not allowed",405);
 const u=new URL(req.url||"https://example.com");
 const topic=u.searchParams.get("topic"),lang=u.searchParams.get("lang"),voice=u.searchParams.get("voice")||"marin";
 if(!Object.prototype.hasOwnProperty.call(narration,topic)||!supported.has(lang)||!voices.has(voice))return asJson("Invalid narration choice",400);
 if(process.env.AI_TTS_ENABLED!=="1"||!process.env.OPENAI_API_KEY)return asJson("AI voice not enabled",503);
 const origin=req.headers.get("origin");if(origin){try{if(new URL(origin).host!==(req.headers.get("host")||""))return asJson("Origin not allowed",403);}catch{return asJson("Origin not allowed",403);}}
 const key=[topic,lang,voice].join("|"),cached=audioCache.get(key);
 if(cached&&cached.expires>Date.now())return new Response(cached.body,{headers:{"Content-Type":"audio/mpeg","Cache-Control":"public,max-age=3600,s-maxage=86400","X-Content-Type-Options":"nosniff"}});
 if(limited(req))return asJson("Too many requests",429);
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);
 try{
  const resp=await fetch("https://api.openai.com/v1/audio/speech",{
   method:"POST",signal:abort.signal,
   headers:{"Authorization":"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},
   body:JSON.stringify({model:process.env.TTS_MODEL||"gpt-4o-mini-tts",voice,input:narration[topic][lang],response_format:"mp3",instructions:"Speak naturally in "+({ro:"Romanian",en:"English",fr:"French",de:"German",it:"Italian",es:"Spanish"}[lang])+". Warm, welcoming, calm and clear, with suitable pacing for older listeners."})
  });
  if(!resp.ok)return asJson("Speech service unavailable",503);
  const body=Buffer.from(await resp.arrayBuffer());if(!body.length||body.length>2400000)return asJson("Unexpected audio response",502);
  if(audioCache.size>=24)audioCache.delete(audioCache.keys().next().value);audioCache.set(key,{body,expires:Date.now()+86400000});
  return new Response(body,{headers:{"Content-Type":"audio/mpeg","Cache-Control":"public,max-age=3600,s-maxage=86400","X-Content-Type-Options":"nosniff"}});
 }catch{return asJson("Speech service unavailable",503);}finally{clearTimeout(timer);}
}
