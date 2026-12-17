const cfg=window.GANA_PLATA_CONFIG;
const login=document.querySelector("#login");
const dash=document.querySelector("#dashboard");
const msg=document.querySelector("#loginMessage");
const rows=document.querySelector("#rows");
const notice=document.querySelector("#notice");
let db=null,items=[],mfaFactorId=null,pendingFactorId=null,mfaMode="login";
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
  // Prueba real de RLS con la sesión recién autenticada (AAL1), antes del desafío TOTP.
  const {data:{user:probeUser}}=await db.auth.getUser();
  let aal1Probe="inconclusive";
  if(probeUser){
    const {data:probeAdmin,error:probeError}=await db.from("admins")
      .select("active").eq("user_id",probeUser.id).maybeSingle();
    if(!probeError && !probeAdmin) aal1Probe="blocked";
    else if(!probeError && probeAdmin?.active) aal1Probe="allowed";
  }
  await beginMfa();
  if(aal1Probe==="blocked"){
    document.querySelector("#mfaMessage").textContent += " Prueba de seguridad AAL1 superada: Supabase no entregó la fila administrativa antes del código MFA.";
  }else if(aal1Probe==="allowed"){
    document.querySelector("#mfaMessage").textContent += " ATENCIÓN: la consulta administrativa devolvió datos antes del MFA. No continúes con registros reales; hay que revisar las políticas.";
  }else{
    document.querySelector("#mfaMessage").textContent += " La prueba AAL1 no fue concluyente; revisaremos el resultado técnico.";
  }
});

function showMfa(message){
  login.hidden=true;dash.hidden=true;
  const panel=document.querySelector("#mfaPanel");
  panel.hidden=false;
  document.querySelector("#mfaMessage").textContent=message;
  document.querySelector("#mfaError").textContent="";
}
async function beginMfa(){
  const panel=document.querySelector("#mfaPanel");
  panel.hidden=true;
  const {data:{user},error:userError}=await db.auth.getUser();
  if(userError||!user){login.hidden=false;dash.hidden=true;msg.textContent="La sesión no está disponible. Inicia sesión nuevamente.";return;}
  const {data,error}=await db.auth.mfa.listFactors();
  if(error){showMfa("No se pudo comprobar la autenticación adicional. Inténtalo nuevamente.");document.querySelector("#mfaError").textContent=error.message;return;}
  const verified=(data?.totp||[]).find(f=>f.status==="verified");
  const pending=(data?.totp||[]).find(f=>f.status!=="verified");
  if(verified){
    mfaFactorId=verified.id;
    const {data:aal,error:aalError}=await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if(aalError){showMfa("No se pudo comprobar el nivel de seguridad.");document.querySelector("#mfaError").textContent=aalError.message;return;}
    if(aal?.currentLevel==="aal2"){await load();return;}
    showMfa("Abre tu aplicación autenticadora e introduce el código de seis dígitos para confirmar tu identidad.");
    mfaMode="login";document.querySelector("#mfaEnroll").hidden=true;
    document.querySelector("#mfaVerify").hidden=false;
    document.querySelector("#mfaCodeLogin").value="";
    return;
  }
  if(pending){
    pendingFactorId=pending.id;
    showMfa("Hay una configuración pendiente. Como el QR anterior no se mostró correctamente, puedes reiniciar únicamente esa configuración y generar uno nuevo.");
    document.querySelector("#mfaEnroll").hidden=true;
    document.querySelector("#mfaVerify").hidden=true;
    document.querySelector("#mfaPending").hidden=false;
    return;
  }
  pendingFactorId=null;
  document.querySelector("#mfaPending").hidden=true;
  await startMfaEnrollment();
}
async function startMfaEnrollment(){
  showMfa("Vamos a proteger tu cuenta. Instala Google Authenticator o una aplicación TOTP equivalente y escanea el QR que aparecerá aquí.");
  mfaMode="enroll";document.querySelector("#mfaEnroll").hidden=false;
  document.querySelector("#mfaVerify").hidden=true;
  document.querySelector("#mfaQr").hidden=true;
  document.querySelector("#mfaSecret").textContent="";
  const {data,error}=await db.auth.mfa.enroll({factorType:"totp",friendlyName:"GANA PLATA administrador"});
  if(error){document.querySelector("#mfaError").textContent="No se pudo iniciar la configuración: "+error.message;return;}
  mfaFactorId=data.id;
  document.querySelector("#mfaQr").src=data.totp.qr_code;
  document.querySelector("#mfaQr").hidden=false;
  document.querySelector("#mfaSecret").textContent=data.totp.secret;
}
async function verifyMfa(){
  const code=document.querySelector(mfaMode==="enroll"?"#mfaCodeEnroll":"#mfaCodeLogin").value.trim();
  if(!/^\d{6}$/.test(code)){document.querySelector("#mfaError").textContent="Escribe los seis dígitos de tu aplicación.";return;}
  const button=document.querySelector(mfaMode==="enroll"?"#mfaEnrollVerifyButton":"#mfaVerifyLoginButton");
  button.disabled=true;document.querySelector("#mfaError").textContent="Verificando código…";
  const {error}=await db.auth.mfa.challengeAndVerify({factorId:mfaFactorId,code});
  button.disabled=false;
  if(error){document.querySelector("#mfaError").textContent="Código no válido o vencido. Espera el siguiente código e inténtalo otra vez.";return;}
  document.querySelector("#mfaError").textContent="Verificación correcta. Abriendo el panel…";
  await load();
}
document.querySelector("#mfaVerifyLoginButton").addEventListener("click",verifyMfa);
document.querySelector("#mfaEnrollVerifyButton").addEventListener("click",verifyMfa);
document.querySelector("#mfaResetPendingButton").addEventListener("click",async()=>{
  if(!pendingFactorId)return;
  const button=document.querySelector("#mfaResetPendingButton");
  button.disabled=true;document.querySelector("#mfaError").textContent="Reiniciando configuración pendiente…";
  const {error}=await db.auth.mfa.unenroll({factorId:pendingFactorId});
  if(error){document.querySelector("#mfaError").textContent="No se pudo reiniciar: "+error.message;button.disabled=false;return;}
  pendingFactorId=null;button.disabled=false;
  document.querySelector("#mfaPending").hidden=true;
  await startMfaEnrollment();
});
document.querySelector("#mfaCodeLogin").addEventListener("keydown",e=>{if(e.key==="Enter")verifyMfa();});
document.querySelector("#mfaCodeEnroll").addEventListener("keydown",e=>{if(e.key==="Enter")verifyMfa();});

async function load(){
  notice.textContent="Comprobando permisos…";
  const {data:{user},error:userError}=await db.auth.getUser();
  if(userError||!user){notice.textContent="La sesión no está disponible. Inicia sesión nuevamente.";return;}
  const {data:admin,error:adminError}=await db.from("admins").select("active").eq("user_id",user.id).maybeSingle();
  if(adminError||!admin?.active){
    await db.auth.signOut();dash.hidden=true;login.hidden=false;
    msg.textContent="Esta cuenta no tiene permisos administrativos activos.";return;
  }
  document.querySelector("#mfaPanel").hidden=true;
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

    const historyCell=document.createElement("div"),historyBtn=document.createElement("button");
    historyCell.className="actions";
    historyBtn.type="button";historyBtn.className="secondary small-button";historyBtn.textContent="Ver historial";
    historyBtn.addEventListener("click",()=>showHistory(p));
    historyCell.append(historyBtn);
    const deleteBtn=document.createElement("button");
    deleteBtn.type="button";deleteBtn.className="small-button danger-button";
    deleteBtn.textContent="Eliminar";
    deleteBtn.setAttribute("aria-label","Eliminar participante "+p.full_name);
    deleteBtn.addEventListener("click",async()=>{
      const first=window.confirm("Vas a eliminar este registro de forma permanente. Sus consentimientos asociados también se eliminarán. El historial conservará el identificador interno de la operación. ¿Deseas continuar?");
      if(!first)return;
      const confirmation=window.prompt('Para confirmar, escribe exactamente ELIMINAR:');
      if(confirmation!=="ELIMINAR"){notice.textContent="Eliminación cancelada: la confirmación no coincide.";return;}
      deleteBtn.disabled=true;notice.textContent="Comprobando permisos y eliminando registro…";
      const {data,error}=await db.rpc("admin_delete_participant",{
        p_participant_id:p.id,
        p_confirmation:confirmation
      });
      deleteBtn.disabled=false;
      if(error||data!==true){
        notice.textContent=error?.message?.includes("MFA")
          ?"No se pudo eliminar: vuelve a verificar tu código MFA e inténtalo de nuevo."
          :"No se pudo eliminar el registro. No se actualizará la lista; revisa permisos e historial.";
        return;
      }
      items=items.filter(item=>item.id!==p.id);
      updateStats();render();
      const historyPanel=document.querySelector("#historyPanel");
      if(!historyPanel.hidden&&document.querySelector("#historyTitle").textContent==="Historial · "+p.full_name){
        historyPanel.hidden=true;
      }
      notice.textContent="Registro eliminado. La operación quedó anotada en el historial.";
    });
    historyCell.append(historyBtn,deleteBtn);notesCell.append(historyCell);rows.append(tr);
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
    const actionNames={participant_status_changed:"Cambio de estado",participant_notes_updated:"Actualización de nota interna",participant_deleted:"Participante eliminado"};
    cell(tr,actionNames[entry.action]||"Actividad administrativa");
    let detail="Actividad registrada";
    if(entry.action==="participant_status_changed"){
      const before=statusNames[entry.details?.before]||entry.details?.before||"—";
      const after=statusNames[entry.details?.after]||entry.details?.after||"—";
      detail=before+" → "+after;
    }else if(entry.action==="participant_notes_updated"){
      detail="Nota interna actualizada";
    }else if(entry.action==="participant_deleted"){
      detail="Registro eliminado; el identificador interno se conserva para auditoría.";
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
if(db)db.auth.getSession().then(({data})=>{if(data.session)beginMfa();});
