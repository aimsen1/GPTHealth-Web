// Read an existing legacy ciphertext only. This page cannot decrypt or display it.
const go=()=>location.replace(document.querySelector("a").href);
function fallback(){
 document.querySelector("#message").textContent="无法检查旧档案。可直接前往私有站点，原数据不会被删除。";
}
try{
 const q=indexedDB.open("GPTHealth-Web-v1");
 let missing=false;
 q.onupgradeneeded=()=>{missing=true;q.transaction.abort()};
 q.onerror=()=>missing?go():fallback();
 q.onsuccess=()=>{
   const db=q.result;
   if(!db.objectStoreNames.contains("records"))return go();
   const query=db.transaction("records","readonly").objectStore("records").get("family");
   query.onerror=fallback;
   query.onsuccess=()=>{
     db.close();
     const row=query.result;
     if(!row)return go();
     if(!(row.cipher instanceof ArrayBuffer)||row.salt?.length!==16||row.iv?.length!==12)return fallback();
     document.querySelector("#message").textContent="检测到旧版浏览器档案。它仍保存在本机，不会自动迁移。";
     document.querySelector("#transfer").hidden=false;
     document.querySelector("#download").onclick=()=>{
       const link=document.createElement("a");
       link.href=URL.createObjectURL(new Blob(["GPL1",row.salt,row.iv,row.cipher],{type:"application/octet-stream"}));
       link.download="旧站档案-"+Date.now()+".gpl";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
     };
   };
 };
}catch{fallback()}
