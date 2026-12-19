import mysql from 'mysql2/promise';
export const connect=()=>mysql.createPool({host:process.env.DB_HOST||'127.0.0.1',user:'demo',password:process.env.DB_PASSWORD,database:'agent_demo',connectionLimit:10});
export async function tx(pool,fn){const c=await pool.getConnection();try{await c.beginTransaction();const result=await fn(c);await c.commit();return result;}catch(e){await c.rollback();throw e;}finally{c.release();}}
export const rows=async(c,sql,args=[]) => (await c.execute(sql,args))[0];
export const enqueue=(c,id,attempt,destination='work',delay=0)=>rows(c,'INSERT INTO outbox(task_id,attempt,destination,due_at) VALUES(?,?,?,TIMESTAMPADD(MICROSECOND,?,CURRENT_TIMESTAMP(3)))',[id,attempt,destination,delay*1000]);
