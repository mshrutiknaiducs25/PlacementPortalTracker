(async()=>{
 const cards=document.querySelectorAll("[data-card]");
 if(document.querySelector("#student-cards")){
  try{
   const [stats,apps,jobs]=await Promise.all([api("/api/statistics/student"),api("/api/applications/my"),api("/api/jobs")]);
   cards.forEach(el=>{const k=el.dataset.card;if(stats.cards[k]!==undefined)el.textContent=stats.cards[k]});
   const tbody=document.querySelector("#recent-apps");
   if(tbody)tbody.innerHTML=apps.applications.slice(0,6).map(a=>`<tr><td><b>${escapeHTML(a.company_name)}</b><br><span class="muted">${escapeHTML(a.job_title)}</span></td><td>${new Date(a.applied_at).toLocaleDateString()}</td><td>${statusHTML(a.status)}</td></tr>`).join("")||'<tr><td colspan="3" class="muted">No applications yet. Explore available jobs to get started.</td></tr>';
   const target=document.querySelector("#recommended-jobs");
   if(target)target.innerHTML=jobs.jobs.slice(0,4).map(j=>`<article class="job-card"><h3>${escapeHTML(j.job_title)}</h3><b>${escapeHTML(j.company_name)}</b><p>${escapeHTML(j.location)} · ${escapeHTML(j.ctc)}</p><div class="job-meta"><span>Min CGPA ${j.minimum_cgpa}</span><span>Deadline ${escapeHTML(j.deadline)}</span></div><a class="btn btn-small" href="/jobs.html">View opportunity</a></article>`).join("")||'<p class="muted">No open jobs at the moment.</p>';
  }catch(e){console.error(e)}
 }
 const mine=document.querySelector("#my-applications");
 if(mine){try{const {applications}=await api("/api/applications/my");mine.innerHTML=applications.map(a=>`<tr><td>${escapeHTML(a.company_name)}</td><td>${escapeHTML(a.job_title)}</td><td>${new Date(a.applied_at).toLocaleDateString()}</td><td>${statusHTML(a.status)}</td></tr>`).join("")||'<tr><td colspan="4">No applications found.</td></tr>'}catch(e){mine.innerHTML=`<tr><td colspan="4">${escapeHTML(e.message)}</td></tr>`}}
})();