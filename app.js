import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, doc, setDoc, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Garaad Collection New — Firebase project: garaad-collection-new
const firebaseConfig = {
  apiKey: "AIzaSyCKH1XeShmge07_AQMHAmSs0RgsIdXAW2",
  authDomain: "garaad-collection-new.firebaseapp.com",
  projectId: "garaad-collection-new",
  storageBucket: "garaad-collection-new.firebasestorage.app",
  messagingSenderId: "137554989149",
  appId: "1:137554989149:web:080b0a3099d6466e793db4",
  measurementId: "G-V7J0HSM1T0"
};

// UID-ga Admin-ka ee mashruuca cusub
const ADMIN_UID = "5Pur9yw4b8Xu0cyECXfXFIcmq6c2";

const PEOPLE = [
  ["cabdulaahi-macalin", "Cabdulaahi macalin"],
  ["safiyo-macalin", "Safiyo macalin"],
  ["ruqiyo-macalin", "Ruqiyo macalin"],
  ["cali-macalin", "Cali macalin"],
  ["deeqo-macalin", "Deeqo macalin"],
  ["khadiijo-macalin", "Khadiijo macalin"],
  ["c-raxmaan-macalin", "C/Raxmaan macalin"],
  ["maariyo-macalin", "Maariyo macalin"],
  ["caaisho-macalin", "Caaisho macalin"]
];

const MONTHS = [
  "December 2026", "January 2027", "February 2027", "March 2027",
  "April 2027", "May 2027", "June 2027", "July 2027",
  "August 2027", "September 2027", "October 2027", "November 2027",
  "December 2027"
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);

let isAdmin = false;
let records = new Map();
let selectedMonth = 0;
let stopListening = null;

$("year").textContent = new Date().getFullYear();

MONTHS.forEach((month, index) => {
  const option = document.createElement("option");
  option.value = index;
  option.textContent = month;
  $("monthSelect").append(option);
});

$("monthSelect").addEventListener("change", event => {
  selectedMonth = Number(event.target.value);
  render();
});

$("loginOpen").addEventListener("click", async () => {
  if (isAdmin) {
    try { await signOut(auth); }
    catch (error) { console.error(error); toast("Ka bixitaanku ma suurtagelin."); }
    return;
  }
  $("loginDialog").showModal();
});

$("loginClose").addEventListener("click", () => $("loginDialog").close());

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  $("loginError").textContent = "";
  const email = $("email").value.trim();
  const password = $("password").value;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    console.error("Login error:", error);
    $("loginError").textContent =
      "Gelitaanku ma guulaysan. Hubi email-ka iyo password-ka Admin-ka.";
  }
});

onAuthStateChanged(auth, async user => {
  isAdmin = Boolean(user && user.uid === ADMIN_UID);

  $("roleBadge").textContent = isAdmin ? "Admin" : "Daawasho";
  $("roleBadge").classList.toggle("admin", isAdmin);
  $("loginOpen").textContent = isAdmin ? "Ka bax" : "Admin Login";

  if (user && !isAdmin) {
    await signOut(auth);
    toast("Akoonkan ma laha oggolaanshaha Admin-ka.");
  }

  if (isAdmin) $("loginDialog").close();
  render();
});

function loadRecords() {
  if (stopListening) stopListening();

  stopListening = onSnapshot(
    collection(db, "collections"),
    snapshot => {
      records.clear();
      snapshot.forEach(item => records.set(item.id, item.data()));
      render();
    },
    error => {
      console.error("Firestore error:", error);
      $("peopleRows").innerHTML =
        '<tr><td colspan="5" class="muted">Xogta lama soo xiriirin. Hubi internet-ka iyo Firestore Rules.</td></tr>';
      toast("Xiriirka xogta Firebase wuu fashilmay.");
    }
  );
}
loadRecords();

function addCell(row, label, value, className = "") {
  const cell = document.createElement("td");
  cell.dataset.label = label;
  cell.textContent = value;
  if (className) cell.className = className;
  row.append(cell);
  return cell;
}

function render() {
  if (!$("peopleRows")) return;

  let paidTotal = 0;
  let dueTotal = 0;
  let paidCount = 0;
  $("peopleRows").innerHTML = "";

  PEOPLE.forEach(([id, name]) => {
    const data = records.get(id) || {};
    const payments = data.payments || {};
    let owedMonths = 0;

    for (let month = 0; month <= selectedMonth; month++) {
      if (payments[String(month)] !== "paid") owedMonths++;
    }

    const due = owedMonths * 10;
    const paidThisMonth = payments[String(selectedMonth)] === "paid";

    if (paidThisMonth) {
      paidTotal += 10;
      paidCount++;
    }
    dueTotal += due;

    const row = document.createElement("tr");
    addCell(row, "Magaca", name, "name-cell");
    addCell(row, "Wadarta lagu leeyahay", "$" + due.toFixed(2));
    addCell(
      row,
      "Xaaladda bishan",
      paidThisMonth ? "La bixiyey ✅" : "Lama bixin ❔",
      "status " + (paidThisMonth ? "paid" : "unpaid")
    );
    addCell(row, "Lacagta bishan", paidThisMonth ? "$10.00" : "$0.00");

    const actionCell = document.createElement("td");
    actionCell.dataset.label = "Ficil";
    if (isAdmin) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn-small " + (paidThisMonth ? "btn-unpay" : "btn-pay");
      button.textContent = paidThisMonth ? "Ka celi" : "Calaamadee la bixiyey";
      button.addEventListener("click", () => setPayment(id, name, !paidThisMonth));
      actionCell.append(button);
    } else {
      actionCell.textContent = "—";
    }
    row.append(actionCell);
    $("peopleRows").append(row);
  });

  $("paidTotal").textContent = "$" + paidTotal.toFixed(2);
  $("dueTotal").textContent = "$" + dueTotal.toFixed(2);
  $("paidCount").textContent = paidCount + " / 9";
}

async function setPayment(id, name, paid) {
  if (!isAdmin) {
    toast("Kaliya Admin-ka ayaa wax ka beddeli kara.");
    return;
  }

  try {
    const old = records.get(id) || { name, payments: {} };
    const payments = { ...(old.payments || {}) };

    if (paid) payments[String(selectedMonth)] = "paid";
    else delete payments[String(selectedMonth)];

    await setDoc(doc(db, "collections", id), { name, payments }, { merge: true });
    toast(paid
      ? name + " waa la calaamadeeyey inuu bixiyey."
      : "Calaamadda lacag-bixinta waa laga noqday."
    );
  } catch (error) {
    console.error("Payment update error:", error);
    toast("Waxba lama beddelin. Hubi Admin-ka iyo Firestore Rules.");
  }
}

function toast(message) {
  $("toast").textContent = message;
  $("toast").style.display = "block";
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").style.display = "none", 2800);
}
