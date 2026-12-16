const KEY="dmc-ai-chat-v1",form=document.getElementById("form"),input=document.getElementById("input"),messages=document.getElementById("messages"),welcome=document.getElementById("welcome"),send=document.getElementById("send");let history=[];let busy=false;
try{const saved=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(saved))history=saved.filter(m=>["user","assistant"].includes(m.role)&&typeof m.content==="string")}catch{}
function cleanText(text){
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/`([^`]+)`/g, "$1");
}
function save(){localStorage.setItem(KEY,JSON.stringify(history.slice(-60)))}
function add(role,text,extra=""){const row=document.createElement("div");row.className="message "+role+" "+extra;const avatar=document.createElement("div");avatar.className="avatar";avatar.textContent=role==="user"?"Du":"✦";const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=cleanText(text);row.append(avatar,bubble);messages.append(row);return row}
function render(){messages.innerHTML="";welcome.classList.toggle("hidden",history.length>0);history.forEach(m=>add(m.role,m.content));}
async function sendMessage(text){text=text.trim();if(!text||busy)return;history.push({role:"user",content:text});save();render();input.value="";input.style.height="auto";const pending=add("assistant","D.M.C AI denkt nach …","typing");busy=true;send.disabled=true;try{const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-20)})});const data=await res.json();if(!res.ok)throw Error(data.detail||"Unbekannter Fehler");pending.remove();history.push({role:"assistant",content:data.answer});save();render()}catch(e){pending.remove();const err=document.createElement("div");err.className="error";err.textContent="Fehler: "+e.message;messages.append(err)}finally{busy=false;send.disabled=false;input.focus()}}
form.addEventListener("submit",e=>{e.preventDefault();sendMessage(input.value)});input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,180)+"px"});document.getElementById("newChat").onclick=()=>{history=[];save();render();input.focus();document.getElementById("sidebar").classList.remove("open")};document.getElementById("clear").onclick=()=>{if(confirm("Diesen Chatverlauf auf diesem Gerät löschen?")){history=[];save();render()}};document.getElementById("menu").onclick=()=>document.getElementById("sidebar").classList.toggle("open");document.querySelectorAll("[data-prompt]").forEach(b=>b.onclick=()=>sendMessage(b.dataset.prompt));render();


const settingsBackdrop=document.getElementById("settingsBackdrop");
const freePolicy=document.getElementById("freePolicy");
const FREE_KEY="dmc-ai-free-policy";
try{freePolicy.checked=localStorage.getItem(FREE_KEY)!=="false"}catch{}
document.getElementById("openSettings").addEventListener("click",()=>settingsBackdrop.classList.remove("hidden"));
document.getElementById("closeSettings").addEventListener("click",()=>settingsBackdrop.classList.add("hidden"));
settingsBackdrop.addEventListener("click",e=>{if(e.target===settingsBackdrop)settingsBackdrop.classList.add("hidden")});
freePolicy.addEventListener("change",()=>{try{localStorage.setItem(FREE_KEY,String(freePolicy.checked))}catch{}});
document.addEventListener("keydown",e=>{if(e.key==="Escape")settingsBackdrop.classList.add("hidden")});
