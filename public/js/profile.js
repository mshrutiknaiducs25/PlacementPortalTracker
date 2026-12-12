(async()=>{
 const form=document.querySelector("#profile-form");if(!form)return;
 const msg=document.querySelector("#profile-message");
 try{
  const {profile:p}=await api("/api/profile");
  for(const [k,v] of Object.entries(p)){const el=form.elements[k];if(el)el.value=v??""}
  document.querySelector("#created-at").textContent=`Account created: ${new Date(p.created_at).toLocaleDateString()}`;
 }catch(e){msg.textContent=e.message}
 form.addEventListener("submit",async e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(form));delete d.email;delete d.role;d.graduation_year=Number(d.graduation_year);
  try{const r=await api("/api/profile",{method:"PUT",body:JSON.stringify(d)});msg.textContent=r.message;msg.classList.add("success")}catch(err){msg.textContent=err.message;msg.classList.remove("success")}
 });
 document.querySelector("#password-form")?.addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget,m=document.querySelector("#password-message");
  try{const r=await api("/api/profile/password",{method:"PUT",body:JSON.stringify(Object.fromEntries(new FormData(f)))});m.textContent=r.message;m.classList.add("success");f.reset()}catch(err){m.textContent=err.message;m.classList.remove("success")}
 });
})();