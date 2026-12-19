export type Route='sales'|'support';
export type Scenario='normal'|'retry'|'fail'|'timeout'|'unauthorized';
export type Outcome={route:Route;answer:string;tokens:number;tool:'lookup_knowledge'|'delete_all'};
export interface Provider {complete(input:{prompt:string;history:number;previousRoute?:Route;scenario:Scenario;attempt:number},signal:AbortSignal):Promise<Outcome>}
export const routeFor=(text:string):Route=>/price|plan|sales|pricing|preço|plano/i.test(text)?'sales':'support';
export const allowedTool=(name:string)=>name==='lookup_knowledge'||name==='create_ticket';
export const ticketArgs=(taskId:string)=>JSON.stringify({taskId,category:'demo_support'});
export const mockProvider:Provider={async complete({prompt,history,previousRoute,scenario,attempt},signal){
 if(scenario==='fail'||(scenario==='retry'&&attempt===1))throw new Error('transient');
 if(scenario==='timeout')await new Promise<void>((_,reject)=>{if(signal.aborted)reject(new Error('timeout'));else signal.addEventListener('abort',()=>reject(new Error('timeout')),{once:true});});
 const route=/^(and|what about|e |e quanto)/i.test(prompt)&&previousRoute?previousRoute:routeFor(prompt);
 return {route,tokens:45+Math.ceil(prompt.length/4)+history*4,tool:scenario==='unauthorized'?'delete_all':'lookup_knowledge',answer:(route==='sales'?'Demo plans: Starter and Studio. A fictional sales specialist can explain the options.':'Demo support: check your order reference and consult the fictional help center.')+(history?' Prior session context retained.':'')};
}};
export type Evaluation={ok:true;value:Outcome}|{ok:false;error:string;retry:boolean;tokens:number};
export async function evaluate(provider:Provider,input:Parameters<Provider['complete']>[0],budget:number,timeout=350):Promise<Evaluation>{
 const signal=AbortSignal.timeout(timeout);
 try{const value=await provider.complete(input,signal);if(value.tokens>budget)return {ok:false,error:'budget exceeded',retry:false,tokens:0};if(!allowedTool(value.tool)||value.tool!=='lookup_knowledge')return {ok:false,error:'tool denied',retry:false,tokens:value.tokens};return {ok:true,value};}
 catch(e){const error=e instanceof Error?e.message:'provider error';return {ok:false,error:signal.aborted?'timeout':error==='transient'?'transient':'provider error',retry:true,tokens:0};}
}
