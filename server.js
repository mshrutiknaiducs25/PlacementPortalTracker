require("dotenv").config();
const express=require("express");
const session=require("express-session");
const helmet=require("helmet");
const path=require("path");
const fs=require("fs");
const crypto=require("crypto");
const {pool,testConnection}=require("./config/db");
const {requireAuth}=require("./middleware/authMiddleware");
const {requireAdmin}=require("./middleware/adminMiddleware");
const app=express();
const PORT=Number(process.env.PORT||3000);
if(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32) {
  console.error("SESSION_SECRET must be set to a random value of at least 32 characters."); process.exit(1);
}
app.disable("x-powered-by");
app.use(helmet({contentSecurityPolicy:{directives:{
  defaultSrc:["'self'"],scriptSrc:["'self'","https://cdn.jsdelivr.net"],styleSrc:["'self'","'unsafe-inline'","https://fonts.googleapis.com","https://cdnjs.cloudflare.com"],
  fontSrc:["'self'","https://fonts.gstatic.com","https://cdnjs.cloudflare.com"],imgSrc:["'self'","data:"],connectSrc:["'self'"]
}}}));
app.use(express.json({limit:"1mb"}));
app.use(express.urlencoded({extended:false,limit:"1mb"}));
app.use(session({
  name:"pt.sid",secret:process.env.SESSION_SECRET,resave:false,saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production",maxAge:1000*60*60*8}
}));
app.use((req,res,next)=>{
  if(["POST","PUT","PATCH","DELETE"].includes(req.method)) {
    if(req.headers.origin) {
      const expected=`${req.protocol}://${req.get("host")}`;
      if(req.headers.origin!==expected)return res.status(403).json({message:"Request origin rejected."});
    }
    const supplied=String(req.get("x-csrf-token")||"");
    const expected=String(req.session.csrfToken||"");
    if(!supplied||!expected||supplied.length!==expected.length||!crypto.timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))
      return res.status(403).json({message:"Your security token expired. Refresh and try again."});
  }
  next();
});
// Only college email addresses can register
app.post("/api/auth/register",(req,res,next)=>{
  const email=String(req.body?.email||"").trim();
  if(!/^[^\s@]+@bmsce\.ac\.in$/i.test(email))
    return res.status(400).json({message:"Please register with your college email ending in @bmsce.ac.in."});
  next();
});
app.use("/api/auth",require("./routes/authRoutes"));
app.use("/api/profile",requireAuth,require("./routes/profileRoutes"));
app.use("/api/jobs",requireAuth,require("./routes/jobRoutes"));
app.use("/api/applications",requireAuth,require("./routes/applicationRoutes"));
app.use("/api/resume",requireAuth,require("./routes/resumeRoutes"));
app.use("/api/statistics",requireAuth,require("./routes/statisticsRoutes"));
app.use("/api/admin",requireAuth,requireAdmin,require("./routes/adminRoutes"));
app.use("/api/chatbot",requireAuth,require("./routes/chatbotRoutes"));

const views=path.join(__dirname,"views");
const publicDir=path.join(__dirname,"public");
app.use("/css",express.static(path.join(publicDir,"css")));
app.use("/js",express.static(path.join(publicDir,"js")));
app.use("/images",express.static(path.join(publicDir,"images")));
// Sends a page from views/ with the chatbot added (it only appears for logged-in users)
function sendPage(res,file,next) {
  fs.readFile(path.join(views,file),"utf8",(err,html)=>{
    if(err)return next();
    if(!html.includes("/js/chatbot.js")) {
      html=html.replace("</head>",'<link rel="stylesheet" href="/css/chatbot.css">\n</head>')
        .replace("</body>",'<script src="/js/chatbot.js" defer></script>\n</body>');
    }
    res.type("html").send(html);
  });
}
app.get("/",(_req,res,next)=>sendPage(res,"index.html",next));
const privatePages=new Set(["user-dashboard.html","admin-dashboard.html","profile.html","jobs.html","resume.html","statistics.html","my-applications.html","admin-applications.html","students.html"]);
app.get("/:page", (req,res,next)=>{
  const page=req.params.page;
  if(!/^[a-z-]+\.html$/.test(page))return next();
  if(privatePages.has(page)) {
    if(!req.session.user)return res.redirect("/login.html");
    if(["admin-dashboard.html","admin-applications.html","students.html"].includes(page)&&req.session.user.role!=="admin")return res.redirect("/user-dashboard.html");
    if(["user-dashboard.html","my-applications.html","resume.html"].includes(page)&&req.session.user.role!=="student")return res.redirect("/admin-dashboard.html");
  }
  sendPage(res,page,next);
});
app.use((req,res)=>res.status(404).json({message:"The requested resource was not found."}));
app.use((err,req,res,_next)=>{
  console.error(err);
  if(res.headersSent)return;
  res.status(500).json({message:process.env.NODE_ENV==="production"?"An unexpected server error occurred.":err.message});
});
testConnection().then(()=>app.listen(PORT,()=>console.log(`Placement Tracker running at http://localhost:${PORT}`)))
.catch(err=>{console.error("Database connection failed:",err.message);process.exit(1);});