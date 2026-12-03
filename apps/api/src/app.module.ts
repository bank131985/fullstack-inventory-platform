import { Module, Controller, Get } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { options } from './data-source';
import { User } from './entities';
import { AuthController, AdminGuard, JwtGuard } from './auth';
import { InventoryController, InventoryService } from './inventory';
@Controller() class HealthController { @Get('health') health(){return {status:'ok'};} }
@Module({imports:[TypeOrmModule.forRoot(options),TypeOrmModule.forFeature([User]),JwtModule.registerAsync({useFactory:()=>{
  const secret=process.env.JWT_SECRET; if (!secret || secret.length<32 || secret.startsWith('replace_')) throw new Error('Set a strong JWT_SECRET');
  return {secret,signOptions:{expiresIn:'1h'}};
}})],controllers:[HealthController,AuthController,InventoryController],providers:[InventoryService,JwtGuard,AdminGuard]})
export class AppModule {}
