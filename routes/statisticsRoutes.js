const r=require("express").Router(),c=require("../controllers/statisticsController"),{asyncHandler}=require("../utils/helpers"),{requireAdmin}=require("../middleware/adminMiddleware");
r.get("/student",asyncHandler(c.studentStats));r.get("/admin",requireAdmin,asyncHandler(c.adminStats));module.exports=r;
