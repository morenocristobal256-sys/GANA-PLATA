import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const allowedOrigin = Deno.env.get("ALLOWED_ORIGIN") ?? "";
const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY") ?? "";
const headers = {"Access-Control-Allow-Origin":allowedOrigin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers});
 if(req.method!=="POST") return reply({error:"Método no permitido"},405);
 if(!allowedOrigin || req.headers.get("origin")!==allowedOrigin) return reply({error:"Origen no autorizado"},403);
 try {
  const b=await req.json();
  const token=String(b.turnstileToken??"").trim();
  if(!turnstileSecret) return reply({error:"Protección CAPTCHA no configurada"},503);
  if(!token) return reply({error:"Completa la verificación de seguridad"},400);
  const verifyBody=new URLSearchParams({secret:turnstileSecret,response:token});
  const remoteIp=req.headers.get("cf-connecting-ip");
  if(remoteIp) verifyBody.set("remoteip",remoteIp);
  const verifyResponse=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:verifyBody});
  if(!verifyResponse.ok) return reply({error:"No se pudo verificar la protección CAPTCHA"},502);
  const verification=await verifyResponse.json();
  if(verification.success!==true || verification.hostname!=="morenocristobal256-sys.github.io") return reply({error:"Verificación de seguridad no válida"},403);
  const name=String(b.name??"").trim(), email=String(b.email??"").trim().toLowerCase(), phone=String(b.phone??"").trim();
  const country=String(b.country??""),device=String(b.device??""),availability=String(b.availability??"");
  if(name.length<2||name.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||phone.length<6||phone.length>32) return reply({error:"Revisa tus datos"},400);
  if(!["CL","CO","PE","US"].includes(country)||!["Android","iPhone","Computadora","Teléfono y computadora"].includes(device)) return reply({error:"Selección no válida"},400);
  if(!["Menos de 1 hora al día","1 a 2 horas al día","3 a 4 horas al día","Más de 4 horas al día","Depende de la actividad"].includes(availability)||b.residency!==true||b.privacyAccepted!==true) return reply({error:"Faltan datos o aceptaciones requeridas"},400);
  const secretKeys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")??"{}");
  const serverSecret=secretKeys.default;
  if(!serverSecret) return reply({error:"Clave de servidor no configurada"},503);
  const db=createClient(Deno.env.get("SUPABASE_URL")!,serverSecret,{auth:{persistSession:false}});
  const clientIp=req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? req.headers.get("x-real-ip");
  if(!clientIp) return reply({error:"No se pudo comprobar el origen de la solicitud"},503);
  const rateBytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(clientIp+":"+turnstileSecret));
  const rateKey=Array.from(new Uint8Array(rateBytes)).map(v=>v.toString(16).padStart(2,"0")).join("");
  const {data:rateAllowed,error:rateError}=await db.rpc("consume_registration_rate_limit",{p_key_hash:rateKey});
  if(rateError) return reply({error:"Protección temporal no disponible"},503);
  if(rateAllowed!==true) return reply({error:"Demasiados intentos. Espera 10 minutos y vuelve a intentarlo."},429);
  const {data:doc,error:de}=await db.from("consent_documents").select("id").eq("document_type","privacy_notice").eq("active",true).maybeSingle();
  if(de||!doc) return reply({error:"Registro no habilitado: falta publicar el aviso de privacidad aprobado"},503);
  const {data:p,error}=await db.from("participants").insert({full_name:name,email,phone,country_code:country,device,availability}).select("id").single();
  if(error) return reply({error:error.code==="23505"?"Ya existe una solicitud con ese correo y país.":"No pudimos procesar el registro."},error.code==="23505"?409:500);
  const {error:ce}=await db.from("participant_consents").insert({participant_id:p.id,document_id:doc.id,accepted:true,user_agent:(req.headers.get("user-agent")??"").slice(0,500)});
  if(ce){await db.from("participants").delete().eq("id",p.id);return reply({error:"No se pudo registrar la aceptación."},500);}
  return reply({ok:true,reference:p.id});
 } catch { return reply({error:"Solicitud no válida"},400); }
});
