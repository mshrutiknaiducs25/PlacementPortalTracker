const { pool } = require("../config/db");
async function listJobs(req, res) {
  const q = `%${String(req.query.q || "").slice(0,100)}%`;
  const status = req.session.user.role === "admin" ? "" : "AND j.status='Open'";
  const [rows] = await pool.execute(
    `SELECT j.*, u.full_name AS creator_name FROM jobs j LEFT JOIN users u ON u.id=j.created_by
     WHERE (j.company_name LIKE ? OR j.job_title LIKE ? OR j.location LIKE ?) ${status}
     ORDER BY j.created_at DESC`, [q,q,q]);
  res.json({ jobs: rows });
}
async function getJob(req, res) {
  const [rows] = await pool.execute("SELECT * FROM jobs WHERE id=?", [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: "Job not found." });
  res.json({ job: rows[0] });
}
function validateJob(b) {
  return b.company_name && b.job_title && b.description && Number(b.minimum_cgpa) >= 0 &&
    Number(b.minimum_cgpa) <= 10 && b.ctc && b.location && b.deadline;
}
async function createJob(req, res) {
  if (!validateJob(req.body)) return res.status(400).json({ message: "Complete all required job fields. CGPA must be between 0 and 10." });
  const b=req.body;
  const [r]=await pool.execute(
    `INSERT INTO jobs(company_name,job_title,description,minimum_cgpa,ctc,location,required_skills,eligibility,deadline,status,created_by)
     VALUES(?,?,?,?,?,?,?,?,?,'Open',?)`,
    [b.company_name,b.job_title,b.description,Number(b.minimum_cgpa),b.ctc,b.location,b.required_skills||"",b.eligibility||"",b.deadline,req.session.user.id]);
  res.status(201).json({ message:"Job posted.", id:r.insertId });
}
async function updateJob(req,res) {
  if (!validateJob(req.body)) return res.status(400).json({message:"Complete all required fields."});
  const b=req.body;
  const [r]=await pool.execute(
    `UPDATE jobs SET company_name=?,job_title=?,description=?,minimum_cgpa=?,ctc=?,location=?,required_skills=?,eligibility=?,deadline=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`,
    [b.company_name,b.job_title,b.description,Number(b.minimum_cgpa),b.ctc,b.location,b.required_skills||"",b.eligibility||"",b.deadline,b.status==="Closed"?"Closed":"Open",req.params.id]);
  if (!r.affectedRows) return res.status(404).json({message:"Job not found."});
  res.json({message:"Job updated."});
}
async function deleteJob(req,res) {
  const [r]=await pool.execute("UPDATE jobs SET status='Closed',updated_at=CURRENT_TIMESTAMP WHERE id=?",[req.params.id]);
  if (!r.affectedRows) return res.status(404).json({message:"Job not found."});
  res.json({message:"Job closed. Existing applications have been retained."});
}
module.exports={listJobs,getJob,createJob,updateJob,deleteJob};
