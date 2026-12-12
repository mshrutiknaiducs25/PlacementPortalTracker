function requireAuth(req, res, next) {
  if (!req.session.user) {
    if (req.path.startsWith("/api/")) return res.status(401).json({ message: "Please log in to continue." });
    return res.redirect("/login.html");
  }
  next();
}
module.exports = { requireAuth };
