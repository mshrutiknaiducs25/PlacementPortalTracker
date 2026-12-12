const r=require("express").Router(),c=require("../controllers/adminController"),{asyncHandler}=require("../utils/helpers");
r.get("/dashboard",asyncHandler(c.dashboard));r.get("/students",asyncHandler(c.students));r.get("/students/:id",asyncHandler(c.studentDetails));module.exports=r;
