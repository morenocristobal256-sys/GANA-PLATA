const cfg=window.GANA_PLATA_CONFIG;
const login=document.querySelector("#login");
const dash=document.querySelector("#dashboard");
const msg=document.querySelector("#loginMessage");
const rows=document.querySelector("#rows");
const notice=document.querySelector("#notice");
let db=null,items=[];
if(cfg?.supabaseUrl&&cfg?.supabaseAnonKey&&window.supabase){
  db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
}else{
  msg.textContent="Falta configurar admin/config.js con la URL y la clave pública de Supabase.";
  document.querySelector("#loginForm button").disabled=true;
}
const statuses=["nuevo","en_revision","aprobado","en_espera","rechazado","inactivo"];
document.querySelector("#loginForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!db)return;
  msg.textContent="Verificando acceso…";
  const {error}=await db.auth.signInWithPassword({
    email:document.querySelector("#email").value,
    password:document.querySelector("#password").value
  });
  if(error){msg.textContent="No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo.";return;}
  await load();
});
async function load(){
  notice.textContent="Comprobando permisos…";
  const {data:{user},error:userError}=await db.auth.getUser();
  if(userError||!user){notice.textContent="La sesión no está disponible. Inicia sesión nuevamente.";return;}
  const {data:admin,error:adminError}=await db.from("admins").select("active").eq("user_id",user.id).maybeSingle();
  if(adminError||!admin?.active){
    await db.auth.signOut();dash.hidden=true;login.hidden=false;
    msg.textContent="Esta cuenta no tiene permisos administrativos activos.";return;
  }
  login.hidden=true;dash.hidden=false;
  await refreshParticipants();
}
async function refreshParticipants(){
  notice.textContent="Cargando participantes…";
  document.querySelector("#refresh").disabled=true;
  const {data,error}=await db.from("participants")
    .select("id,full_name,email,phone,country_code,device,availability,status,created_at")
    .order("created_at",{ascending:false});
  document.querySelector("#refresh").disabled=false;
  if(error){notice.textContent="No se pudieron cargar los registros. Comprueba la conexión e inténtalo otra vez.";return;}
  items=data||[];
  updateStats();
  render();
  notice.textContent=items.length
    ? "Registros cargados. Última actualización: "+new Date().toLocaleTimeString("es")
    : "Todavía no hay participantes registrados. Esto es normal mientras el formulario real siga desactivado.";
}
function updateStats(){
  document.querySelector("#countTotal").textContent=items.length;
  document.querySelector("#countNew").textContent=items.filter(p=>p.status==="nuevo").length;
  document.querySelector("#countReview").textContent=items.filter(p=>p.status==="en_revision").length;
  document.querySelector("#countApproved").textContent=items.filter(p=>p.status==="aprobado").length;
}
function render(){
  const q=document.querySelector("#search").value.trim().toLowerCase();
  const s=document.querySelector("#statusFilter").value;
  rows.replaceChildren();
  const filtered=items.filter(p=>(!s||p.status===s)&&[p.full_name,p.email,p.phone].some(v=>String(v||"").toLowerCase().includes(q)));
  if(!filtered.length){
    const tr=document.createElement("tr"),td=document.createElement("td");
    td.colSpan=6;td.className="empty";
    td.textContent=items.length?"No hay resultados para esa búsqueda o filtro.":"Aún no hay participantes.";
    tr.append(td);rows.append(tr);return;
  }
  filtered.forEach(p=>{
    const tr=document.createElement("tr");
    [p.full_name+" · "+p.email,p.country_code,p.device,p.availability,new Date(p.created_at).toLocaleDateString("es")].forEach(v=>{
      const td=document.createElement("td");td.textContent=v;tr.append(td);
    });
    const td=document.createElement("td"),sel=document.createElement("select");
    statuses.forEach(v=>{
      const o=document.createElement("option");o.value=v;o.textContent=v;o.selected=p.status===v;sel.append(o);
    });
    sel.setAttribute("aria-label","Estado de "+p.full_name);
    sel.addEventListener("change",async()=>{
      const previous=p.status,next=sel.value;sel.disabled=true;
      const {error}=await db.from("participants").update({status:next}).eq("id",p.id);
      if(error){sel.value=previous;notice.textContent="No se pudo guardar el cambio de estado.";sel.disabled=false;return;}
      p.status=next;updateStats();notice.textContent="Estado actualizado.";
      sel.disabled=false;
    });
    td.append(sel);tr.append(td);rows.append(tr);
  });
}
document.querySelector("#search").addEventListener("input",render);
document.querySelector("#statusFilter").addEventListener("change",render);
document.querySelector("#refresh").addEventListener("click",refreshParticipants);
document.querySelector("#logout").addEventListener("click",async()=>{
  await db.auth.signOut();items=[];dash.hidden=true;login.hidden=false;
  document.querySelector("#password").value="";msg.textContent="Sesión cerrada.";
});
if(db)db.auth.getSession().then(({data})=>{if(data.session)load();});
