import ds from './data-source';
import { User, Product } from './entities';
import { hashPassword } from './auth';
async function main(){
 if(process.env.DEMO_MODE!=='true') throw new Error('Seed only allowed in local demo mode');
 await ds.initialize();
 try {
  for(const role of ['admin','viewer'] as const){
   const password=process.env[`DEMO_${role.toUpperCase()}_PASSWORD`];
   if(!password || password.length<12 || password.startsWith('replace_')) throw new Error('Set demo passwords (12+ characters)');
   const repo=ds.getRepository(User); const email=`${role}@example.test`;
   if(!await repo.findOneBy({email})) await repo.save(repo.create({email,role,passwordHash:hashPassword(password)}));
  }
  for(const [sku,name] of [['KB-001','Mechanical keyboard'],['MS-002','Wireless mouse'],['MN-003','USB-C monitor']]){
   await ds.getRepository(Product).createQueryBuilder().insert().values({sku,name,stock:0,reorderLevel:5}).orIgnore().execute();
  }
 } finally {await ds.destroy();}
}
main().catch(e=>{console.error(e);process.exit(1)});
