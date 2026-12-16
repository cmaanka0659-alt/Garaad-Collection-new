import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, doc, setDoc, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Garaad Collection New — Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyCKH1XeShmge07_AQMHAmSs0RgsIdXAW2A",
  authDomain: "garaad-collection-new.firebaseapp.com",
  projectId: "garaad-collection-new",
  storageBucket: "garaad-collection-new.firebasestorage.app",
  messagingSenderId: "137554989149",
  appId: "1:137554989149:web:080b0a3099d6466e793db4",
  measurementId: "G-V7J0HSM1T0"
};

// UID of the Admin account in the new Firebase project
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
let photoTarget = null;

MONTHS.forEach((month, index) => {
  const option = document.createElement("option");
  option.value = index;
  option.textContent = month;
  $("monthSelect").append(option);
});
$("monthSelect").value = "0";
$("monthSelect").addEventListener("change", event => {
  selectedMonth = Number(event.target.value);
  render();
});

$("loginOpen").addEventListener("click", () => {
  if (isAdmin) {
    signOut(auth);
  } else {
    $("loginDialog").showModal();
  }
});
$("loginClose").addEventListener("click", () => $("loginDialog").close());

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  $("loginError").textContent = "";
  try {
    await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
  } catch (error) {
    console.error(error);
    $("loginError").textContent = "Gelitaanku ma guulaysan. Hubi email-ka iyo password-ka.";
  }
});

onAuthStateChanged(auth, async user => {
  isAdmin = !!user && user.uid === ADMIN_UID;
  $("roleBadge").textContent = isAdmin ? "Admin" : "Daawasho";
  $("roleBadge").classList.toggle("admin", isAdmin);
  $("loginOpen").textContent = isAdmin ? "↪" : "⚙";

  if (user && !isAdmin) {
    await signOut(auth);
    showToast("Akoonkan ma laha oggolaanshaha Admin.");
  }
  if (isAdmin) $("loginDialog").close();
  startListening();
});

function startListening() {
  if (stopListening) stopListening();
  stopListening = onSnapshot(
    collection(db, "collections"),
    snapshot => {
      records.clear();
      snapshot.forEach(item => records.set(item.id, item.data()));
      render();
    },
    error => {
      console.error(error);
      $("peopleRows").innerHTML =
        '<p class="loading">Xogta lama soo rari karin. Hubi Firestore Rules iyo internet-ka.</p>';
    }
  );
}

function render() {
  const monthKey = String(selectedMonth);
  let paidThisMonth = 0;
  let currentMonthDue = 0;
  let paidCount = 0;
  let allTimePaid = 0;
  let allTimeOwed = 0;

  $("peopleRows").innerHTML = "";

  PEOPLE.forEach(([id, name]) => {
    const data = records.get(id) || {};
    const payments = data.payments || {};
    let unpaidMonths = 0;
    let paidMonths = 0;

    for (let month = 0; month <= selectedMonth; month++) {
      if (payments[String(month)] === "paid") paidMonths++;
      else unpaidMonths++;
    }

    const isPaid = payments[monthKey] === "paid";
    const outstanding = unpaidMonths * 10;
    allTimePaid += paidMonths * 10;
    allTimeOwed += outstanding;

    if (isPaid) {
      paidThisMonth += 10;
      paidCount++;
    } else {
      currentMonthDue += 10;
    }

    const card = document.createElement("article");
    card.className = "person-card";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = name.trim().charAt(0).toUpperCase();
    const photoData = data.photoData || "";
    if (photoData) {
      avatar.textContent = "";
      const photo = document.createElement("img");
      photo.src = photoData;
      photo.alt = "Sawirka " + name;
      photo.className = "profile-photo";
      avatar.append(photo);
    }
    if (isAdmin) {
      avatar.classList.add("avatar-editable");
      avatar.title = "Taabo si aad sawirka u beddesho";
      avatar.setAttribute("role", "button");
      avatar.setAttribute("tabindex", "0");
      avatar.addEventListener("click", () => chooseProfilePhoto(id, name));
      avatar.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          chooseProfilePhoto(id, name);
        }
      });
    }

    const info = document.createElement("div");
    info.className = "person-info";
    const title = document.createElement("strong");
    title.textContent = name;
    const sub = document.createElement("small");
    sub.textContent = "Lacagta bishii: $10";
    info.append(title, sub);

    const status = document.createElement("span");
    status.className = "status-pill " + (isPaid ? "paid" : "unpaid");
    status.textContent = isPaid ? "La bixiyey ✅" : "Lama bixin ❔";

    const amount = document.createElement("span");
    amount.className = "person-amount";
    amount.textContent = "$" + outstanding.toFixed(0);
    amount.setAttribute("aria-label", "Haraaga qofkan");

    card.append(avatar, info, status, amount);

    if (isAdmin) {
      const button = document.createElement("button");
      button.className = "person-action " + (isPaid ? "undo" : "");
      button.type = "button";
      button.textContent = isPaid ? "Ka celi" : "Bixi";
      button.addEventListener("click", () => setPayment(id, name, !isPaid));
      card.append(button);
    }
    $("peopleRows").append(card);
  });

  $("paidTotal").textContent = "$" + paidThisMonth.toFixed(0);
  $("monthExpected").textContent = "$90";
  $("grandTotal").textContent = "$" + allTimePaid.toFixed(0);
  // The dashboard labels must reflect collected money vs. outstanding money.
  $("dueTotal").textContent = "$" + paidThisMonth.toFixed(0);
  $("unpaidTotal").textContent = "$" + allTimeOwed.toFixed(0);

  // Keep the count visible in the small dashboard summary.
  const summaryFoot = document.querySelector(".summary-foot");
  if (summaryFoot) summaryFoot.textContent =
    "Bixiyey bishan: " + paidCount + " / 9 · Kaydka wadaagga ah ee kooxda";
}

async function setPayment(id, name, paid) {
  try {
    const previous = records.get(id) || { name, payments: {} };
    const payments = { ...(previous.payments || {}) };
    if (paid) payments[String(selectedMonth)] = "paid";
    else delete payments[String(selectedMonth)];

    await setDoc(doc(db, "collections", id), { name, payments }, { merge: true });
    showToast(paid ? name + " waa la diiwaangeliyey." : "Bixinta waa laga noqday.");
  } catch (error) {
    console.error(error);
    showToast("Waxba lama beddelin. Hubi inaad Admin tahay.");
  }
}

function showToast(message) {
  $("toast").textContent = message;
  $("toast").style.display = "block";
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    $("toast").style.display = "none";
  }, 2800);
}



// Admin can choose a member photo from the phone gallery.
function chooseProfilePhoto(id, name) {
  if (!isAdmin) return;
  photoTarget = { id, name };
  $("profilePhotoInput").value = "";
  $("profilePhotoInput").click();
}

$("profilePhotoInput").addEventListener("change", async event => {
  const file = event.target.files && event.target.files[0];
  if (!file || !photoTarget) return;
  if (!file.type.startsWith("image/")) {
    showToast("Fadlan dooro sawir.");
    return;
  }
  try {
    const compressedPhoto = await resizePhoto(file);
    const { id, name } = photoTarget;
    const previous = records.get(id) || { name, payments: {} };
    await setDoc(doc(db, "collections", id), {
      name,
      photoData: compressedPhoto
    }, { merge: true });
    showToast("Sawirka " + name + " waa la kaydiyey.");
  } catch (error) {
    console.error("Profile photo error:", error);
    showToast("Sawirka lama kaydin. Isku day sawir ka yar.");
  } finally {
    photoTarget = null;
  }
});

function resizePhoto(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      const size = 320;
      const scale = Math.min(1, size / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      // Small JPEG data is stored on that member's Firestore record.
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Sawirka lama akhrin karin"));
    };
    image.src = objectUrl;
  });
}

// Navigation buttons scroll to the matching area; sections not yet available return to the list.
$("goPeople").addEventListener("click", () =>
  $("peopleSection").scrollIntoView({ behavior: "smooth" }));
$("navPeople").addEventListener("click", () =>
  $("peopleSection").scrollIntoView({ behavior: "smooth" }));
$("historyBtn").addEventListener("click", () =>
  $("peopleSection").scrollIntoView({ behavior: "smooth" }));
$("navHistory").addEventListener("click", () =>
  $("peopleSection").scrollIntoView({ behavior: "smooth" }));
$("navHome").addEventListener("click", () =>
  window.scrollTo({ top: 0, behavior: "smooth" }));
$("navAlerts").addEventListener("click", () =>
  showToast("Ogeysiisyada bixinta waxaa laga arki karaa liiska xubnaha."));
$("navProfile").addEventListener("click", () =>
  showToast(isAdmin ? "Waxaad ku jirtaa Admin." : "Waxaad ku jirtaa daawasho."));
