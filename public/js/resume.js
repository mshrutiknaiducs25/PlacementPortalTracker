(async()=>{
 const form=document.querySelector("#resume-form");if(!form)return;
 const current=document.querySelector("#resume-current"),msg=document.querySelector("#resume-message");
 async function load(){try{const {resume}=await api("/api/resume");current.innerHTML=resume?`<h2>Current resume</h2><p><b>${escapeHTML(resume.original_filename)}</b></p><p class="muted small">${(resume.file_size/1024/1024).toFixed(2)} MB · Uploaded ${new Date(resume.uploaded_at).toLocaleDateString()}</p>`:'<p class="muted">No resume uploaded yet.</p>';document.querySelector("#resume-download").disabled=!resume;document.querySelector("#resume-delete").disabled=!resume}catch(e){current.textContent=e.message}}
 form.addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(form);msg.textContent="Uploading…";try{const r=await api("/api/resume",{method:"POST",body:fd});msg.textContent=r.message;msg.classList.add("success");form.reset();load()}catch(err){msg.textContent=err.message;msg.classList.remove("success")}});
 document.querySelector("#resume-download").onclick=()=>location.href="/api/resume/download";
 document.querySelector("#resume-delete").onclick=async()=>{if(confirm("Delete your uploaded resume?")){try{const r=await api("/api/resume",{method:"DELETE"});msg.textContent=r.message;load()}catch(e){msg.textContent=e.message}}};
 load();
})();