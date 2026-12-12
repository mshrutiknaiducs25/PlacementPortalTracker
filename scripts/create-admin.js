require("dotenv").config();
const bcrypt=require("bcrypt");
const {pool}=require("../config/db");
(async()=>{
  try{
    const [name,email,password,mobile]=process.argv.slice(2);
    if(!name||!email||!password||password.length<8){console.error('Usage: npm run create-admin -- "Admin Name" admin@example.com "StrongPassword8" 9876543210');process.exit(1);}
    const hash=await bcrypt.hash(password,12);
    await pool.execute(
      `INSERT INTO users(full_name,email,password,mobile,college,department,course,graduation_year,role)
       VALUES(?,?,?,?, 'Placement Office','Administration','Administrator',YEAR(CURDATE()),'admin')`,
      [name,email.toLowerCase(),hash,mobile||""]);
    console.log("Administrator account created.");
  }catch(e){console.error(e.code==="ER_DUP_ENTRY"?"That email is already registered.":e.message);process.exitCode=1;}
  finally{await pool.end();}
})();
