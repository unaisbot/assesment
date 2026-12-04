import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, onSnapshot, doc, updateDoc, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase.js";

const $ = (id) => document.getElementById(id);
const loginForm = $("admin-login-form");
const message = $("admin-message");
let auth;
let db;
let unsubscribeList = null;

function setMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#b42318" : "#27624e";
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

if (firebaseConfig.apiKey === "PASTE_API_KEY_HERE") {
  setMessage("Add your Firebase web configuration in firebase.js before using the admin page.", true);
  loginForm.querySelector("button").disabled = true;
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector("button");
    button.disabled = true;
    setMessage("Signing in…");
    try {
      await signInWithEmailAndPassword(auth, $("admin-email").value.trim(), $("admin-password").value);
    } catch (error) {
      setMessage("Sign-in failed. Check the administrator email and password.", true);
      console.error(error);
    } finally {
      button.disabled = false;
    }
  });

  $("admin-logout").addEventListener("click", () => signOut(auth));

  onAuthStateChanged(auth, (user) => {
    if (unsubscribeList) {
      unsubscribeList();
      unsubscribeList = null;
    }
    if (!user) {
      loginForm.classList.remove("hidden");
      $("admin-dashboard").classList.add("hidden");
      return;
    }

    // Firestore rules verify the admin UID and active admin record.
    loginForm.classList.add("hidden");
    $("admin-dashboard").classList.remove("hidden");
    loadParticipants();
  });
}

function loadParticipants() {
  const list = $("participant-list");
  const participantsQuery = query(collection(db, "participants"), orderBy("createdAt", "desc"));
  unsubscribeList = onSnapshot(participantsQuery, (snapshot) => {
    if (snapshot.empty) {
      list.textContent = "No participant registrations yet.";
      return;
    }
    list.innerHTML = "";
    snapshot.forEach((participantDoc) => {
      const participant = participantDoc.data();
      const row = document.createElement("div");
      row.className = "participant-row";
      const safeName = escapeHtml(participant.name || "Unnamed participant");
      const safeStatus = escapeHtml(participant.status || "unknown");
      row.innerHTML = `<div><strong>${safeName}</strong><div class="small muted">Status: ${safeStatus}</div></div>
        <div class="actions"></div>`;
      const actions = row.querySelector(".actions");

      if (participant.status !== "approved") {
        const approve = document.createElement("button");
        approve.type = "button";
        approve.textContent = "Approve";
        approve.addEventListener("click", () => changeStatus(participantDoc.id, "approved"));
        actions.appendChild(approve);
      }
      if (participant.status !== "rejected") {
        const reject = document.createElement("button");
        reject.type = "button";
        reject.className = "danger-button";
        reject.textContent = "Reject";
        reject.addEventListener("click", () => changeStatus(participantDoc.id, "rejected"));
        actions.appendChild(reject);
      }
      list.appendChild(row);
    });
  }, (error) => {
    setMessage("Unable to load participants. Confirm your admin Firestore record and security rules.", true);
    console.error(error);
  });
}

async function changeStatus(uid, status) {
  try {
    await updateDoc(doc(db, "participants", uid), { status });
    setMessage(`Participant ${status}.`);
  } catch (error) {
    setMessage("Could not update participant status. Check Firestore rules.", true);
    console.error(error);
  }
}
