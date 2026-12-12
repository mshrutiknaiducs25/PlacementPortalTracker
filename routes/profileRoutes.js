const r=require("express").Router(),c=require("../controllers/profileController"),{asyncHandler}=require("../utils/helpers");
r.get("/",asyncHandler(c.getProfile));r.put("/",asyncHandler(c.updateProfile));r.put("/password",asyncHandler(c.changePassword));module.exports=r;
