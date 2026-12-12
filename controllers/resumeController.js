const fs=require("fs/promises");
const path=require("path");
const {pool}=require("../config/db");
const {uploadDir}=require("../middleware/uploadMiddleware");
async function getResume(req,res){
  const [rows]=await pool.execute("SELECT id,original_filename,mime_type,file_size,uploaded_at,updated_at FROM resumes WHERE user_id=?",[req.session.user.id]);
  res.json({resume:rows[0]||null});
}
async function uploadResume(req,res){
  if(!req.file)return res.status(400).json({message:"Choose a PDF or DOCX file up to 5 MB."});
  const conn=await pool.getConnection();
  let oldName=null;
  try{
    await conn.beginTransaction();
    const [old]=await conn.execute("SELECT stored_filename FROM resumes WHERE user_id=? FOR UPDATE",[req.session.user.id]);
    oldName=old[0]?.stored_filename||null;
    await conn.execute(
      `INSERT INTO resumes(user_id,original_filename,stored_filename,file_path,mime_type,file_size)
       VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE original_filename=VALUES(original_filename),stored_filename=VALUES(stored_filename),
       file_path=VALUES(file_path),mime_type=VALUES(mime_type),file_size=VALUES(file_size),updated_at=CURRENT_TIMESTAMP`,
      [req.session.user.id,path.basename(req.file.originalname),req.file.filename,req.file.filename,req.file.mimetype,req.file.size]);
    await conn.commit();
    if(oldName&&oldName!==req.file.filename)await fs.unlink(path.join(uploadDir,oldName)).catch(()=>{});
    res.json({message:"Resume uploaded successfully."});
  }catch(e){await conn.rollback();await fs.unlink(req.file.path).catch(()=>{});throw e;}
  finally{conn.release();}
}
async function downloadResume(req,res){
  const [rows]=await pool.execute("SELECT original_filename,stored_filename FROM resumes WHERE user_id=?",[req.session.user.id]);
  if(!rows.length)return res.status(404).json({message:"No resume uploaded yet."});
  const file=path.join(uploadDir,rows[0].stored_filename);
  res.download(file,rows[0].original_filename,err=>{if(err&&!res.headersSent)res.status(404).json({message:"Resume file is unavailable."});});
}
async function deleteResume(req,res){
  const [rows]=await pool.execute("SELECT stored_filename FROM resumes WHERE user_id=?",[req.session.user.id]);
  if(!rows.length)return res.status(404).json({message:"No resume to delete."});
  await pool.execute("DELETE FROM resumes WHERE user_id=?",[req.session.user.id]);
  await fs.unlink(path.join(uploadDir,rows[0].stored_filename)).catch(()=>{});
  res.json({message:"Resume deleted."});
}
module.exports={getResume,uploadResume,downloadResume,deleteResume};
