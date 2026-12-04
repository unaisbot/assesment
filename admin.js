import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, onSnapshot, doc, updateDoc, query, orderBy, addDoc, setDoc, serverTimestamp, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase.js";
const $ = id => document.getElementById(id);
let auth, db, unsubP = null, unsubA = null, selectedAssessmentId = null;
function message(text, error=false) { $("admin-message").textContent=text; $("admin-message").style.color=error?"#b42318":"#27624e"; }
function esc(v) { return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c])); }
if (firebaseConfig.apiKey === "PASTE_API_KEY_HERE") {
  $("global-error").textContent="Add Firebase configuration in firebase.js.";
  $("admin-login-form").querySelector("button").disabled=true;
} else {
  const app=initializeApp(firebaseConfig); auth=getAuth(app); db=getFirestore(app);
  $("admin-login-form").addEventListener("submit",async e=>{
    e.preventDefault(); const b=e.currentTarget.querySelector("button"); b.disabled=true;
    try { await signInWithEmailAndPassword(auth,$("admin-email").value.trim(),$("admin-password").value); }
    catch(err){ $("global-error").textContent="Sign-in failed. Check administrator credentials."; console.error(err); }
    finally { b.disabled=false; }
  });
  $("admin-logout").addEventListener("click",()=>signOut(auth));
  onAuthStateChanged(auth,user=>{
    if(unsubP)unsubP(); if(unsubA)unsubA(); unsubP=unsubA=null;
    $("login-section").classList.toggle("hidden",!!user);
    $("admin-dashboard").classList.toggle("hidden",!user);
    if(user) startListeners();
  });
}
function startListeners(){
  unsubP=onSnapshot(query(collection(db,"participants"),orderBy("createdAt","desc")),snap=>{
    const list=$("participant-list"); list.innerHTML="";
    if(snap.empty){list.textContent="No participant registrations yet.";return;}
    snap.forEach(d=>{
      const p=d.data(), row=document.createElement("div"); row.className="participant-row";
      row.innerHTML=`<div><strong>${esc(p.name||"Unnamed")}</strong><div class="small muted">Status: ${esc(p.status||"unknown")}</div></div><div class="actions"></div>`;
      const actions=row.querySelector(".actions");
      if(p.status!=="approved"){const b=document.createElement("button");b.textContent="Approve";b.onclick=()=>changeStatus(d.id,"approved");actions.appendChild(b);}
      if(p.status!=="rejected"){const b=document.createElement("button");b.className="danger-button";b.textContent="Reject";b.onclick=()=>changeStatus(d.id,"rejected");actions.appendChild(b);}
      list.appendChild(row);
    });
  },err=>{message("Cannot load participants. Check admin permissions and Firestore rules.",true);console.error(err);});
  unsubA=onSnapshot(query(collection(db,"assessments"),orderBy("createdAt","desc")),snap=>{
    const list=$("assessment-list");list.innerHTML="";
    if(snap.empty){list.textContent="No assessments created yet.";return;}
    snap.forEach(d=>{
      const a=d.data(),row=document.createElement("div");row.className="participant-row";
      row.innerHTML=`<div><strong>${esc(a.title||"Untitled")}</strong><div class="small muted">${esc(a.status||"draft")} · ${Number(a.durationMinutes||0)} min · ${Number(a.questionCount||0)} questions</div></div><div class="actions"></div>`;
      const actions=row.querySelector(".actions"),manage=document.createElement("button");manage.textContent="Manage questions";manage.onclick=()=>openQuestions(d.id,a.title);actions.appendChild(manage);
      if(a.status!=="published"){const pub=document.createElement("button");pub.textContent="Publish";pub.onclick=()=>publish(d.id);actions.appendChild(pub);}
      list.appendChild(row);
    });
  },err=>{message("Cannot load assessments. Check Firestore rules.",true);console.error(err);});
}
async function changeStatus(uid,status){try{await updateDoc(doc(db,"participants",uid),{status});message(`Participant ${status}.`);}catch(e){message("Could not update participant status.",true);console.error(e);}}
$("assessment-form").addEventListener("submit",async e=>{
  e.preventDefault();const b=e.currentTarget.querySelector("button");b.disabled=true;
  try{
    const title=$("assessment-title").value.trim(),durationMinutes=Number($("assessment-duration").value);
    if(!title||durationMinutes<1||durationMinutes>180)throw Error("Check assessment title and duration.");
    const ref=await addDoc(collection(db,"assessments"),{title,instructions:$("assessment-instructions").value.trim(),durationMinutes,status:"draft",questionCount:0,totalMarks:0,createdAt:serverTimestamp(),createdBy:auth.currentUser.uid});
    e.currentTarget.reset();$("assessment-duration").value=10;message("Assessment created. Add questions before publishing.");openQuestions(ref.id,title);
  }catch(err){message(err.message||"Could not create assessment.",true);console.error(err);}finally{b.disabled=false;}
});
function openQuestions(id,title){selectedAssessmentId=id;$("question-section").classList.remove("hidden");$("question-heading").textContent=`Add questions: ${title}`;$("question-message").textContent="";updateQuestionType();$("question-section").scrollIntoView({behavior:"smooth"});}
$("question-type").addEventListener("change",updateQuestionType);
function updateQuestionType(){
  const type=$("question-type").value;$("image-url-wrap").classList.toggle("hidden",type!=="image_mcq");
  $("options-wrap").classList.toggle("hidden",type==="true_false");const select=$("correct-answer");select.innerHTML="";
  if(type==="true_false"){select.add(new Option("True","True"));select.add(new Option("False","False"));}
  else ["A","B","C","D"].forEach((x,i)=>select.add(new Option(`Option ${x}`,String(i))));
}
$("question-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!selectedAssessmentId)return;const b=e.currentTarget.querySelector("button");b.disabled=true;
  try{
    const type=$("question-type").value,prompt=$("question-prompt").value.trim(),marks=Number($("question-marks").value);
    let options=[],correctAnswer,imageUrl="";
    if(type==="true_false"){options=["True","False"];correctAnswer=$("correct-answer").value;}
    else{
      options=[0,1,2,3].map(i=>$(`option-${i}`).value.trim()).filter(Boolean);
      if(options.length<2)throw Error("Enter at least two answer options.");
      const idx=Number($("correct-answer").value);if(idx>=options.length)throw Error("Select a correct answer that has an entered option.");
      correctAnswer=options[idx];
      if(type==="image_mcq"){imageUrl=$("question-image-url").value.trim();if(!imageUrl)throw Error("Enter an image URL.");}
    }
    if(!prompt||marks<1||marks>100)throw Error("Check question text and marks.");
    const qref=await addDoc(collection(db,"assessments",selectedAssessmentId,"questions"),{type,prompt,options,imageUrl,marks,order:Date.now(),createdAt:serverTimestamp()});
    await setDoc(doc(db,"assessments",selectedAssessmentId,"answerKeys",qref.id),{correctAnswer,marks});
    const aref=doc(db,"assessments",selectedAssessmentId),asnap=await getDoc(aref),a=asnap.data();
    await updateDoc(aref,{questionCount:Number(a.questionCount||0)+1,totalMarks:Number(a.totalMarks||0)+marks});
    e.currentTarget.reset();$("question-marks").value=1;updateQuestionType();$("question-message").textContent="Question saved successfully.";
  }catch(err){$("question-message").textContent=err.message||"Could not save question.";console.error(err);}finally{b.disabled=false;}
});
async function publish(id){
  try{const ref=doc(db,"assessments",id),snap=await getDoc(ref);if(!snap.exists()||Number(snap.data().questionCount||0)<1){message("Add at least one question before publishing.",true);return;}
  await updateDoc(ref,{status:"published",publishedAt:serverTimestamp()});message("Assessment published.");}
  catch(e){message("Could not publish assessment.",true);console.error(e);}
}
