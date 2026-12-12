const {pool}=require("../config/db");
async function studentStats(req,res){
  const id=req.session.user.id;
  const [[jobs]]=await pool.query("SELECT COUNT(*) total FROM jobs WHERE status='Open' AND deadline>=CURDATE()");
  const [[counts]]=await pool.execute("SELECT COUNT(*) total, SUM(status='Shortlisted') shortlisted, SUM(status='Selected') selected, SUM(status='Rejected') rejected FROM applications WHERE user_id=?",[id]);
  const [distribution]=await pool.execute("SELECT status,COUNT(*) value FROM applications WHERE user_id=? GROUP BY status",[id]);
  const [timeline]=await pool.execute("SELECT DATE_FORMAT(applied_at,'%Y-%m') label,COUNT(*) value FROM applications WHERE user_id=? GROUP BY label ORDER BY label",[id]);
  const [companies]=await pool.execute("SELECT j.company_name label,COUNT(*) value FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.user_id=? GROUP BY j.company_name ORDER BY value DESC LIMIT 10",[id]);
  res.json({cards:{jobs:jobs.total,applications:counts.total||0,shortlisted:counts.shortlisted||0,selected:counts.selected||0,rejected:counts.rejected||0},distribution,timeline,companies});
}
async function adminStats(req,res){
  const [[students]]=await pool.query("SELECT COUNT(*) total FROM users WHERE role='student'");
  const [[jobs]]=await pool.query("SELECT COUNT(*) total,SUM(status='Open') active FROM jobs");
  const [[apps]]=await pool.query("SELECT COUNT(*) total,SUM(status='Shortlisted') shortlisted,SUM(status='Selected') selected,SUM(status='Rejected') rejected FROM applications");
  const [distribution]=await pool.query("SELECT status,COUNT(*) value FROM applications GROUP BY status");
  const [perJob]=await pool.query("SELECT CONCAT(j.company_name,' — ',j.job_title) label,COUNT(a.id) value FROM jobs j LEFT JOIN applications a ON a.job_id=j.id GROUP BY j.id ORDER BY value DESC LIMIT 12");
  const [posting]=await pool.query("SELECT DATE_FORMAT(created_at,'%Y-%m') label,COUNT(*) value FROM jobs GROUP BY label ORDER BY label");
  res.json({cards:{students:students.total,jobs:jobs.total,active:jobs.active||0,applications:apps.total,shortlisted:apps.shortlisted||0,selected:apps.selected||0,rejected:apps.rejected||0},distribution,perJob,posting});
}
module.exports={studentStats,adminStats};
