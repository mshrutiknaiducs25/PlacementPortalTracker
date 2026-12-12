(() => {
 const set=(el,msg,ok=false)=>{el.textContent=msg;el.classList.toggle("success",ok)};
 const login=document.querySelector("#login-form");
 login?.addEventListener("submit",async e=>{
  e.preventDefault();const msg=document.querySelector("#form-message");set(msg,"Signing in…");
  const data=Object.fromEntries(new FormData(login));
  try{const result=await api("/api/auth/login",{method:"POST",body:JSON.stringify(data)});set(msg,result.message,true);location.href=result.redirect}
  catch(err){set(msg,err.message)}
 });
 const reg=document.querySelector("#register-form");
 reg?.addEventListener("submit",async e=>{
  e.preventDefault();const msg=document.querySelector("#form-message"),d=Object.fromEntries(new FormData(reg));
  if(d.password!==d.confirm_password)return set(msg,"Passwords do not match.");
  if(d.password.length<8)return set(msg,"Password must contain at least 8 characters.");
  delete d.confirm_password;set(msg,"Creating your account…");
  try{const result=await api("/api/auth/register",{method:"POST",body:JSON.stringify(d)});set(msg,result.message,true);setTimeout(()=>location.href="/login.html",1200)}
  catch(err){set(msg,err.message)}
 });
})();