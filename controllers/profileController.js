const bcrypt = require("bcrypt");
const { pool } = require("../config/db");
const { publicUser } = require("../utils/helpers");

async function getProfile(req, res) {
  const [rows] = await pool.execute("SELECT id,full_name,email,mobile,college,department,course,graduation_year,role,created_at FROM users WHERE id=?", [req.session.user.id]);
  if (!rows.length) return res.status(404).json({ message: "Profile not found." });
  res.json({ profile: rows[0] });
}
async function updateProfile(req, res) {
  const { full_name, mobile, college, department, course, graduation_year } = req.body;
  if (!full_name || !mobile || !college || !department || !course || !Number.isInteger(Number(graduation_year)))
    return res.status(400).json({ message: "Complete all profile fields with valid values." });
  await pool.execute(
    "UPDATE users SET full_name=?,mobile=?,college=?,department=?,course=?,graduation_year=? WHERE id=?",
    [full_name.trim(), mobile.trim(), college.trim(), department.trim(), course.trim(), Number(graduation_year), req.session.user.id]
  );
  const [rows] = await pool.execute("SELECT id,full_name,email,mobile,college,department,course,graduation_year,role,created_at FROM users WHERE id=?", [req.session.user.id]);
  req.session.user = { ...req.session.user, ...rows[0] };
  res.json({ message: "Profile updated.", profile: rows[0] });
}
async function changePassword(req, res) {
  const { current_password, new_password } = req.body;
  if (!new_password || new_password.length < 8) return res.status(400).json({ message: "New password must be at least 8 characters." });
  const [rows] = await pool.execute("SELECT password FROM users WHERE id=?", [req.session.user.id]);
  if (!await bcrypt.compare(current_password || "", rows[0].password)) return res.status(400).json({ message: "Current password is incorrect." });
  const hash = await bcrypt.hash(new_password, 12);
  await pool.execute("UPDATE users SET password=? WHERE id=?", [hash, req.session.user.id]);
  res.json({ message: "Password changed successfully." });
}
module.exports = { getProfile, updateProfile, changePassword };
