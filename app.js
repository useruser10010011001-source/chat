import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, query, orderBy, limitToLast,
  onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// 1) الاتصال بمشروعك
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = id => document.getElementById(id);
const showError = e => { $("error").textContent = e ? "حدث خطأ: " + (e.code || e.message) : ""; };
let messagesRef = null;
let stopListening = null;

// 2) تسجيل الدخول
const login = fn => () => { showError(); fn(auth, $("email").value.trim(), $("pass").value).catch(showError); };
$("login").onclick = login(signInWithEmailAndPassword);
$("signup").onclick = login(createUserWithEmailAndPassword);
$("logout").onclick = () => signOut(auth);

onAuthStateChanged(auth, user => {
  if (stopListening) stopListening();
  stopListening = messagesRef = null;
  $("list").replaceChildren();
  $("auth").hidden = !!user;
  $("pick").hidden = !user;
  $("chat").hidden = true;
  $("logout").hidden = !user;
  $("myid").textContent = user ? user.uid : "";
});

// 3) فتح المحادثة والاستماع للرسائل الجديدة
$("open").onclick = () => {
  const me = auth.currentUser.uid;
  const friend = $("friend").value.trim();
  if (!/^[A-Za-z0-9]+$/.test(friend) || friend === me) return showError({ message: "رمز غير صحيح" });
  showError();
  const chatId = [me, friend].sort().join("_"); // نفس المعرّف عند الطرفين
  messagesRef = collection(db, "chats", chatId, "messages");
  $("pick").hidden = true;
  $("chat").hidden = false;
  stopListening = onSnapshot(query(messagesRef, orderBy("time"), limitToLast(100)), snap => {
    $("list").replaceChildren(...snap.docs.map(d => {
      const div = document.createElement("div");
      div.className = d.data().sender === me ? "msg me" : "msg";
      div.textContent = d.data().text; // textContent يمنع حقن أكواد
      return div;
    }));
    $("list").scrollTop = $("list").scrollHeight;
  }, showError);
};

// 4) إرسال رسالة
function send() {
  const text = $("text").value.trim();
  if (!text || !messagesRef) return;
  $("text").value = "";
  addDoc(messagesRef, { text, sender: auth.currentUser.uid, time: serverTimestamp() }).catch(showError);
}
$("send").onclick = send;
$("text").onkeydown = e => { if (e.key === "Enter") send(); };
