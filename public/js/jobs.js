(async()=>{
 const list=document.querySelector("#job-list");if(!list)return;

 // Wait for the authenticated session. The previous code checked
 // data-role="any" before the session request completed, so Admins were
 // incorrectly treated as Students and never saw the Add Job controls.
 let user;
 try {
  ({user}=await api("/api/auth/me"));
 } catch (error) {
  list.innerHTML=`<p class="muted">${escapeHTML(error.message)}</p>`;
  return;
 }
 const admin=user.role==="admin";
 document.body.dataset.role=user.role;
 document.querySelector("#job-admin-tools")?.classList.toggle("hidden",!admin);
 document.querySelector("#apply-dialog")?.classList.toggle("hidden",admin);
 if(admin) document.querySelector(".page-intro .muted").textContent="Create, update, and manage job listings for students.";
 const dialog=document.querySelector("#job-dialog"),form=document.querySelector("#job-form"),applyDialog=document.querySelector("#apply-dialog");
 async function load(q=""){
  list.innerHTML='<p class="muted">Loading jobs…</p>';
  try{const {jobs}=await api(`/api/jobs?q=${encodeURIComponent(q)}`);
   list.innerHTML=jobs.map(j=>`<article class="job-card"><div class="panel-heading"><span class="status">${escapeHTML(j.status)}</span>${admin?`<button class="icon-btn edit-job" data-id="${j.id}">Edit</button>`:""}</div><h3>${escapeHTML(j.job_title)}</h3><b>${escapeHTML(j.company_name)}</b><p>${escapeHTML(j.description)}</p><div class="job-meta"><span>⌖ ${escapeHTML(j.location)}</span><span>CTC ${escapeHTML(j.ctc)}</span><span>Min CGPA ${j.minimum_cgpa}</span></div><p><b>Skills:</b> ${escapeHTML(j.required_skills||"Not specified")}</p><p><b>Deadline:</b> ${escapeHTML(j.deadline)}</p>${admin?`<button class="btn btn-outline btn-small close-job" data-id="${j.id}">${j.status==="Open"?"Close listing":"Close / retain listing"}</button>`:`<button class="btn btn-small apply-job" data-id="${j.id}" data-title="${escapeHTML(j.job_title)}" ${j.status!=="Open"?"disabled":""}>Apply now →</button>`}</article>`).join("")||'<p class="muted">No matching job listings found.</p>';
   list.querySelectorAll(".apply-job").forEach(b=>b.onclick=()=>{document.querySelector('[name="job_id"]').value=b.dataset.id;document.querySelector("#apply-job-name").textContent=b.dataset.title;applyDialog.showModal()});
   list.querySelectorAll(".edit-job").forEach(b=>b.onclick=async()=>{const {job}=await api(`/api/jobs/${b.dataset.id}`);Object.entries(job).forEach(([k,v])=>{if(form.elements[k])form.elements[k].value=v??""});document.querySelector("#job-form-title").textContent="Edit job";dialog.showModal()});
   list.querySelectorAll(".close-job").forEach(b=>b.onclick=async()=>{if(confirm("Close this job listing? Existing applications will remain.")){try{await api(`/api/jobs/${b.dataset.id}`,{method:"DELETE"});load(document.querySelector("#job-search").value)}catch(e){alert(e.message)}}});
  }catch(e){list.innerHTML=`<p class="muted">${escapeHTML(e.message)}</p>`}
 }
 document.querySelector("#job-search-btn").onclick=()=>load(document.querySelector("#job-search").value);
 document.querySelector("#job-clear").onclick=()=>{document.querySelector("#job-search").value="";load()};
 document.querySelector("#job-search").addEventListener("keydown",e=>{if(e.key==="Enter")load(e.target.value)});
 document.querySelector("#add-job-btn")?.addEventListener("click",()=>{form.reset();form.elements.id.value="";document.querySelector("#job-form-title").textContent="Add a job";dialog.showModal()});
 form?.addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form)),id=d.id;delete d.id;const method=id?"PUT":"POST",url=id?`/api/jobs/${id}`:"/api/jobs";try{await api(url,{method,body:JSON.stringify(d)});dialog.close();load()}catch(err){document.querySelector("#job-form-message").textContent=err.message}});
 if(!admin) document.querySelector("#apply-form")?.addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));d.job_id=Number(d.job_id);d.cgpa=Number(d.cgpa);const m=document.querySelector("#apply-message");try{const r=await api("/api/applications",{method:"POST",body:JSON.stringify(d)});m.textContent=r.message;m.classList.add("success");setTimeout(()=>{applyDialog.close();e.currentTarget.reset()},900)}catch(err){m.textContent=err.message;m.classList.remove("success")}});
 load();
})();