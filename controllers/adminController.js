const {pool}=require("../config/db");
async function dashboard(req,res){
  const [[students]]=await pool.query("SELECT COUNT(*) total FROM users WHERE role='student'");
  const [[jobs]]=await pool.query("SELECT COUNT(*) total,SUM(status='Open') active FROM jobs");
  const [[apps]]=await pool.query("SELECT COUNT(*) total,SUM(status='Shortlisted') shortlisted,SUM(status='Selected') selected FROM applications");
  const [recentStudents]=await pool.query("SELECT id,full_name,email,created_at FROM users WHERE role='student' ORDER BY created_at DESC LIMIT 5");
  const [recentJobs]=await pool.query("SELECT id,company_name,job_title,created_at FROM jobs ORDER BY created_at DESC LIMIT 5");
  const [recentApplications]=await pool.query("SELECT a.id,a.status,a.applied_at,u.full_name,j.company_name,j.job_title FROM applications a JOIN users u ON u.id=a.user_id JOIN jobs j ON j.id=a.job_id ORDER BY a.applied_at DESC LIMIT 8");
  res.json({cards:{students:students.total,jobs:jobs.total,active:jobs.active||0,applications:apps.total,shortlisted:apps.shortlisted||0,selected:apps.selected||0},recentStudents,recentJobs,recentApplications});
}
async function students(req,res){
  const q=`%${String(req.query.q||"").slice(0,100)}%`;
  const [rows]=await pool.execute("SELECT id,full_name,email,mobile,college,department,course,graduation_year,created_at FROM users WHERE role='student' AND (full_name LIKE ? OR email LIKE ? OR college LIKE ?) ORDER BY full_name",[q,q,q]);
  res.json({students:rows});
}
async function studentDetails(req,res){
  const [users]=await pool.execute("SELECT id,full_name,email,mobile,college,department,course,graduation_year,created_at FROM users WHERE id=? AND role='student'",[req.params.id]);
  if(!users.length)return res.status(404).json({message:"Student not found."});
  const [applications]=await pool.execute("SELECT a.id,a.status,a.applied_at,j.company_name,j.job_title FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.user_id=? ORDER BY a.applied_at DESC",[req.params.id]);
  res.json({student:users[0],applications});
}
module.exports={dashboard,students,studentDetails};
