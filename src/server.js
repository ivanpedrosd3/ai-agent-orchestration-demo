import express from 'express';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {resolve} from 'node:path';
import {z} from 'zod';
import {connect,rows,tx,enqueue} from './db.js';
const pool=connect(),app=express();app.disable('x-powered-by');
if(!process.env.ADMIN_TOKEN||process.env.ADMIN_TOKEN.length<32)throw new Error('Run npm run setup');
app.use(express.json({limit:'12kb'}));
app.get('/health',async(_req,res)=>{try{await pool.query('SELECT 1');res.json({ok:true});}catch{res.status(503).json({ok:false});}});
app.use('/api',(req,res,next)=>{const a=Buffer.from(req.get('authorization')||''),b=Buffer.from('Bearer '+process.env.ADMIN_TOKEN);if(a.length!==b.length||!timingSafeEqual(a,b))return res.status(401).json({error:'Unauthorized'});res.set('Cache-Control','no-store');next();});
const sessionSchema=z.object({label:z.string().trim().min(1).max(100)}).strict();
const taskSchema=z.object({sessionId:z.uuid(),prompt:z.string().trim().min(1).max(1000),intent:z.enum(['reply','ticket']),scenario:z.enum(['normal','retry','fail','timeout','unauthorized']),budget:z.number().int().min(1).max(1000)}).strict();
const parse=(schema,req,res)=>{const v=schema.safeParse(req.body);if(!v.success){res.status(400).json({error:'Invalid input'});return null;}return v.data;};
app.get('/api/state',async(_req,res)=>{
 const result={};for(const [key,query] of Object.entries({sessions:'SELECT * FROM sessions ORDER BY created_at DESC LIMIT 100',tasks:'SELECT * FROM tasks ORDER BY created_at DESC,id DESC LIMIT 100',runs:'SELECT * FROM runs ORDER BY id DESC LIMIT 300',tools:'SELECT * FROM tool_calls ORDER BY id DESC LIMIT 300',approvals:'SELECT * FROM approvals',tickets:'SELECT * FROM tickets',messages:'SELECT * FROM messages ORDER BY id DESC LIMIT 300'}))result[key]=await rows(pool,query);
 res.json(result);
});
app.post('/api/sessions',async(req,res)=>{const data=parse(sessionSchema,req,res);if(!data)return;const id=randomUUID();await rows(pool,'INSERT INTO sessions(id,label) VALUES(?,?)',[id,data.label]);res.status(201).json({id});});
app.post('/api/tasks',async(req,res)=>{const data=parse(taskSchema,req,res);if(!data)return;const id=randomUUID();const created=await tx(pool,async c=>{
 const [s]=await rows(c,'SELECT id FROM sessions WHERE id=?',[data.sessionId]);if(!s)return false;
 await rows(c,'INSERT INTO tasks(id,session_id,prompt,intent,scenario,budget) VALUES(?,?,?,?,?,?)',[id,data.sessionId,data.prompt,data.intent,data.scenario,data.budget]);
 await rows(c,"INSERT INTO messages(session_id,task_id,role,body) VALUES(?,?,'user',?)",[data.sessionId,id,data.prompt]);
 await enqueue(c,id,1);return true;
 });res.status(created?201:404).json(created?{id}:{error:'Session not found'});});
app.post('/api/tasks/:id/decision',async(req,res)=>{
 const data=parse(z.object({decision:z.enum(['approve','reject'])}).strict(),req,res);if(!data)return;
 const ok=await tx(pool,async c=>{
 const [task]=await rows(c,'SELECT * FROM tasks WHERE id=? FOR UPDATE',[req.params.id]);if(!task||task.status!=='waiting_approval')return false;
 const [approval]=await rows(c,'SELECT * FROM approvals WHERE task_id=? FOR UPDATE',[task.id]);if(!approval||approval.status!=='pending')return false;
 const approve=data.decision==='approve';
 await rows(c,'UPDATE approvals SET status=? WHERE task_id=?',[approve?'approved':'rejected',task.id]);
 await rows(c,'UPDATE tasks SET status=? WHERE id=?',[approve?'queued':'cancelled',task.id]);if(approve)await enqueue(c,task.id,task.attempt+1);
 return true;
 });res.status(ok?200:409).json(ok?{ok:true}:{error:'No pending approval'});
});
app.use('/api',(_req,res)=>res.status(404).json({error:'Not found'}));
app.use(express.static(resolve('dist')));
app.use((_err,_req,res,_next)=>res.status(500).json({error:'Request failed'}));
app.listen(3000,process.env.HOST||'127.0.0.1',()=>console.log('Agent dashboard ready'));
