import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
async function bootstrap(){
 const app=await NestFactory.create(AppModule); app.setGlobalPrefix('api');
 app.useGlobalPipes(new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true}));
 app.enableCors({origin:process.env.WEB_ORIGIN??'http://localhost:3000'});
 SwaggerModule.setup('docs',app,SwaggerModule.createDocument(app,new DocumentBuilder().setTitle('Inventory API').setVersion('1.0').addBearerAuth().build()));
 await app.listen(4000,'0.0.0.0');
}
bootstrap().catch(e=>{console.error(e);process.exit(1)});
