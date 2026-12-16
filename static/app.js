const KEY="dmc-ai-chat-v1",form=document.getElementById("form"),input=document.getElementById("input"),messages=document.getElementById("messages"),welcome=document.getElementById("welcome"),send=document.getElementById("send");let history=[];let busy=false;
try{const saved=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(saved))history=saved.filter(m=>["user","assistant"].includes(m.role)&&typeof m.content==="string")}catch{}
function cleanText(text){
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/`([^`]+)`/g, "$1");
}
function save(){try{if(localStorage.getItem("dmc-ai-save-history")==="false")localStorage.removeItem(KEY);else localStorage.setItem(KEY,JSON.stringify(history.slice(-60)))}catch{}}
function add(role,text,extra=""){const row=document.createElement("div");row.className="message "+role+" "+extra;const avatar=document.createElement("div");avatar.className="avatar";avatar.textContent=role==="user"?"Du":"✦";const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=cleanText(text);row.append(avatar,bubble);messages.append(row);return row}
function render(){messages.innerHTML="";welcome.classList.toggle("hidden",history.length>0);history.forEach(m=>add(m.role,m.content));}
async function sendMessage(text){text=text.trim();if(!text||busy)return;history.push({role:"user",content:text});save();render();input.value="";input.style.height="auto";const pending=add("assistant","D.M.C AI denkt nach …","typing");busy=true;send.disabled=true;try{const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-20)})});const data=await res.json();if(!res.ok)throw Error(data.detail||"Unbekannter Fehler");pending.remove();history.push({role:"assistant",content:data.answer});save();render()}catch(e){pending.remove();const err=document.createElement("div");err.className="error";err.textContent="Fehler: "+e.message;messages.append(err)}finally{busy=false;send.disabled=false;input.focus()}}
form.addEventListener("submit",e=>{e.preventDefault();sendMessage(input.value)});input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,180)+"px"});document.getElementById("newChat").onclick=()=>{history=[];save();render();input.focus();document.getElementById("sidebar").classList.remove("open")};document.getElementById("clear").onclick=()=>{if(confirm("Diesen Chatverlauf auf diesem Gerät löschen?")){history=[];save();render()}};document.getElementById("menu").onclick=()=>document.getElementById("sidebar").classList.toggle("open");document.querySelectorAll("[data-prompt]").forEach(b=>b.onclick=()=>sendMessage(b.dataset.prompt));render();



const settingsBackdrop=document.getElementById("settingsBackdrop");
const themeChoice=document.getElementById("themeChoice");
const enterToSend=document.getElementById("enterToSend");
const saveHistory=document.getElementById("saveHistory");
const settingTitle=document.getElementById("settingsTitle");
const tabNames={general:"Allgemein",data:"Datenkontrolle",about:"Über D.M.C AI"};
function applyTheme(value){const theme=value==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):value;document.body.dataset.theme=theme;try{localStorage.setItem("dmc-ai-theme",value)}catch{}}
try{themeChoice.value=localStorage.getItem("dmc-ai-theme")||"dark";enterToSend.checked=localStorage.getItem("dmc-ai-enter-send")==="true";saveHistory.checked=localStorage.getItem("dmc-ai-save-history")!=="false";if(!saveHistory.checked)history=[];}catch{}
applyTheme(themeChoice.value);
themeChoice.addEventListener("change",()=>applyTheme(themeChoice.value));
enterToSend.addEventListener("change",()=>{try{localStorage.setItem("dmc-ai-enter-send",String(enterToSend.checked))}catch{}});
saveHistory.addEventListener("change",()=>{try{localStorage.setItem("dmc-ai-save-history",String(saveHistory.checked));if(!saveHistory.checked)localStorage.removeItem(KEY);else save()}catch{}});
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&enterToSend.checked){e.preventDefault();form.requestSubmit()}});
document.querySelectorAll(".settings-tab").forEach(tab=>tab.addEventListener("click",()=>{document.querySelectorAll(".settings-tab").forEach(t=>t.classList.toggle("active",t===tab));document.querySelectorAll(".settings-page").forEach(p=>p.classList.toggle("hidden",p.dataset.page!==tab.dataset.tab));settingTitle.textContent=tabNames[tab.dataset.tab]}));
document.getElementById("openSettings").addEventListener("click",()=>{settingsBackdrop.classList.remove("hidden");document.getElementById("sidebar").classList.remove("open")});
document.getElementById("closeSettings").addEventListener("click",()=>settingsBackdrop.classList.add("hidden"));
settingsBackdrop.addEventListener("click",e=>{if(e.target===settingsBackdrop)settingsBackdrop.classList.add("hidden")});
document.addEventListener("keydown",e=>{if(e.key==="Escape")settingsBackdrop.classList.add("hidden")});
document.getElementById("deleteHistory").addEventListener("click",()=>{if(confirm("Möchtest du wirklich alle gespeicherten Chats auf diesem Gerät löschen?")){history=[];save();render();settingsBackdrop.classList.add("hidden")}});

render();
