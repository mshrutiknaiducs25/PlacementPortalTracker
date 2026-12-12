(() => {
  const root=document.documentElement;
  const saved=localStorage.getItem("pt-theme");
  if(saved)root.dataset.theme=saved;
  document.querySelectorAll("[data-theme-toggle]").forEach(b=>b.addEventListener("click",()=>{
    const next=root.dataset.theme==="light"?"dark":"light";root.dataset.theme=next;localStorage.setItem("pt-theme",next);
  }));
  document.querySelectorAll("[data-year]").forEach(e=>e.textContent=new Date().getFullYear());
  let csrfToken=null;
  const api=async(url,options={})=>{
    const method=(options.method||"GET").toUpperCase();
    if(["POST","PUT","PATCH","DELETE"].includes(method)&&!csrfToken){const tokenResponse=await fetch("/api/auth/csrf",{credentials:"same-origin"});const tokenData=await tokenResponse.json();csrfToken=tokenData.token;}
    const opts={credentials:"same-origin",...options,headers:{...(options.body instanceof FormData?{}:{"Content-Type":"application/json"}),...(["POST","PUT","PATCH","DELETE"].includes(method)?{"X-CSRF-Token":csrfToken}:{}),...(options.headers||{})}};
    const r=await fetch(url,opts);let data={};try{data=await r.json()}catch{}
    if(!r.ok)throw new Error(data.message||`Request failed (${r.status})`);
    return data;
  };
  window.api=api;
  window.escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  window.statusHTML=s=>`<span class="status ${s==="Selected"?"status-selected":s==="Rejected"?"status-rejected":s==="Shortlisted"?"status-shortlisted":""}">${escapeHTML(s)}</span>`;
  document.querySelectorAll("[data-logout]").forEach(b=>b.addEventListener("click",async()=>{try{await api("/api/auth/logout",{method:"POST",body:"{}"});location.href="/"}catch(e){alert(e.message)}}));
  document.querySelector("[data-menu]")?.addEventListener("click",()=>document.querySelector(".sidebar")?.classList.toggle("open"));
  document.querySelectorAll("[data-close-dialog]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog")?.close()));
  if(document.body.classList.contains("app-body")){
    api("/api/auth/me").then(({user})=>{
      document.querySelectorAll("[data-user-name]").forEach(e=>e.textContent=user.full_name);
      document.querySelectorAll("[data-avatar]").forEach(e=>e.textContent=(user.full_name||"U").slice(0,1).toUpperCase());
      document.querySelectorAll("[data-name]").forEach(e=>e.textContent=user.full_name.split(" ")[0]);

      // Use the role returned by the authenticated session, never a hard-coded
      // HTML data-role value, to build the correct navigation for this account.
      const role=document.body.dataset.role;
      if(role!=="any"&&role!==user.role){
        location.href=user.role==="admin"?"/admin-dashboard.html":"/user-dashboard.html";
        return;
      }
      if(role==="any") document.body.dataset.role=user.role;

      const nav=document.querySelector(".sidebar nav");
      if(nav){
        const links=user.role==="admin"?[
          ["Dashboard","/admin-dashboard.html"],
          ["My Profile","/profile.html"],
          ["Manage Jobs","/jobs.html"],
          ["All Applications","/admin-applications.html"],
          ["Students","/students.html"],
          ["Statistics","/statistics.html"]
        ]:[
          ["Dashboard","/user-dashboard.html"],
          ["My Profile","/profile.html"],
          ["Jobs Portal","/jobs.html"],
          ["My Applications","/my-applications.html"],
          ["Resume","/resume.html"],
          ["Statistics","/statistics.html"]
        ];
        nav.innerHTML=links.map(([label,href])=>`<a href="${href}">${label}</a>`).join("");
      }
      document.querySelectorAll(".sidebar nav a").forEach(a=>{
        if(a.pathname===location.pathname)a.classList.add("active");
      });
    }).catch(()=>location.href="/login.html");
  }
})();