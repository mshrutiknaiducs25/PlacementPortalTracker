const { pool } = require("../config/db");
const statuses = ["Applied","Under Review","Shortlisted","Interview Scheduled","Selected","Rejected"];
async function apply(req,res) {
  const jobId=Number(req.body.job_id);
  if (!Number.isInteger(jobId)||jobId<1) return res.status(400).json({message:"Choose a valid job."});
  const [users]=await pool.execute("SELECT graduation_year FROM users WHERE id=?",[req.session.user.id]);
  const [jobs]=await pool.execute("SELECT * FROM jobs WHERE id=?",[jobId]);
  if (!jobs.length) return res.status(404).json({message:"Job not found."});
  const job=jobs[0];
  if (job.status!=="Open" || new Date(job.deadline+"T23:59:59") < new Date()) return res.status(400).json({message:"This job is closed or its deadline has passed."});
  const cgpa=Number(req.body.cgpa);
  if (!Number.isFinite(cgpa) || cgpa < Number(job.minimum_cgpa)) return res.status(400).json({message:`You are not eligible. Minimum CGPA required: ${job.minimum_cgpa}. Enter your verified CGPA in the application.`});
  try {
    await pool.execute("INSERT INTO applications(user_id,job_id,status) VALUES(?,?,'Applied')",[req.session.user.id,jobId]);
    res.status(201).json({message:"Application submitted successfully."});
  } catch(e) {
    if(e.code==="ER_DUP_ENTRY") return res.status(409).json({message:"You have already applied for this job."});
    throw e;
  }
}
async function myApplications(req,res) {
  const [rows]=await pool.execute(
    `SELECT a.id,a.status,a.applied_at,a.updated_at,j.company_name,j.job_title,j.location,j.ctc
     FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.user_id=? ORDER BY a.applied_at DESC`,
    [req.session.user.id]);
  res.json({applications:rows});
}
async function allApplications(req,res) {
  const [rows]=await pool.execute(
    `SELECT a.id,a.status,a.applied_at,a.updated_at,u.full_name,u.email,j.company_name,j.job_title
     FROM applications a JOIN users u ON u.id=a.user_id JOIN jobs j ON j.id=a.job_id ORDER BY a.applied_at DESC`);
  res.json({applications:rows,statuses});
}
async function getApplication(req,res) {
  const sql=req.session.user.role==="admin"
    ? `SELECT a.*,u.full_name,u.email,j.company_name,j.job_title FROM applications a JOIN users u ON u.id=a.user_id JOIN jobs j ON j.id=a.job_id WHERE a.id=?`
    : `SELECT a.*,j.company_name,j.job_title FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.id=? AND a.user_id=?`;
  const args=req.session.user.role==="admin"?[req.params.id]:[req.params.id,req.session.user.id];
  const [rows]=await pool.execute(sql,args);
  if(!rows.length)return res.status(404).json({message:"Application not found."});
  res.json({application:rows[0]});
}
async function updateStatus(req,res) {
  const {status,remarks=""}=req.body;
  if(!statuses.includes(status))return res.status(400).json({message:"Invalid application status."});
  const conn=await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows]=await conn.execute("SELECT status FROM applications WHERE id=? FOR UPDATE",[req.params.id]);
    if(!rows.length){await conn.rollback();return res.status(404).json({message:"Application not found."});}
    const old=rows[0].status;
    await conn.execute("UPDATE applications SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",[status,req.params.id]);
    await conn.execute("INSERT INTO application_status_history(application_id,old_status,new_status,changed_by,remarks) VALUES(?,?,?,?,?)",
      [req.params.id,old,status,req.session.user.id,String(remarks).slice(0,500)]);
    await conn.commit();
    res.json({message:"Application status updated."});
  } catch(e){await conn.rollback();throw e;} finally{conn.release();}
}
module.exports={apply,myApplications,allApplications,getApplication,updateStatus};
