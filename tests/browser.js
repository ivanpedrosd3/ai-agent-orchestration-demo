import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
try{const page=await browser.newPage({viewport:{width:1280,height:980}});
await page.goto('http://127.0.0.1:'+ (process.env.HOST_PORT||3007));
await page.getByLabel('Admin token').fill(process.env.ADMIN_TOKEN);
await page.getByRole('button',{name:'Sign in'}).click();
await page.getByRole('button',{name:'Create session'}).click();
await page.getByLabel('Request',{exact:true}).fill('Help with my fictional order');
await page.getByLabel('Action',{exact:true}).selectOption('ticket');
await page.getByRole('button',{name:'Queue request'}).click();
await page.getByRole('button',{name:'Approve',exact:true}).click({timeout:15000});
await page.getByText(/Ticket:/).waitFor({timeout:15000});
await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.setViewportSize({width:1280,height:980});await mkdir('artifacts',{recursive:true});await page.screenshot({path:'artifacts/dashboard.png',fullPage:true});
}catch(e){const p=browser.contexts()[0]?.pages()[0];if(p){await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/failure.png',fullPage:true});}throw e;}finally{await browser.close();}
