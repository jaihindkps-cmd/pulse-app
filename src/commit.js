// Network ka jhatka: likhai server tak pahunch gayi, par jawab raste me kho gaya. SDK wahi likhai dobara bhejta hai, aur
// rules use "badlaav" samajhkar mana kar dete hain. Tab app ko lagta tha ki message/call fail hui, jabki wo ja chuki hoti thi.
// Isliye "ijazat nahi" aane par ek baar server se poochte hain ki cheez wahan hai ya nahi. Naya id sirf isi likhai ka hai.
import { doc, setDoc, getDocFromServer } from "firebase/firestore";
export function settle(write, ref) {
  return write.catch(function (e) {
    if (!e || e.code !== "permission-denied") throw e;
    return getDocFromServer(ref).then(function (s) { return s.exists(); }, function () { return false; }).then(function (there) { if (!there) throw e; });
  }).then(function () { return ref; });
}
export function addDoc(col, data) { var r = doc(col); return settle(setDoc(r, data), r); }
