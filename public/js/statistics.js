(async()=>{
 const target=document.querySelector("#stats-cards");if(!target)return;
 try{
  const admin=document.body.dataset.role==="admin";
  const d=await api(admin?"/api/statistics/admin":"/api/statistics/student");
  const labels=admin?[["students","Students"],["jobs","Job listings"],["active","Active jobs"],["applications","Applications"],["shortlisted","Shortlisted"],["selected","Selected"],["rejected","Rejected"]]:[["jobs","Available jobs"],["applications","Applications"],["shortlisted","Shortlisted"],["selected","Selected"],["rejected","Rejected"]];
  target.innerHTML=labels.map(([k,l])=>`<div class="stat-card"><small>${l}</small><strong>${d.cards[k]??0}</strong></div>`).join("");
  const make=(id,type,arr)=>{const el=document.getElementById(id);if(!el)return;new Chart(el,{type,data:{labels:arr.map(x=>x.label||x.status),datasets:[{label:"Records",data:arr.map(x=>Number(x.value)),borderWidth:2,tension:.3}]},options:{responsive:true,plugins:{legend:{display:type==="doughnut"}},scales:type==="doughnut"?{}:{y:{beginAtZero:true,ticks:{precision:0}}}}})};
  make("status-chart","doughnut",d.distribution||[]);
  make("timeline-chart","line",d.timeline||d.posting||[]);
  make("company-chart","bar",d.companies||d.perJob||[]);
  if(!(d.distribution||[]).length)document.querySelector("#stats-empty").textContent="Statistics will appear here once application activity is recorded.";
 }catch(e){document.querySelector("#stats-empty").textContent=e.message}
})();