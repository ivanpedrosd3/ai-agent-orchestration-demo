import amqp from 'amqplib';
import {setTimeout as sleep} from 'node:timers/promises';
import {createHash} from 'node:crypto';
import {connect,tx,rows,enqueue} from './db.js';
import {evaluate,mockProvider,ticketArgs} from './domain.ts';
const pool=connect();
const broker=await amqp.connect(process.env.RABBIT_URL);
broker.on('error',()=>process.exit(1));broker.on('close',()=>process.exit(1));
const publisher=await broker.createConfirmChannel(), consumer=await broker.createChannel();
for(const q of ['work','dead'])await publisher.assertQueue('agent.'+q,{durable:true});
await consumer.prefetch(1);
const hash=id=>createHash('sha256').update(ticketArgs(id)).digest('hex');
async function processTask({id,attempt}){
 await tx(pool,async c=>{
  const [task]=await rows(c,'SELECT * FROM tasks WHERE id=? FOR UPDATE',[id]);
  if(!task||task.status!=='queued'||task.attempt+1!==attempt)return;
  await rows(c,"UPDATE tasks SET status='running',attempt=? WHERE id=?",[attempt,id]);
  const [{n}]=await rows(c,"SELECT COUNT(*) n FROM messages WHERE session_id=? AND role='assistant'",[task.session_id]);
  const [previous]=await rows(c,"SELECT route FROM tasks WHERE session_id=? AND status='completed' AND id<>? ORDER BY created_at DESC,id DESC LIMIT 1",[task.session_id,id]);
  const [{used}]=await rows(c,'SELECT COALESCE(SUM(tokens),0) used FROM runs WHERE task_id=?',[id]);
  const [pending]=await rows(c,'SELECT * FROM approvals WHERE task_id=? FOR UPDATE',[id]);
  const evaluation=pending?.status==='approved'?{ok:true,value:{route:task.route,answer:task.result,tokens:0}}:await evaluate(mockProvider,{prompt:task.prompt,history:Number(n),previousRoute:previous?.route,scenario:task.scenario,attempt},Math.max(0,task.budget-Number(used)));
  async function finish(status,tokens,error=null){
   await rows(c,'INSERT INTO runs(task_id,attempt,status,tokens,error) VALUES(?,?,?,?,?)',[id,attempt,status,tokens,error]);
   await rows(c,'UPDATE tasks SET status=?,error=? WHERE id=?',[status,error,id]);
  }
  if(!evaluation.ok){
   if(evaluation.error==='tool denied')await rows(c,"INSERT INTO tool_calls(task_id,tool,outcome) VALUES(?, 'delete_all','denied')",[id]);
   if(evaluation.retry&&attempt<3){await finish('queued',evaluation.tokens,evaluation.error);await enqueue(c,id,attempt+1,'work',500);return;}
   await finish('failed',evaluation.tokens,evaluation.error);
   if(evaluation.retry)await enqueue(c,id,attempt,'dead');
   return;
  }
  const {value}=evaluation;
  if(!pending)await rows(c,"INSERT INTO tool_calls(task_id,tool,outcome) VALUES(?,'lookup_knowledge','ok')",[id]);
  await rows(c,'UPDATE tasks SET route=?,result=? WHERE id=?',[value.route,value.answer,id]);
  if(task.intent==='ticket'){
   const [approval]=await rows(c,'SELECT * FROM approvals WHERE task_id=? FOR UPDATE',[id]);
   if(!approval){await rows(c,"INSERT INTO approvals(task_id,action_name,args_hash) VALUES(?,'create_ticket',?)",[id,hash(id)]);await finish('waiting_approval',value.tokens);return;}
   if(approval.status!=='approved'||approval.action_name!=='create_ticket'||approval.args_hash!==hash(id)){await finish('failed',value.tokens,'approval invalid');return;}
   await rows(c,'INSERT INTO tickets(task_id,reference) VALUES(?,?)',[id,'DEMO-'+id.slice(0,8)]);
   await rows(c,"UPDATE approvals SET status='consumed' WHERE task_id=?",[id]);
   await rows(c,"INSERT INTO tool_calls(task_id,tool,outcome) VALUES(?,'create_ticket','ok')",[id]);
  }
  await rows(c,"INSERT INTO messages(session_id,task_id,role,body) VALUES(?,?,'assistant',?)",[task.session_id,id,value.answer]);
  await finish('completed',value.tokens);
 });
}
await consumer.consume('agent.work',async msg=>{
 if(!msg)return;
 try{const data=JSON.parse(msg.content.toString());if(typeof data.id!=='string'||!Number.isInteger(data.attempt)){consumer.ack(msg);return;}await processTask(data);consumer.ack(msg);}
 catch{consumer.nack(msg,false,true);await sleep(200);}
});
console.log('Worker and durable outbox relay ready');
while(true){
 try{const sent=await tx(pool,async c=>{
  const [item]=await rows(c,'SELECT * FROM outbox WHERE sent_at IS NULL AND due_at<=CURRENT_TIMESTAMP(3) ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED');
  if(!item)return false;
  publisher.sendToQueue('agent.'+item.destination,Buffer.from(JSON.stringify({id:item.task_id,attempt:item.attempt})),{persistent:true,contentType:'application/json',messageId:String(item.id)});
  await publisher.waitForConfirms();
  await rows(c,'UPDATE outbox SET sent_at=CURRENT_TIMESTAMP(3) WHERE id=?',[item.id]);return true;
 });if(!sent)await sleep(150);}
 catch{await sleep(500);}
}
