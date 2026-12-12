const { body, param } = require("express-validator");
const registerRules = [
  body("full_name").trim().isLength({ min: 2, max: 100 }),
  body("email").trim().isEmail().normalizeEmail(),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters."),
  body("mobile").trim().matches(/^[0-9+() -]{8,20}$/),
  body("college").trim().notEmpty().isLength({ max: 150 }),
  body("department").trim().notEmpty().isLength({ max: 100 }),
  body("course").trim().notEmpty().isLength({ max: 100 }),
  body("graduation_year").isInt({ min: 2000, max: 2100 })
];
const idRule = [param("id").isInt({ min: 1 })];
module.exports = { registerRules, idRule };
