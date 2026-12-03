import { Body, ConflictException, Controller, Get, Injectable, NotFoundException, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsString, IsUUID, Length, Max, Min } from 'class-validator';
import { DataSource, QueryFailedError } from 'typeorm';
import { Product, StockMovement } from './entities';
import { AdminGuard, AuthRequest, JwtGuard } from './auth';
export class CreateProductDto {
  @ApiProperty() @IsString() @Length(1,40) sku!: string;
  @ApiProperty() @IsString() @Length(1,120) name!: string;
  @ApiProperty() @IsInt() @Min(0) @Max(1000000) reorderLevel!: number;
}
export class MoveDto {
  @ApiProperty() @IsUUID() requestId!: string;
  @ApiProperty({enum:['IN','OUT']}) @IsIn(['IN','OUT']) direction!: 'IN'|'OUT';
  @ApiProperty() @IsInt() @Min(1) @Max(1000000) quantity!: number;
  @ApiProperty() @IsString() @Length(1,200) reason!: string;
}
export function nextBalance(stock: number, direction: 'IN'|'OUT', quantity: number) {
  const next = stock + (direction === 'IN' ? quantity : -quantity);
  if (next < 0 || next > 2147483647) throw new ConflictException('Stock balance out of range');
  return next;
}
@Injectable()
export class InventoryService {
  constructor(private readonly db: DataSource) {}
  async products(search = '', page = 1) {
    const q = this.db.getRepository(Product).createQueryBuilder('p');
    if (search) q.where('p.name ILIKE :search OR p.sku ILIKE :search',{search: `%${search.slice(0,120)}%`});
    const [items,total] = await q.orderBy('p.id','DESC').skip((page-1)*25).take(25).getManyAndCount(); return {items,total,page};
  }
  async dashboard() {
    const result = await this.db.query('SELECT count(*)::int AS products, count(*) FILTER (WHERE stock <= reorder_level)::int AS low_stock, coalesce(sum(stock),0)::text AS units FROM products');
    return result[0];
  }
  async create(dto: CreateProductDto) {
    const repo = this.db.getRepository(Product);
    try { return await repo.save(repo.create({...dto, stock:0})); }
    catch (e) { if (e instanceof QueryFailedError && (e.driverError as {code?:string}).code === '23505') throw new ConflictException('SKU already exists'); throw e; }
  }
  async history(productId: number, page: number) {
    const [items,total] = await this.db.getRepository(StockMovement).findAndCount({where:{productId},order:{id:'DESC'},skip:(page-1)*25,take:25}); return {items,total,page};
  }
  async move(productId: number, actorId: number, dto: MoveDto) {
    try {
      return await this.db.transaction('READ COMMITTED', async tx => {
        const p = await tx.findOne(Product,{where:{id:productId},lock:{mode:'pessimistic_write'}});
        if (!p) throw new NotFoundException('Product not found');
        const existing = await tx.findOneBy(StockMovement,{requestId:dto.requestId});
        if (existing) return this.replay(existing, productId, actorId, dto);
        p.stock = nextBalance(p.stock, dto.direction, dto.quantity);
        const movement = tx.create(StockMovement,{...dto,productId,actorId,balanceAfter:p.stock});
        await tx.save(p); await tx.save(movement); return {movement,replayed:false};
      });
    } catch(e) {
      // Cross-product duplicate keys may race; unique violation rolls back stock update.
      if (e instanceof QueryFailedError && (e.driverError as {code?:string}).code === '23505') {
        const existing = await this.db.getRepository(StockMovement).findOneBy({requestId:dto.requestId});
        if (existing) return this.replay(existing, productId, actorId, dto);
      }
      throw e;
    }
  }
  private replay(m: StockMovement, productId:number, actorId:number, dto:MoveDto) {
    if (m.productId !== productId || m.actorId !== actorId || m.direction !== dto.direction || m.quantity !== dto.quantity || m.reason !== dto.reason) throw new ConflictException('Request ID already used for another operation');
    return {movement:m,replayed:true};
  }
}
function pageOf(page?:string) { const n=Number(page??1); return Number.isSafeInteger(n)&&n>=1&&n<=10000?n:1; }
@ApiBearerAuth() @UseGuards(JwtGuard) @Controller('inventory')
export class InventoryController {
  constructor(private readonly svc: InventoryService) {}
  @Get('dashboard') dashboard(){return this.svc.dashboard();}
  @Get('products') products(@Query('search') search?:string,@Query('page') page?:string){return this.svc.products(typeof search==='string'?search:'',pageOf(page));}
  @Post('products') @UseGuards(AdminGuard) create(@Body() dto:CreateProductDto){return this.svc.create(dto);}
  @Get('products/:id/movements') history(@Param('id',ParseIntPipe) id:number,@Query('page') page?:string){return this.svc.history(id,pageOf(page));}
  @Post('products/:id/movements') @UseGuards(AdminGuard) move(@Param('id',ParseIntPipe) id:number,@Req() req:AuthRequest,@Body() dto:MoveDto){return this.svc.move(id,req.principal.sub,dto);}
}
