const KEY="dmc-ai-chat-v1",CHATS_KEY="dmc-ai-conversations-v1",form=document.getElementById("form"),input=document.getElementById("input"),messages=document.getElementById("messages"),welcome=document.getElementById("welcome"),send=document.getElementById("send");let chats=[],activeChatId=null,busy=false;
function makeId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function cleanText(text){return String(text).replace(/\*\*(.*?)\*\*/g,"$1").replace(/__(.*?)__/g,"$1").replace(/^\s{0,3}#{1,6}\s+/gm,"").replace(/`([^\`]+)`/g,"$1")}
function currentChat(){return chats.find(c=>c.id===activeChatId)}
function saveChats(){try{if(localStorage.getItem("dmc-ai-save-history")==="false"){localStorage.removeItem(CHATS_KEY);localStorage.removeItem(KEY)}else{localStorage.setItem(CHATS_KEY,JSON.stringify(chats));localStorage.removeItem(KEY)}}catch{}}
function save(){saveChats()}
function renderMessageText(container,text){const source=cleanText(text);const pattern=/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+)/gi;let last=0,match;while((match=pattern.exec(source))){container.append(document.createTextNode(source.slice(last,match.index)));const label=match[1],raw=match[2]||match[3];let urlText=raw,trailing="";while(/[.,!?;:，。！？）)\]]$/.test(urlText)){trailing=urlText.slice(-1)+trailing;urlText=urlText.slice(0,-1)}try{const url=new URL(urlText);if(url.protocol==="https:"||url.protocol==="http:"){const link=document.createElement("a");link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";link.textContent=label||urlText;link.referrerPolicy="no-referrer";container.append(link)}else container.append(document.createTextNode(raw))}catch{container.append(document.createTextNode(raw))}if(trailing)container.append(document.createTextNode(trailing));last=pattern.lastIndex}container.append(document.createTextNode(source.slice(last)))}
let assistantTypingQueue="",assistantTypingWorker=null,assistantTypingBubble=null;
function queueAssistantText(bubble,text){assistantTypingBubble=bubble;assistantTypingQueue+=text;if(!assistantTypingWorker){assistantTypingWorker=(async()=>{while(assistantTypingQueue.length){const count=assistantTypingQueue.length>120?5:3;const chunk=assistantTypingQueue.slice(0,count);assistantTypingQueue=assistantTypingQueue.slice(count);bubble.textContent+=chunk;const chatView=document.getElementById("chat");if(chatView)chatView.scrollTop=chatView.scrollHeight;await new Promise(resolve=>setTimeout(resolve,14));}assistantTypingWorker=null;})();}return assistantTypingWorker;}
function add(role,text,extra="",sources=[]){const row=document.createElement("div");row.className="message "+role+" "+extra;const avatar=document.createElement("div");avatar.className="avatar";avatar.textContent=role==="user"?"Du":"✦";const content=document.createElement("div");content.className="message-content";const bubble=document.createElement("div");bubble.className="bubble";renderMessageText(bubble,text);content.append(bubble);if(role==="assistant"&&Array.isArray(sources)&&sources.length){const section=document.createElement("section");section.className="source-list";const heading=document.createElement("div");heading.className="source-heading";heading.textContent="Quellen";section.append(heading);sources.slice(0,5).forEach((source,index)=>{try{const url=new URL(source.url);if(url.protocol!=="https:"&&url.protocol!=="http:")return;const link=document.createElement("a");link.className="source-item";link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";link.referrerPolicy="no-referrer";const number=document.createElement("span");number.className="source-number";number.textContent=String(index+1);const details=document.createElement("span");details.className="source-details";const title=document.createElement("strong");title.textContent=source.title||url.hostname;const domain=document.createElement("small");domain.textContent=source.domain||url.hostname;details.append(title,domain);link.append(number,details);section.append(link)}catch{}});if(section.querySelector(".source-item"))content.append(section)}row.append(avatar,content);messages.append(row);return row}
function render(){const chat=currentChat();const history=chat?chat.messages:[];messages.innerHTML="";welcome.classList.toggle("hidden",history.length>0);history.forEach(m=>add(m.role,m.content,"",m.sources||[]));renderChatList()}
function renderChatList(){const list=document.getElementById("chatList");list.innerHTML="";chats.slice().reverse().forEach(chat=>{const row=document.createElement("div");row.className="chat-list-row";const b=document.createElement("button");b.className="chat-list-item"+(chat.id===activeChatId?" active":"");b.type="button";b.title=chat.title;b.textContent=chat.title;b.addEventListener("click",()=>{if(busy)return;activeChatId=chat.id;render();document.getElementById("sidebar").classList.remove("open")});const del=document.createElement("button");del.className="chat-delete";del.type="button";del.textContent="×";del.title="Chat löschen";del.setAttribute("aria-label","Chat löschen: "+chat.title);del.addEventListener("click",e=>{e.stopPropagation();deleteChat(chat.id)});row.append(b,del);list.append(row)})}
function deleteChat(id){if(busy)return;const chat=chats.find(c=>c.id===id);if(!chat||!confirm("Möchtest du den Chat „"+chat.title+"“ wirklich löschen?"))return;chats=chats.filter(c=>c.id!==id);if(activeChatId===id){activeChatId=chats.length?chats[chats.length-1].id:null}if(!chats.length){const fresh={id:makeId(),title:"Neuer Chat",messages:[]};chats.push(fresh);activeChatId=fresh.id}save();render()}
function newChat(){if(busy)return;const chat={id:makeId(),title:"Neuer Chat",messages:[]};chats.push(chat);activeChatId=chat.id;save();render();input.value="";input.focus();document.getElementById("sidebar").classList.remove("open")}
async function sendMessage(text){text=text.trim();if(!text||busy)return;if(isRecording||isTranscribing){dictationStatus.textContent="Bitte beende zuerst die Aufnahme und warte, bis der erkannte Text eingefügt wurde.";return;}if(!currentChat())newChat();const chat=currentChat();chat.messages.push({role:"user",content:text});if(chat.title==="Neuer Chat")chat.title=text.replace(/\s+/g," ").slice(0,42)+(text.length>42?"…":"");save();render();input.value="";input.style.height="auto";const pending=add("assistant","D.M.C AI denkt nach …","typing");const bubble=pending.querySelector(".bubble");busy=true;send.disabled=true;try{const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:chat.messages.slice(-20),language:languageChoice.value})});if(!res.ok){let detail="Unbekannter Fehler";try{detail=(await res.json()).detail||detail}catch{}throw Error(detail)}let answer="",sources=[];if((res.headers.get("content-type")||"").includes("text/event-stream")){const reader=res.body.getReader(),decoder=new TextDecoder();let buffer="";const handleEvent=raw=>{let event="message",dataLines=[];for(const line of raw.split(/\r?\n/)){if(line.startsWith("event:"))event=line.slice(6).trim();else if(line.startsWith("data:"))dataLines.push(line.slice(5).trim())}if(!dataLines.length)return;let payload;try{payload=JSON.parse(dataLines.join("\n"))}catch{return}if(event==="meta"){sources=Array.isArray(payload.sources)?payload.sources:[]}else if(event==="token"&&typeof payload.text==="string"){answer+=payload.text;pending.classList.remove("typing");queueAssistantText(bubble,payload.text)}else if(event==="error"){throw Error(payload.detail||"Die KI-Antwort wurde unterbrochen.")}};while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const events=buffer.split(/\r?\n\r?\n/);buffer=events.pop()||"";for(const raw of events)handleEvent(raw)}if(buffer.trim())handleEvent(buffer);if(assistantTypingWorker)await assistantTypingWorker;if(!answer.trim())throw Error("Die KI hat keine Antwort geliefert.")}else{const data=await res.json();answer=String(data.answer||"");sources=Array.isArray(data.sources)?data.sources:[];pending.classList.remove("typing");await queueAssistantText(bubble,answer)}pending.remove();chat.messages.push({role:"assistant",content:answer,sources});save();render();const chatView=document.getElementById("chat");if(chatView)chatView.scrollTo({top:chatView.scrollHeight,behavior:"smooth"})}catch(e){pending.remove();const err=document.createElement("div");err.className="error";err.textContent="Fehler: "+e.message;messages.append(err)}finally{busy=false;send.disabled=false;input.focus()}}
try{const stored=JSON.parse(localStorage.getItem(CHATS_KEY)||"null");if(Array.isArray(stored))chats=stored.filter(c=>c&&typeof c.id==="string"&&Array.isArray(c.messages));else{const old=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(old)&&old.length){chats=[{id:makeId(),title:(old.find(m=>m.role==="user")?.content||"Neuer Chat").replace(/\s+/g," ").slice(0,42),messages:old}];}}}catch{}
if(!chats.length)chats=[{id:makeId(),title:"Neuer Chat",messages:[]}];activeChatId=chats[chats.length-1].id;
form.addEventListener("submit",e=>{e.preventDefault();sendMessage(input.value)});input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,180)+"px"});
/* Mehrsprachige Spracheingabe: Aufnahme manuell starten und stoppen, danach Sprache automatisch erkennen */
const dictateButton=document.getElementById("dictate"),dictationStatus=document.getElementById("dictationStatus");
const micIcon='<svg class="mic-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"></rect><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"></path></svg>';
const stopIcon='<svg class="mic-icon stop-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"></rect></svg>';
let mediaRecorder=null,recordingStream=null,recordingChunks=[],isRecording=false,isTranscribing=false,dictationBase="";
function showMicIdle(){
 dictateButton.classList.remove("recording");
 dictateButton.disabled=false;
 dictateButton.innerHTML=micIcon;
 dictateButton.setAttribute("aria-label","Diktieren");
 dictateButton.title="Mehrsprachiges Diktat starten";
}
function updateDictationInput(text){
 input.value=dictationBase+text;
 input.dispatchEvent(new Event("input",{bubbles:true}));
 input.focus();
 input.setSelectionRange(input.value.length,input.value.length);
}
function stopLiveDictation(){
 if(mediaRecorder&&mediaRecorder.state!=="inactive")mediaRecorder.stop();
}
async function transcribeRecording(blob){
 if(!blob||!blob.size){dictationStatus.textContent="Es wurde keine Audioaufnahme erstellt.";return;}
 if(blob.size>3200000){dictationStatus.textContent="Die Aufnahme war zu lang. Bitte sprich in kürzeren Abschnitten und versuche es erneut.";return;}
 isTranscribing=true;
 dictateButton.disabled=true;
 dictationStatus.textContent="Ich erkenne die Sprache und wandle deine Aufnahme in Text um …";
 try{
  const bytes=new Uint8Array(await blob.arrayBuffer());
  let binary="";
  for(let offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode(...bytes.subarray(offset,Math.min(offset+0x8000,bytes.length)));
  const audio=btoa(binary);
  const contentType=(blob.type||mediaRecorder?.mimeType||"audio/webm").split(";")[0].toLowerCase();
  const response=await fetch("/api/transcribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({audio,contentType})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.detail||"Die Aufnahme konnte nicht erkannt werden.");
  const transcript=String(data.text||"").trim();
  if(!transcript)throw new Error("Es wurde kein verständlicher Text erkannt.");
  updateDictationInput(transcript);
  dictationStatus.textContent="Sprache erkannt. Du kannst den Text jetzt bearbeiten und selbst senden.";
 }catch(error){
  dictationStatus.textContent="Fehler: "+(error.message||"Die Spracherkennung ist fehlgeschlagen.");
 }finally{
  isTranscribing=false;
  showMicIdle();
 }
}
async function startLiveDictation(){
 if(isRecording||isTranscribing||busy)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
  dictationStatus.textContent="Audioaufnahmen werden von diesem Browser nicht unterstützt. Bitte verwende einen aktuellen Browser.";
  return;
 }
 try{
  dictationBase=input.value.trim();
  if(dictationBase)dictationBase+=" ";
  recordingStream=await navigator.mediaDevices.getUserMedia({audio:true});
  recordingChunks=[];
  const mimeCandidates=["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg;codecs=opus"];
  const mimeType=mimeCandidates.find(type=>MediaRecorder.isTypeSupported?.(type));
  mediaRecorder=mimeType?new MediaRecorder(recordingStream,{mimeType}):new MediaRecorder(recordingStream);
  mediaRecorder.ondataavailable=event=>{if(event.data&&event.data.size)recordingChunks.push(event.data)};
  mediaRecorder.onerror=()=>{
   isRecording=false;
   recordingStream?.getTracks().forEach(track=>track.stop());
   recordingStream=null;
   showMicIdle();
   dictationStatus.textContent="Bei der Audioaufnahme ist ein Fehler aufgetreten. Bitte versuche es erneut.";
  };
  mediaRecorder.onstop=()=>{
   isRecording=false;
   recordingStream?.getTracks().forEach(track=>track.stop());
   recordingStream=null;
   const blob=new Blob(recordingChunks,{type:mediaRecorder?.mimeType||"audio/webm"});
   recordingChunks=[];
   showMicIdle();
   transcribeRecording(blob);
  };
  mediaRecorder.start(1000);
  isRecording=true;
  dictateButton.classList.add("recording");
  dictateButton.innerHTML=stopIcon;
  dictateButton.setAttribute("aria-label","Diktat beenden");
  dictateButton.title="Aufnahme beenden";
  dictationStatus.textContent="Ich höre zu … Sprich in deiner Sprache. Drücke erneut auf das Mikrofon, wenn du fertig bist.";
 }catch(error){
  recordingStream?.getTracks().forEach(track=>track.stop());
  recordingStream=null;
  isRecording=false;
  showMicIdle();
  dictationStatus.textContent=error.name==="NotAllowedError"?"Mikrofonzugriff wurde verweigert. Bitte erlaube ihn in den Browser-Einstellungen.":"Das Mikrofon konnte nicht gestartet werden. Bitte prüfe die Berechtigung und versuche es erneut.";
 }
}
dictateButton.addEventListener("click",()=>{
 if(isRecording)stopLiveDictation();
 else startLiveDictation();
});
document.getElementById("newChat").onclick=newChat;document.getElementById("menu").onclick=()=>document.getElementById("sidebar").classList.toggle("open");document.querySelectorAll("[data-prompt]").forEach(b=>b.onclick=()=>sendMessage(b.dataset.prompt));render();
const settingsBackdrop=document.getElementById("settingsBackdrop"),themeChoice=document.getElementById("themeChoice"),languageChoice=document.getElementById("languageChoice"),enterToSend=document.getElementById("enterToSend"),saveHistory=document.getElementById("saveHistory"),settingTitle=document.getElementById("settingsTitle"),tabNames={general:"Allgemein",data:"Datenschutz",about:"Über D.M.C AI"};
function applyTheme(value){const theme=value==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):value;document.body.dataset.theme=theme;try{localStorage.setItem("dmc-ai-theme",value)}catch{}}
try{themeChoice.value=localStorage.getItem("dmc-ai-theme")||"dark";languageChoice.value=localStorage.getItem("dmc-ai-language")||"auto";enterToSend.checked=localStorage.getItem("dmc-ai-enter-send")==="true";saveHistory.checked=localStorage.getItem("dmc-ai-save-history")!=="false";}catch{}
applyTheme(themeChoice.value);themeChoice.addEventListener("change",()=>applyTheme(themeChoice.value));languageChoice.addEventListener("change",()=>{try{localStorage.setItem("dmc-ai-language",languageChoice.value)}catch{}});enterToSend.addEventListener("change",()=>{try{localStorage.setItem("dmc-ai-enter-send",String(enterToSend.checked))}catch{}});
saveHistory.addEventListener("change",()=>{try{localStorage.setItem("dmc-ai-save-history",String(saveHistory.checked));if(!saveHistory.checked){localStorage.removeItem(CHATS_KEY);localStorage.removeItem(KEY)}else saveChats()}catch{}});
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&enterToSend.checked){e.preventDefault();form.requestSubmit()}});
let settingsPageSwitching=false;document.querySelectorAll(".settings-tab").forEach(tab=>tab.addEventListener("click",()=>{const pages=[...document.querySelectorAll(".settings-page")],next=pages.find(p=>p.dataset.page===tab.dataset.tab),current=pages.find(p=>!p.classList.contains("hidden"));document.querySelectorAll(".settings-tab").forEach(t=>t.classList.toggle("active",t===tab));settingTitle.textContent=tabNames[tab.dataset.tab];if(!next||next===current||settingsPageSwitching)return;settingsPageSwitching=true;if(current){current.classList.add("settings-page-leaving");current.addEventListener("animationend",()=>{current.classList.add("hidden");current.classList.remove("settings-page-leaving");next.classList.remove("hidden");next.classList.add("settings-page-entering");next.addEventListener("animationend",()=>{next.classList.remove("settings-page-entering");settingsPageSwitching=false},{once:true})},{once:true})}else{next.classList.remove("hidden");next.classList.add("settings-page-entering");next.addEventListener("animationend",()=>{next.classList.remove("settings-page-entering");settingsPageSwitching=false},{once:true})}}));
document.getElementById("openSettings").addEventListener("click",()=>{settingsBackdrop.classList.remove("hidden");document.getElementById("sidebar").classList.remove("open")});document.getElementById("closeSettings").addEventListener("click",()=>settingsBackdrop.classList.add("hidden"));settingsBackdrop.addEventListener("click",e=>{if(e.target===settingsBackdrop)settingsBackdrop.classList.add("hidden")});document.addEventListener("keydown",e=>{if(e.key==="Escape")settingsBackdrop.classList.add("hidden")});
const feedbackForm=document.getElementById("feedbackForm");
feedbackForm.addEventListener("submit",async e=>{
 e.preventDefault();
 const button=document.getElementById("feedbackSubmit"),status=document.getElementById("feedbackStatus"),message=document.getElementById("feedbackMessage");
 button.disabled=true;status.textContent="Feedback wird gesendet …";status.className="feedback-status";
 try{
  const response=await fetch("/api/feedback",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({category:document.getElementById("feedbackCategory").value,message:message.value.trim()})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.detail||"Feedback konnte nicht gesendet werden.");
  feedbackForm.reset();status.textContent="Vielen Dank! Dein Feedback wurde gesendet.";status.classList.add("success");
 }catch(error){status.textContent=error.message||"Feedback konnte nicht gesendet werden. Bitte versuche es erneut.";status.classList.add("failure")}
 finally{button.disabled=false}
});
document.getElementById("deleteMemory").addEventListener("click",async()=>{if(!authUser||!confirm("Möchtest du alle automatischen Erinnerungen für dein Konto löschen?"))return;const button=document.getElementById("deleteMemory");button.disabled=true;try{const r=await fetch("/api/memory",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:"{}"});if(!r.ok)throw Error("Löschen fehlgeschlagen.");await refreshMemoryStatus()}catch{document.getElementById("memoryStatus").textContent="Die Erinnerungen konnten nicht gelöscht werden. Bitte erneut versuchen."}finally{button.disabled=false}});
document.getElementById("deleteHistory").addEventListener("click",()=>{if(confirm("Möchtest du wirklich alle gespeicherten Chats auf diesem Gerät löschen?")){chats=[];newChat();settingsBackdrop.classList.add("hidden")}});
saveChats();

/* Konto-Anmeldung */
let authMode="login",authUser=null,offlineLastUser=null,lastLoginEmail="";try{offlineLastUser=localStorage.getItem("dmc-ai-last-user")||null;lastLoginEmail=localStorage.getItem("dmc-ai-last-email")||""}catch{}
const authBackdrop=document.getElementById("authBackdrop"),authForm=document.getElementById("authForm"),authEmail=document.getElementById("authEmail"),authPassword=document.getElementById("authPassword"),authError=document.getElementById("authError"),authSubmit=document.getElementById("authSubmit"),accountButton=document.getElementById("accountButton");
function showAuth(mode="login"){authMode=mode;authError.textContent="";if(mode==="login"&&!authEmail.value&&lastLoginEmail)authEmail.value=lastLoginEmail;document.getElementById("authUsernameLabel").classList.toggle("hidden",mode!=="register");document.getElementById("authUsername").classList.toggle("hidden",mode!=="register");document.getElementById("authUsername").required=mode==="register";document.getElementById("authTitle").textContent=mode==="login"?"Bei D.M.C AI anmelden":"Konto erstellen";document.getElementById("authSubtitle").textContent=mode==="login"?"Melde dich mit deinem Konto an.":"Erstelle dein persönliches D.M.C-AI-Konto.";authSubmit.textContent=mode==="login"?"Anmelden":"Konto erstellen";authPassword.autocomplete=mode==="login"?"current-password":"new-password";document.getElementById("authSwitchText").textContent=mode==="login"?"Noch kein Konto?":"Du hast bereits ein Konto?";document.getElementById("authSwitch").textContent=mode==="login"?"Konto erstellen":"Anmelden";authBackdrop.classList.remove("hidden");authEmail.focus()}
function hideAuth(){authBackdrop.classList.add("hidden")}
document.getElementById("googleAuthButton").addEventListener("click",()=>{window.location.href="/api/auth/google"});
const authErrorCode=new URLSearchParams(location.search).get("auth_error");
if(authErrorCode){showAuth("login");authError.textContent=authErrorCode==="google_state"?"Die Google-Anmeldung ist abgelaufen. Bitte erneut versuchen.":"Die Google-Anmeldung konnte nicht abgeschlossen werden. Bitte erneut versuchen.";history.replaceState({}, "", location.pathname);}
function updateAccountButton(){const accountName=authUser?(authUser.username||authUser.email):offlineLastUser;accountButton.textContent=authUser?"Konto: "+accountName:(!navigator.onLine&&offlineLastUser?"Offline: "+offlineLastUser:"Anmelden");accountButton.title=authUser?"Angemeldet als "+accountName:(!navigator.onLine&&offlineLastUser?"Zuletzt angemeldet als "+offlineLastUser+"; offline kann die Sitzung nicht überprüft werden.":"Anmelden");const status=document.getElementById("settingsAccountStatus"),email=document.getElementById("settingsAccountEmail"),profile=document.getElementById("profileForm");if(status&&email&&profile){status.textContent=authUser?"Angemeldet als "+(authUser.username||""):"Nicht angemeldet";email.textContent=authUser?authUser.email:"Melde dich an, um deinen Benutzernamen zu verwalten.";profile.classList.toggle("hidden",!authUser);if(authUser)document.getElementById("profileUsername").value=authUser.username||""}}
async function refreshMemoryStatus(){const status=document.getElementById("memoryStatus"),preview=document.getElementById("memoryPreview"),clear=document.getElementById("deleteMemory");if(!authUser){status.textContent="Melde dich an, damit D.M.C AI wichtige, langfristig hilfreiche Informationen aus deinen Chats konto-gebunden speichern kann.";preview.classList.add("hidden");clear.disabled=true;return}try{const r=await fetch("/api/memory",{credentials:"same-origin"});if(!r.ok)throw Error("nicht verfügbar");const d=await r.json();status.textContent="Automatische Erinnerungen sind für dein Konto aktiv.";clear.disabled=false;if(d.memory){preview.textContent=d.memory;preview.classList.remove("hidden")}else{preview.textContent="Noch keine Erinnerungen gespeichert.";preview.classList.remove("hidden")}}catch{status.textContent="Erinnerungen konnten gerade nicht geladen werden.";clear.disabled=true}}
async function checkAuth(){try{const r=await fetch("/api/auth/me",{credentials:"same-origin",cache:"no-store"});if(!r.ok)throw Error("Sitzung konnte nicht geprüft werden");const d=await r.json();authUser=d.authenticated?d.user:null;if(authUser){offlineLastUser=authUser.username||authUser.email;lastLoginEmail=authUser.email||lastLoginEmail;try{localStorage.setItem("dmc-ai-last-user",offlineLastUser);if(lastLoginEmail)localStorage.setItem("dmc-ai-last-email",lastLoginEmail)}catch{}}updateAccountButton();refreshMemoryStatus()}catch{authUser=null;updateAccountButton();const status=document.getElementById("memoryStatus");if(status)status.textContent=offlineLastUser?"Du bist offline. Zuletzt angemeldet als "+offlineLastUser+". Deine Sitzung wird geprüft, sobald du wieder online bist.":"Keine Internetverbindung. Melde dich an, sobald du wieder online bist.";document.getElementById("deleteMemory").disabled=true}}
accountButton.addEventListener("click",async()=>{if(authUser){if(!confirm("Möchtest du dich abmelden?"))return;try{await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:"{}"});authUser=null;updateAccountButton();refreshMemoryStatus()}catch{alert("Abmelden gerade nicht möglich.")}}else showAuth("login")});
const logoutThisDeviceButton=document.getElementById("logoutThisDevice");
 function updateLogoutThisDeviceButton(){if(logoutThisDeviceButton)logoutThisDeviceButton.disabled=!authUser}
 logoutThisDeviceButton?.addEventListener("click",async()=>{if(!authUser||!confirm("Möchtest du dich auf diesem Gerät abmelden?"))return;logoutThisDeviceButton.disabled=true;logoutThisDeviceButton.textContent="Meldet ab …";try{const r=await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:"{}"});if(!r.ok)throw Error("Abmelden fehlgeschlagen.");authUser=null;updateAccountButton();refreshMemoryStatus();hideAuth()}catch(error){alert(error.message);updateLogoutThisDeviceButton()}finally{logoutThisDeviceButton.textContent="Abmelden";updateLogoutThisDeviceButton()}});
 const logoutAllButton=document.getElementById("logoutAllSessions");
function updateLogoutAllButton(){if(logoutAllButton)logoutAllButton.disabled=!authUser;updateLogoutThisDeviceButton()}
logoutAllButton?.addEventListener("click",async()=>{if(!authUser||!confirm("Möchtest du wirklich alle aktiven Anmeldungen auf sämtlichen Geräten beenden? Du musst dich danach erneut anmelden."))return;logoutAllButton.disabled=true;logoutAllButton.textContent="Meldet Geräte ab …";try{const r=await fetch("/api/auth/logout-all",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:"{}"});const d=await r.json();if(!r.ok)throw Error(d.detail||"Abmelden fehlgeschlagen.");authUser=null;updateAccountButton();refreshMemoryStatus();hideAuth();alert("Alle aktiven Sitzungen wurden beendet. Du kannst dich jetzt erneut anmelden.")}catch(error){alert(error.message);updateLogoutAllButton()}finally{logoutAllButton.textContent="Alle Geräte abmelden";updateLogoutAllButton()}});
const originalUpdateAccountButton=updateAccountButton;
updateAccountButton=function(){originalUpdateAccountButton();updateLogoutAllButton()};
document.getElementById("authClose").addEventListener("click",hideAuth);
authBackdrop.addEventListener("click",e=>{if(e.target===authBackdrop)hideAuth()});
document.getElementById("authSwitch").addEventListener("click",()=>showAuth(authMode==="login"?"register":"login"));
authForm.addEventListener("submit",async e=>{e.preventDefault();authError.textContent="";authSubmit.disabled=true;authSubmit.textContent="Einen Moment …";try{const r=await fetch("/api/auth/"+(authMode==="login"?"login":"register"),{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:authEmail.value,password:authPassword.value,...(authMode==="register"?{username:document.getElementById("authUsername").value}:{})})});const d=await r.json();if(!r.ok)throw Error(d.detail||"Anmeldung fehlgeschlagen.");authUser=d.user;offlineLastUser=authUser.username||authUser.email;lastLoginEmail=authUser.email||lastLoginEmail;try{localStorage.setItem("dmc-ai-last-user",offlineLastUser);if(lastLoginEmail)localStorage.setItem("dmc-ai-last-email",lastLoginEmail)}catch{}updateAccountButton();refreshMemoryStatus();authPassword.value="";hideAuth()}catch(err){authError.textContent=err.message}finally{authSubmit.disabled=false;authSubmit.textContent=authMode==="login"?"Anmelden":"Konto erstellen"}});
document.getElementById("profileForm").addEventListener("submit",async e=>{e.preventDefault();const button=document.getElementById("profileSave"),message=document.getElementById("profileMessage");message.textContent="";button.disabled=true;button.textContent="Speichert …";try{const r=await fetch("/api/auth/profile",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:document.getElementById("profileUsername").value})});const d=await r.json();if(!r.ok)throw Error(d.detail||"Speichern fehlgeschlagen.");authUser=d.user;offlineLastUser=authUser.username||authUser.email;try{localStorage.setItem("dmc-ai-last-user",offlineLastUser)}catch{}updateAccountButton();message.textContent="Benutzername wurde gespeichert und für die nächste Anmeldung gemerkt."}catch(err){message.textContent=err.message}finally{button.disabled=false;button.textContent="Benutzername speichern"}});
checkAuth();window.addEventListener("online",checkAuth);window.addEventListener("offline",()=>{authUser=null;updateAccountButton();const status=document.getElementById("memoryStatus");if(status)status.textContent=offlineLastUser?"Du bist offline. Zuletzt angemeldet als "+offlineLastUser+". Deine Sitzung wird geprüft, sobald du wieder online bist.":"Keine Internetverbindung.";document.getElementById("deleteMemory").disabled=true});
