import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Firebase project: garaad-collection
const firebaseConfig = {
  apiKey: "AIzaSyDnTRPj3z5vi7H71N2zkAOWC_H-oZJBvDE",
  authDomain: "garaad-collection.firebaseapp.com",
  projectId: "garaad-collection",
  storageBucket: "garaad-collection.firebasestorage.app",
  messagingSenderId: "395211035578",
  appId: "1:395211035578:web:aef9eefc0ba1c293c30383",
  measurementId: "G-D9JCBMBSJZ"
};
const ADMIN_UID = "GcPv4sY2oOPdrC5lpsPb4B121bq2";
const PEOPLE = [
  ["cabdulaahi-macalin","Cabdulaahi macalin"],
  ["safiyo-macalin","Safiyo macalin"],
  ["ruqiyo-macalin","Ruqiyo macalin"],
  ["cali-macalin","Cali macalin"],
  ["deeqo-macalin","Deeqo macalin"],
  ["khadiijo-macalin","Khadiijo macalin"],
  ["c-raxmaan-macalin","C/Raxmaan macalin"],
  ["maariyo-macalin","Maariyo macalin"],
  ["caaisho-macalin","Caaisho macalin"]
];
const MONTHS = ["December 2026","January 2027","February 2027","March 2027","April 2027","May 2027","June 2027","July 2027","August 2027","September 2027","October 2027","November 2027","December 2027"];
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);
let isAdmin = false, records = new Map(), selectedMonth = 0, stopListening = null;
$("year").textContent = new Date().getFullYear();
MONTHS.forEach((m,i)=>{const o=document.createElement("option");o.value=i;o.textContent=m;$("monthSelect").append(o)});
$("monthSelect").addEventListener("change",e=>{selectedMonth=Number(e.target.value);render()});
$("loginOpen").onclick=()=>{if(isAdmin){signOut(auth);return} $("loginDialog").showModal()};
$("loginClose").onclick=()=>$("loginDialog").close();
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginError").textContent="";try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value)}catch(err){$("loginError").textContent="Gelitaanku ma guulaysan. Hubi email-ka iyo password-ka."}});
onAuthStateChanged(auth,async user=>{
  isAdmin=!!user && user.uid===ADMIN_UID;
  $("roleBadge").textContent=isAdmin?"Admin":"Daawasho";
  $("roleBadge").classList.toggle("admin",isAdmin);
  $("loginOpen").textContent=isAdmin?"Ka bax":"Admin Login";
  if(user && !isAdmin){await signOut(auth);toast("Akoonkan ma laha oggolaanshaha Admin.");}
  if(isAdmin)$("loginDialog").close();
  await loadRecords();
});
async function loadRecords(){
  if(stopListening)stopListening();
  stopListening=onSnapshot(collection(db,"collections"),snap=>{
    records.clear();snap.forEach(d=>records.set(d.id,d.data()));render();
  },err=>{console.error(err);$("peopleRows").innerHTML='<p class="loading">Xogta lama soo rari karin. Hubi Firestore Rules iyo internet-ka.</p>';});
}
function render(){
  const monthKey=String(selectedMonth);let paidTotal=0,dueTotal=0,paidCount=0,grandTotal=0;
  $("peopleRows").innerHTML="";
  PEOPLE.forEach(([id,name])=>{
    const data=records.get(id)||{}, payments=data.payments||{};
    let owedMonths=0, paidMonths=0;
    for(let i=0;i<=selectedMonth;i++){if(payments[String(i)]==="paid")paidMonths++;else owedMonths++;}
    const due=owedMonths*10, paid=payments[monthKey]==="paid";
    if(paid){paidTotal+=10;paidCount++;}
    dueTotal+=due;grandTotal+=paidMonths*10;
    const card=document.createElement("article");card.className="person-card";
    const avatar=document.createElement("div");avatar.className="avatar";avatar.textContent=name.trim().charAt(0).toUpperCase();
    const info=document.createElement("div");info.className="person-info";
    const title=document.createElement("strong");title.textContent=name;
    const sub=document.createElement("small");sub.textContent=paid?"Bixinta bishan waa la qabtay":"Xubin";
    info.append(title,sub);
    const status=document.createElement("span");status.className="status-pill "+(paid?"paid":"unpaid");status.textContent=paid?"✓ Bixiyay":"◷ La sugayo";
    const amount=document.createElement("span");amount.className="person-amount";amount.textContent="$"+due.toFixed(0);
    card.append(avatar,info,status,amount);
    if(isAdmin){const b=document.createElement("button");b.className="person-action "+(paid?"undo":"");b.textContent=paid?"Ka celi":"Bixi";b.onclick=()=>setPayment(id,name,!paid);card.append(b);}
    $("peopleRows").append(card);
  });
  $("paidTotal").textContent="$"+paidTotal.toFixed(0);
  $("grandTotal").textContent="$"+grandTotal.toFixed(0);
  $("dueTotal").textContent="$90";
  $("unpaidTotal").textContent="$"+dueTotal.toFixed(0);
  $("monthExpected").textContent="$90";
}
async function setPayment(id,name,paid){
  try{
    const old=records.get(id)||{name,payments:{}}, payments={...(old.payments||{})};
    if(paid)payments[String(selectedMonth)]="paid";else delete payments[String(selectedMonth)];
    await setDoc(doc(db,"collections",id),{name,payments},{merge:true});
    toast(paid?name+" waa la calaamadeeyey inuu bixiyey.": "Calaamadda lacag-bixinta waa laga noqday.");
  }catch(err){console.error(err);toast("Waxba lama beddelin. Hubi inaad Admin tahay.");}
}
function toast(msg){$("toast").textContent=msg;$("toast").style.display="block";setTimeout(()=>$("toast").style.display="none",2800);}
