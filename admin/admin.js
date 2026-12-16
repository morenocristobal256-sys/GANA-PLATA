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
const statusNames={nuevo:"Nuevo",en_revision:"En revisión",aprobado:"Aprobado",en_espera:"En espera",rechazado:"Rechazado",inactivo:"Inactivo"};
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
    .select("id,full_name,email,phone,country_code,device,availability,status,admin_notes,created_at")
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
function cell(tr,value){
  const td=document.createElement("td");td.textContent=value??"—";tr.append(td);return td;
}
function render(){
  const q=document.querySelector("#search").value.trim().toLowerCase();
  const s=document.querySelector("#statusFilter").value;
  rows.replaceChildren();
  const filtered=items.filter(p=>(!s||p.status===s)&&[p.full_name,p.email,p.phone].some(v=>String(v||"").toLowerCase().includes(q)));
  if(!filtered.length){
    const tr=document.createElement("tr"),td=document.createElement("td");
    td.colSpan=8;td.className="empty";
    td.textContent=items.length?"No hay resultados para esa búsqueda o filtro.":"Aún no hay participantes.";
    tr.append(td);rows.append(tr);return;
  }
  filtered.forEach(p=>{
    const tr=document.createElement("tr");
    cell(tr,p.full_name+" · "+p.email);
    cell(tr,p.country_code);cell(tr,p.device);cell(tr,p.availability);
    cell(tr,new Date(p.created_at).toLocaleDateString("es"));
    const statusCell=document.createElement("td"),sel=document.createElement("select");
    statuses.forEach(v=>{
      const o=document.createElement("option");o.value=v;o.textContent=statusNames[v];o.selected=p.status===v;sel.append(o);
    });
    sel.setAttribute("aria-label","Estado de "+p.full_name);
    sel.addEventListener("change",async()=>{
      const previous=p.status,next=sel.value;sel.disabled=true;
      const {error}=await db.from("participants").update({status:next}).eq("id",p.id);
      if(error){sel.value=previous;notice.textContent="No se pudo guardar el cambio de estado.";sel.disabled=false;return;}
      p.status=next;updateStats();notice.textContent="Estado actualizado y enviado al historial.";
      sel.disabled=false;
    });
    statusCell.append(sel);tr.append(statusCell);

    const notesCell=document.createElement("td"),notes=document.createElement("textarea");
    notes.className="notes-input";notes.rows=2;notes.maxLength=2000;
    notes.placeholder="Nota interna…";notes.value=p.admin_notes||"";
    notes.setAttribute("aria-label","Notas internas de "+p.full_name);
    const save=document.createElement("button");save.type="button";save.className="small-button";save.textContent="Guardar nota";
    save.addEventListener("click",async()=>{
      const next=notes.value.trim(),previous=p.admin_notes||"";
      if(next===previous){notice.textContent="No hay cambios en la nota.";return;}
      save.disabled=true;
      const {error}=await db.from("participants").update({admin_notes:next||null}).eq("id",p.id);
      if(error){notice.textContent="No se pudo guardar la nota interna.";save.disabled=false;return;}
      p.admin_notes=next||null;notice.textContent="Nota interna guardada y registrada en el historial.";save.disabled=false;
    });
    notesCell.append(notes,save);tr.append(notesCell);

    const historyCell=document.createElement("td"),historyBtn=document.createElement("button");
    historyBtn.type="button";historyBtn.className="secondary small-button";historyBtn.textContent="Ver historial";
    historyBtn.addEventListener("click",()=>showHistory(p));
    historyCell.append(historyBtn);tr.append(historyCell);rows.append(tr);
  });
}
async function showHistory(p){
  const panel=document.querySelector("#historyPanel"),body=document.querySelector("#historyRows");
  panel.hidden=false;document.querySelector("#historyTitle").textContent="Historial · "+p.full_name;
  document.querySelector("#historyNotice").textContent="Cargando historial…";body.replaceChildren();
  const {data,error}=await db.from("audit_log").select("id,actor_id,action,details,created_at")
    .eq("entity_type","participant").eq("entity_id",p.id).order("created_at",{ascending:false}).limit(50);
  if(error){document.querySelector("#historyNotice").textContent="No se pudo consultar el historial. Ejecuta primero la actualización SQL.";return;}
  if(!data?.length){document.querySelector("#historyNotice").textContent="Este participante todavía no tiene cambios registrados.";return;}
  const ids=[...new Set(data.map(x=>x.actor_id).filter(Boolean))];
  let admins=[];
  if(ids.length){
    const result=await db.from("admins").select("user_id,display_name").in("user_id",ids);
    if(!result.error)admins=result.data||[];
  }
  const names=new Map(admins.map(a=>[a.user_id,a.display_name||"Administrador"]));
  data.forEach(entry=>{
    const tr=document.createElement("tr");
    cell(tr,new Date(entry.created_at).toLocaleString("es"));
    cell(tr,names.get(entry.actor_id)||"Administrador");
    cell(tr,entry.action==="participant_status_changed"?"Cambio de estado":"Actualización de nota interna");
    let detail="Nota interna actualizada";
    if(entry.action==="participant_status_changed"){
      const before=statusNames[entry.details?.before]||entry.details?.before||"—";
      const after=statusNames[entry.details?.after]||entry.details?.after||"—";
      detail=before+" → "+after;
    }
    cell(tr,detail);body.append(tr);
  });
  document.querySelector("#historyNotice").textContent=data.length+" movimiento(s) mostrado(s).";
}
document.querySelector("#search").addEventListener("input",render);
document.querySelector("#statusFilter").addEventListener("change",render);
document.querySelector("#refresh").addEventListener("click",refreshParticipants);
document.querySelector("#closeHistory").addEventListener("click",()=>{document.querySelector("#historyPanel").hidden=true;});
document.querySelector("#logout").addEventListener("click",async()=>{
  await db.auth.signOut();items=[];dash.hidden=true;login.hidden=false;
  document.querySelector("#password").value="";msg.textContent="Sesión cerrada.";
});
if(db)db.auth.getSession().then(({data})=>{if(data.session)load();});
