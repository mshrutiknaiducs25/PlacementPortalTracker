const bcrypt = require("bcrypt");
const { validationResult } = require("express-validator");
const { pool } = require("../config/db");
const { publicUser } = require("../utils/helpers");

async function register(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: "Please correct the highlighted fields.", errors: errors.array() });
  const { full_name, email, password, mobile, college, department, course, graduation_year } = req.body;
  const [existing] = await pool.execute("SELECT id FROM users WHERE email = ?", [email]);
  if (existing.length) return res.status(409).json({ message: "An account with this email already exists." });
  const hash = await bcrypt.hash(password, 12);
  await pool.execute(
    `INSERT INTO users (full_name,email,password,mobile,college,department,course,graduation_year,role)
     VALUES (?,?,?,?,?,?,?,?, 'student')`,
    [full_name, email, hash, mobile, college, department, course, Number(graduation_year)]
  );
  res.status(201).json({ message: "Registration successful. Please log in." });
}
async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
  const [rows] = await pool.execute("SELECT * FROM users WHERE email = ?", [String(email).trim().toLowerCase()]);
  if (!rows.length || !(await bcrypt.compare(password, rows[0].password)))
    return res.status(401).json({ message: "Incorrect email or password." });
  await new Promise((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
  req.session.user = publicUser(rows[0]);
  res.json({ message: "Login successful.", redirect: rows[0].role === "admin" ? "/admin-dashboard.html" : "/user-dashboard.html" });
}
function me(req, res) {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in." });
  res.json({ user: req.session.user });
}
function logout(req, res) {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ message: "Could not log out. Please try again." });
    res.clearCookie("pt.sid", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" });
    res.json({ message: "Logged out.", redirect: "/" });
  });
}
module.exports = { register, login, me, logout };
