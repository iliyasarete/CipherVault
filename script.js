const $=s=>document.querySelector(s);
const enc=new TextEncoder(),dec=new TextDecoder();
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3000)}
function msg(el,t,ok){const e=$(el);e.textContent=t;e.className="msg "+(ok?"ok":"err")}
document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{document.querySelectorAll("#tabs button").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".tool").forEach(t=>t.classList.toggle("active",t.id==="t-"+b.dataset.t))});

/* base64 helpers (chunked for large files) */
function b64(buf){const u=new Uint8Array(buf);let s="";for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function unb64(str){const bin=atob(str);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer}
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
async function deriveKey(password,salt){
 const base=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:210000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function aesEncrypt(password,dataBuf){
 const salt=rnd(16),iv=rnd(12);const key=await deriveKey(password,salt);
 const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,dataBuf);
 return{salt:b64(salt),iv:b64(iv),data:b64(ct)};
}
async function aesDecrypt(password,payload){
 const key=await deriveKey(password,new Uint8Array(unb64(payload.salt)));
 return crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(unb64(payload.iv))},key,unb64(payload.data));
}
function download(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
function fmtSize(b){return b<1024?b+" B":b<1048576?(b/1024).toFixed(1)+" KB":(b/1048576).toFixed(2)+" MB"}

/* password strength */
function pwStrength(p){
 let score=0;if(p.length>=8)score++;if(p.length>=14)score++;if(/[a-z]/.test(p)&&/[A-Z]/.test(p))score++;if(/\d/.test(p))score++;if(/[^A-Za-z0-9]/.test(p))score++;
 const bits=Math.round(p.length*Math.log2(94));
 const info=[["Very weak 😬","#ef4444",20],["Weak","#f97316",40],["Okay 🙂","#f59e0b",60],["Strong 💪","#22c55e",80],["Fortress 🔐","#10b981",100]][score];
 $("#encStrBar").style.width=info[2]+"%";$("#encStrBar").style.background=info[1];
 $("#encStrTxt").textContent=p?`${info[0]} · ~${bits} bits · ${p.length} chars`:"Password strength appears here";
 return score;
}
$("#encPass").addEventListener("input",e=>pwStrength(e.target.value));

/* FILE */
let encFileObj=null,decFileObj=null;
function bindDrop(zone,input,label,set){
 const z=$(zone),inp=$(input);
 z.addEventListener("click",()=>inp.click());
 ["dragover","dragenter"].forEach(ev=>z.addEventListener(ev,e=>{e.preventDefault();z.classList.add("over")}));
 ["dragleave","drop"].forEach(ev=>z.addEventListener(ev,e=>{e.preventDefault();z.classList.remove("over")}));
 z.addEventListener("drop",e=>{const f=e.dataTransfer.files[0];if(f)set(f)});
 inp.addEventListener("change",()=>inp.files[0]&&set(inp.files[0]));
}
bindDrop("#encDrop","#encFile","#encName",f=>{encFileObj=f;$("#encName").textContent=`📄 ${f.name} (${fmtSize(f.size)})`});
bindDrop("#decDrop","#decFile","#decName",f=>{decFileObj=f;$("#decName").textContent=`📦 ${f.name} (${fmtSize(f.size)})`});
$("#encBtn").onclick=async()=>{
 if(!encFileObj)return toast("Choose a file first 📂");
 const pw=$("#encPass").value;if(pw.length<6)return toast("Password too short — minimum 6 characters 🔑");
 const btn=$("#encBtn");btn.textContent="⏳ Deriving key (210k rounds)…";btn.disabled=true;
 try{
  const buf=await encFileObj.arrayBuffer();
  const payload=await aesEncrypt(pw,buf);
  const vault={app:"CipherVault",v:1,encryptedAt:new Date().toISOString(),filename:encFileObj.name,mime:encFileObj.type||"application/octet-stream",size:encFileObj.size,...payload};
  const name=encFileObj.name.replace(/\.[^.]+$/,"")+".vault";
  download(new Blob([JSON.stringify(vault)],{type:"application/json"}),name);
  toast("🔐 Encrypted! Your .vault file downloaded.");
 }catch(e){toast("Encryption failed: "+e.message)}
 btn.textContent="🔐 Encrypt & download .vault";btn.disabled=false;
};
$("#decBtn").onclick=async()=>{
 if(!decFileObj)return toast("Choose a .vault file first 📦");
 const pw=$("#decPass").value;if(!pw)return toast("Enter the password 🔑");
 try{
  const vault=JSON.parse(await decFileObj.text());
  if(vault.app!=="CipherVault")return toast("❌ This isn't a CipherVault file");
  $("#decInfo").textContent=`File: ${vault.filename}\nSize: ${fmtSize(vault.size)} · Encrypted: ${vault.encryptedAt}\nVerifying password & decrypting…`;
  const plain=await aesDecrypt(pw,vault);
  download(new Blob([plain],{type:vault.mime}),vault.filename);
  $("#decInfo").textContent+=`\n✅ SUCCESS — original restored: ${vault.filename}`;
  toast("🔓 Decrypted successfully!");
 }catch(e){
  $("#decInfo").textContent="❌ Decryption failed — wrong password or corrupted/tampered file (AES-GCM tag rejected it).";
  toast("❌ Wrong password or tampered file");
 }
};

/* TEXT */
$("#txtEnc").onclick=async()=>{
 const txt=$("#txtIn").value,pw=$("#txtPass").value;
 if(!txt||!pw)return toast("Message + password required 💬");
 const p=await aesEncrypt(pw,enc.encode(txt));
 $("#txtOut").value="CIPHERVAULT:"+JSON.stringify(p);msg("#txtMsg","🔐 Encrypted — copy & share anywhere",true);
};
$("#txtDec").onclick=async()=>{
 const pw=$("#txtDecPass").value;let raw=$("#txtCipher").value.trim();
 if(!pw||!raw)return toast("Cipher + password required");
 try{
  if(raw.startsWith("CIPHERVAULT:"))raw=raw.slice(12);
  const plain=await aesDecrypt(pw,JSON.parse(raw));
  $("#txtOut").value=dec.decode(plain);msg("#txtMsg","🔓 Decrypted!",true);
 }catch(e){msg("#txtMsg","❌ Wrong password or invalid cipher block",false)}
};
$("#txtCopy").onclick=async()=>{await navigator.clipboard.writeText($("#txtOut").value);toast("📋 Copied")};

/* CAESAR */
function caesar(t,shift){return t.replace(/[a-z]/gi,c=>{const b=c<="Z"?65:97;return String.fromCharCode((c.charCodeAt(0)-b+shift%26+26)%26+b)})}
function czRun(){const s=+$("#czShift").value;$("#czShiftTxt").textContent=s;$("#czOut").textContent="Encoded ("+s+"):  "+caesar($("#czIn").value,s)}
$("#czShift").addEventListener("input",czRun);$("#czIn").addEventListener("input",czRun);czRun();
$("#czEnc").onclick=czRun;
$("#czDec").onclick=()=>{$("#czOut").textContent="Decoded:  "+caesar($("#czIn").value,-+$("#czShift").value)};
const ENG={e:12.7,t:9.1,a:8.2,o:7.5,i:7.0,n:6.7,s:6.3,h:6.1,r:6.0,d:4.3,l:4.0,c:2.8,u:2.8,m:2.4,w:2.4,f:2.2,g:2.0,y:2.0,p:1.9,b:1.5,v:1.0,k:0.8,j:0.15,x:0.15,q:0.10,z:0.07};
function scoreEnglish(t){let s=0,n=0;for(const c of t.toLowerCase())if(ENG[c]){s+=ENG[c];n++}return n?s/n:0}
$("#czCrack").onclick=()=>{
 const input=$("#czIn").value;const results=[];
 for(let sh=0;sh<26;sh++){const dec=caesar(input,-sh);results.push({sh,text:dec,score:scoreEnglish(dec)})}
 results.sort((a,b)=>b.score-a.score);
 const best=results[0];
 $("#czBest").textContent=`🏆 BEST GUESS — shift ${best.sh}  (score ${best.score.toFixed(2)})\n"${best.text}"`;
 $("#czAll").textContent=results.map((r,i)=>`${String(i+1).padStart(2," ")}. shift ${String(r.sh).padStart(2," ")}  ${r.score.toFixed(2)}  ${r.text.slice(0,60)}`).join("\n");
 toast("🕵️ Cracked in milliseconds — that's why Caesar is history");
};

/* LOCKER */
let lockerKey=null;
function getSalt(){let s=localStorage.getItem("cv_salt");if(!s){s=b64(rnd(16));localStorage.setItem("cv_salt",s)}return s}
async function lockerDerive(pw){return deriveKey(pw,new Uint8Array(unb64(getSalt())))}
async function lockerSaveEntries(entries){localStorage.setItem("cv_entries",JSON.stringify(entries))}
function lockerEntries(){try{return JSON.parse(localStorage.getItem("cv_entries")||"[]")}catch{return[]}}
$("#unlockBtn").onclick=async()=>{
 const pw=$("#masterPass").value;if(pw.length<6)return msg("#lockMsg","Master password needs 6+ characters",false);
 lockerKey=await lockerDerive(pw);
 // verify by trying to decrypt first entry if exists
 const entries=lockerEntries();
 if(entries.length){
  try{await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(unb64(entries[0].iv))},lockerKey,unb64(entries[0].data))}
  catch(e){lockerKey=null;return msg("#lockMsg","❌ Wrong master password",false)}
 }
 $("#lockMsg").textContent="";$("#lockerGate").classList.add("hidden");$("#lockerMain").classList.remove("hidden");renderEntries();toast("🔓 Locker unlocked");
};
$("#lockBtn").onclick=()=>{lockerKey=null;$("#masterPass").value="";$("#lockerMain").classList.add("hidden");$("#lockerGate").classList.remove("hidden");toast("🔒 Locked — key wiped from memory")};
async function renderEntries(){
 const el=$("#entries");el.innerHTML="";const entries=lockerEntries();
 if(!entries.length){el.innerHTML='<p class="muted">Locker is empty — add your first secret above 🗄️</p>';return}
 for(let i=entries.length-1;i>=0;i--){
  const e=entries[i];let secret="(locked)";
  try{secret=dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(unb64(e.iv))},lockerKey,unb64(e.data)))}catch{}
  const d=document.createElement("div");d.className="entry";
  d.innerHTML=`<div class="grow"><b></b><span class="sec"></span><small></small></div><button class="iconbtn">✕</button>`;
  d.querySelector("b").textContent=e.title;d.querySelector(".sec").textContent=secret;d.querySelector("small").textContent=e.date;
  d.querySelector("button").onclick=()=>{const all=lockerEntries();all.splice(i,1);lockerSaveEntries(all);renderEntries();toast("🗑️ Entry deleted")};
  el.append(d);
 }
}
$("#addEntry").onclick=async()=>{
 if(!lockerKey)return toast("Locker locked 🔒");
 const title=$("#entryTitle").value.trim(),secret=$("#entrySecret").value;
 if(!title||!secret)return toast("Title + secret required");
 const iv=rnd(12);const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},lockerKey,enc.encode(secret));
 const all=lockerEntries();all.push({title,iv:b64(iv),data:b64(ct),date:new Date().toLocaleString()});
 lockerSaveEntries(all);$("#entryTitle").value="";$("#entrySecret").value="";renderEntries();toast("🗄️ Stored encrypted");
};
