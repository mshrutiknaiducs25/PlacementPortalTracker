function requireStudent(req, res, next) {
  if (!req.session.user || req.session.user.role !== "student")
    return res.status(403).json({ message: "Student access required." });
  next();
}
module.exports = { requireStudent };
