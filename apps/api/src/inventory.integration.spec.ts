import ds from './data-source';
import { Product, User, StockMovement } from './entities';
import { InventoryService, MoveDto } from './inventory';
import { randomUUID } from 'node:crypto';
const suite=process.env.RUN_DB_TESTS==='true'?describe:describe.skip;
suite('PostgreSQL inventory concurrency',()=>{
 let svc:InventoryService; let product:Product; let actor:User;
 beforeAll(async()=>{
  if(!process.env.POSTGRES_DB?.endsWith('_test')) throw new Error('Use dedicated test DB');
  await ds.initialize(); await ds.runMigrations(); svc=new InventoryService(ds);
 });
 beforeEach(async()=>{
  await ds.query('TRUNCATE stock_movements, products, users RESTART IDENTITY CASCADE');
  actor=await ds.getRepository(User).save({email:'admin@example.test',role:'admin',passwordHash:'unused'});
  product=await ds.getRepository(Product).save({sku:'A',name:'A',stock:5,reorderLevel:2});
 });
 afterAll(async()=>{if(ds.isInitialized)await ds.destroy();});
 const out=(quantity:number):MoveDto=>({requestId:randomUUID(),direction:'OUT',quantity,reason:'test'});
 it('serializes two withdrawals',async()=>{
  const results=await Promise.allSettled([svc.move(product.id,actor.id,out(5)),svc.move(product.id,actor.id,out(5))]);
  expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
  expect((await ds.getRepository(Product).findOneByOrFail({id:product.id})).stock).toBe(0);
  expect(await ds.getRepository(StockMovement).count()).toBe(1);
 });
 it('replays duplicate concurrently',async()=>{
  const dto=out(2); const results=await Promise.all([svc.move(product.id,actor.id,dto),svc.move(product.id,actor.id,dto)]);
  expect(results.map(r=>r.replayed).sort()).toEqual([false,true]);
  expect((await ds.getRepository(Product).findOneByOrFail({id:product.id})).stock).toBe(3);
  await expect(svc.move(product.id,actor.id,{...dto,quantity:1})).rejects.toThrow('Request ID');
 });
});
