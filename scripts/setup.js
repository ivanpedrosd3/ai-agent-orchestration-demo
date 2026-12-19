import {randomBytes} from 'node:crypto';import {writeFile} from 'node:fs/promises';
const keys=['DB_PASSWORD','MYSQL_ROOT_PASSWORD','ADMIN_TOKEN','RABBIT_PASSWORD'];
try{await writeFile('.env',keys.map(k=>k+'='+randomBytes(32).toString('hex')).join('\n')+'\nHOST_PORT=3007\n',{mode:0o600,flag:'wx'});console.log('Local demo credentials generated. Read .env locally; never share.');}catch(e){if(e.code!=='EEXIST')throw e;console.log('Existing .env preserved.');}
