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


/* Offline-Spiel: eigenstaendiger Pixel-Car-Runner */
(()=>{
 const layer=document.createElement("section");
 layer.id="offlineGameScreen";
 layer.className="offline-screen hidden";
 layer.setAttribute("role","dialog");
 layer.setAttribute("aria-modal","true");
 layer.setAttribute("aria-labelledby","offlineTitle");
 layer.innerHTML='<div class="offline-card"><div class="offline-status"><span class="offline-dot"></span> OFFLINE-MODUS</div><h1 id="offlineTitle">Du bist offline</h1><p class="offline-lead">Keine Internetverbindung. Spiele eine Runde, bis du wieder online bist.</p><div class="offline-game-intro" id="offlineIntro"><div class="pixel-car-preview" aria-hidden="true">▰</div><h2>Pixel-Car-Runner</h2><p>Weiche dem Verkehr aus und sammle Punkte. Steuere dein Auto mit ← → oder den Tasten unten.</p><button type="button" class="offline-primary" id="offlineStart">Spiel starten</button></div><div class="offline-game-play hidden" id="offlinePlay"><div class="offline-score">PUNKTE <strong id="offlineScore">0</strong><span id="offlineBest">BEST: 0</span></div><canvas id="offlineCanvas" width="720" height="360" aria-label="Pixel-Car-Runner Spielbereich"></canvas><div class="offline-controls"><button type="button" id="offlineLeft" aria-label="Nach links">←</button><button type="button" id="offlineRight" aria-label="Nach rechts">→</button></div><p class="offline-hint" id="offlineHint">Mit ← → oder den Schaltflächen die Spur wechseln.</p><button type="button" class="offline-primary hidden" id="offlineRestart">Nochmal spielen</button></div><button type="button" class="offline-back" id="offlineBack">Zurück zum Chat</button></div>';
 document.body.append(layer);
 const intro=layer.querySelector("#offlineIntro"),play=layer.querySelector("#offlinePlay"),canvas=layer.querySelector("#offlineCanvas"),ctx=canvas.getContext("2d"),scoreNode=layer.querySelector("#offlineScore"),bestNode=layer.querySelector("#offlineBest"),hint=layer.querySelector("#offlineHint"),restart=layer.querySelector("#offlineRestart");
 let running=false,frame=0,score=0,best=0,lane=1,traffic=[],lastSpawn=0,lastTime=0,raf=0;
 try{best=Number(localStorage.getItem("dmc-pixel-car-best")||0)}catch{}
 bestNode.textContent="BEST: "+best;
 const lanes=[210,360,510];
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 function drawCar(x,y,color,player=false){
  // Eigene, blockige Pixel-Auto-Grafik
  rect(x-25,y+4,50,24,"#10141b");rect(x-21,y,42,30,color);
  rect(x-15,y-7,30,12,player?"#b9e8ff":"#c5d3df");
  rect(x-11,y-5,22,8,"#263d55");
  rect(x-29,y+9,7,13,"#171b22");rect(x+22,y+9,7,13,"#171b22");
  rect(x-18,y+25,10,5,"#f8e9a6");rect(x+8,y+25,10,5,"#f8e9a6");
  rect(x-17,y-2,7,4,"#fff");rect(x+10,y-2,7,4,"#fff");
  if(player){rect(x-5,y+17,10,3,"#dff6ff")}
  else{rect(x-7,y+24,14,4,"#f4a09a")}
 }
 function draw(){
  rect(0,0,720,360,"#101b2a");rect(0,0,720,115,"#172b3b");
  rect(55,0,610,360,"#303a43");rect(65,0,590,360,"#39444d");
  rect(55,0,10,360,"#e4d7a2");rect(655,0,10,360,"#e4d7a2");
  for(let y=-30+(frame%48);y<390;y+=48){rect(258,y,6,25,"#d8dce0");rect(456,y,6,25,"#d8dce0")}
  traffic.forEach(car=>drawCar(lanes[car.lane],car.y,car.color,false));
  drawCar(lanes[lane],278,"#48c7a2",true);
  rect(0,0,720,5,"#91a7b5");
 }
 function finish(){
  running=false;cancelAnimationFrame(raf);restart.classList.remove("hidden");hint.textContent="Zusammenstoß! Dein Punktestand: "+score+". Versuch es noch einmal.";
  if(score>best){best=score;bestNode.textContent="BEST: "+best;try{localStorage.setItem("dmc-pixel-car-best",String(best))}catch{}}
 }
 function tick(time){
  if(!running)return;
  const dt=Math.min((time-lastTime)/16.67||1,2.2);lastTime=time;frame+=dt;
  const speed=3.1+Math.min(score/35,4);
  if(time-lastSpawn>Math.max(470,1050-score*5)){traffic.push({lane:Math.floor(Math.random()*3),y:-45,color:["#e5a84c","#7e9fe8","#d77e91","#b4c36b"][Math.floor(Math.random()*4)]});lastSpawn=time}
  traffic.forEach(car=>car.y+=speed*dt);
  traffic=traffic.filter(car=>car.y<410);
  for(const car of traffic){if(car.lane===lane&&car.y>245&&car.y<316){finish();draw();return}}
  score+=Math.max(1,Math.floor(dt));scoreNode.textContent=String(score);
  draw();raf=requestAnimationFrame(tick);
 }
 function start(){
  intro.classList.add("hidden");play.classList.remove("hidden");restart.classList.add("hidden");hint.textContent="Mit ← → oder den Schaltflächen die Spur wechseln.";
  score=0;lane=1;traffic=[];frame=0;lastSpawn=performance.now();lastTime=lastSpawn;scoreNode.textContent="0";running=true;draw();raf=requestAnimationFrame(tick);
 }
 function move(direction){if(running)lane=Math.max(0,Math.min(2,lane+direction))}
 layer.querySelector("#offlineStart").addEventListener("click",start);
 restart.addEventListener("click",start);
 layer.querySelector("#offlineLeft").addEventListener("click",()=>move(-1));
 layer.querySelector("#offlineRight").addEventListener("click",()=>move(1));
 window.addEventListener("keydown",event=>{if(layer.classList.contains("hidden"))return;if(event.key==="ArrowLeft"||event.key==="a"){event.preventDefault();move(-1)}if(event.key==="ArrowRight"||event.key==="d"){event.preventDefault();move(1)}});
 layer.querySelector("#offlineBack").addEventListener("click",()=>{running=false;cancelAnimationFrame(raf);layer.classList.add("hidden")});
 function show(){layer.classList.remove("hidden");intro.classList.remove("hidden");play.classList.add("hidden");running=false;cancelAnimationFrame(raf)}
 function hide(){layer.classList.add("hidden");running=false;cancelAnimationFrame(raf)}
 window.addEventListener("offline",show);
 window.addEventListener("online",hide);
 if(!navigator.onLine)show();
})();
