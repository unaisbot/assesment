import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, signInAnonymously, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase.js";

const $ = (id) => document.getElementById(id);
const panels = ["registration-form", "pending-panel", "approved-panel", "rejected-panel"];
const show = (id) => $(id).classList.remove("hidden");
const hide = (id) => $(id).classList.add("hidden");
const showOnly = (id) => panels.forEach((panel) => panel === id ? show(panel) : hide(panel));

let db;
let currentUid = null;
let unsubscribeParticipant = null;

function reportError(message) {
  $("error-message").textContent = message;
}

function checkFirebaseConfig() {
  return firebaseConfig.apiKey !== "PASTE_API_KEY_HERE"
    && firebaseConfig.projectId !== "PASTE_PROJECT_ID";
}

async function main() {
  if (!checkFirebaseConfig()) {
    $("loading").textContent = "Firebase setup required: add your Firebase web configuration in firebase.js.";
    return;
  }

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  db = getFirestore(app);

  $("registration-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = $("participant-name").value.trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 80) {
      $("registration-message").textContent = "Please enter a name between 2 and 80 characters.";
      return;
    }
    const button = $("registration-form").querySelector("button");
    button.disabled = true;
    $("registration-message").textContent = "Submitting registration…";
    try {
      const participantRef = doc(db, "participants", currentUid);
      const existing = await getDoc(participantRef);
      if (existing.exists()) {
        $("registration-message").textContent = "A registration already exists for this session.";
        return;
      }
      await setDoc(participantRef, {
        name,
        status: "pending",
        createdAt: serverTimestamp()
      });
      $("registration-message").textContent = "Registration submitted.";
      watchParticipant(currentUid);
    } catch (error) {
      $("registration-message").textContent = "Could not register. Please ask the administrator for help.";
      console.error(error);
    } finally {
      button.disabled = false;
    }
  });

  onAuthStateChanged(auth, async (user) => {
    if (unsubscribeParticipant) unsubscribeParticipant();
    if (!user) {
      try {
        await signInAnonymously(auth);
      } catch (error) {
        $("loading").textContent = "Could not start a participant session. Check that Anonymous Authentication is enabled.";
        console.error(error);
      }
      return;
    }
    currentUid = user.uid;
    $("loading").classList.add("hidden");
    try {
      const participantRef = doc(db, "participants", currentUid);
      const participant = await getDoc(participantRef);
      if (participant.exists()) {
        watchParticipant(currentUid);
      } else {
        showOnly("registration-form");
      }
    } catch (error) {
      reportError("Unable to check registration. Please refresh or contact the administrator.");
      console.error(error);
    }
  });
}

function watchParticipant(uid) {
  const participantRef = doc(db, "participants", uid);
  unsubscribeParticipant = onSnapshot(participantRef, (snapshot) => {
    if (!snapshot.exists()) {
      showOnly("registration-form");
      return;
    }
    const participant = snapshot.data();
    if (participant.status === "approved") {
      showOnly("approved-panel");
      $("approved-name").textContent = `Welcome, ${participant.name}.`;
    } else if (participant.status === "rejected") {
      showOnly("rejected-panel");
    } else {
      showOnly("pending-panel");
    }
  }, (error) => {
    reportError("Could not update your approval status. Please contact the administrator.");
    console.error(error);
  });
}

$("start-button").addEventListener("click", () => {
  alert("The assessment interface will be added in the next development stage.");
});

main().catch((error) => {
  reportError("The portal could not start. Please check the Firebase configuration.");
  console.error(error);
});
