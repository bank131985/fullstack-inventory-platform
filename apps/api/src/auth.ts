import { Body, CanActivate, Controller, ExecutionContext, Injectable, Post, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEmail, IsString, MaxLength } from 'class-validator';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { Repository } from 'typeorm';
import { Role, User } from './entities';
import { Request } from 'express';
export const hashPassword = (password: string) => {
  const salt = randomBytes(16).toString('hex'); return salt + ':' + scryptSync(password, salt, 64).toString('hex');
};
function verify(password: string, stored: string) {
  const [salt, hash] = stored.split(':'); const expected = Buffer.from(hash, 'hex');
  return expected.length === 64 && timingSafeEqual(expected, scryptSync(password, salt, 64));
}
export type Principal = { sub: number; role: Role };
export type AuthRequest = Request & { principal: Principal };
class LoginDto { @IsEmail() email!: string; @IsString() @MaxLength(128) password!: string; }
@Controller('auth')
export class AuthController {
  constructor(@InjectRepository(User) private readonly users: Repository<User>, private readonly jwt: JwtService) {}
  @Post('login') async login(@Body() dto: LoginDto) {
    const user = await this.users.findOneBy({email: dto.email.toLowerCase()});
    if (!user || !verify(dto.password, user.passwordHash)) throw new UnauthorizedException('Invalid credentials');
    return { token: await this.jwt.signAsync({sub: user.id, role: user.role}), role: user.role };
  }
}
@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, @InjectRepository(User) private readonly users: Repository<User>) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthRequest>(); const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException();
    let claims: Principal;
    try { claims = await this.jwt.verifyAsync<Principal>(token); } catch { throw new UnauthorizedException(); }
    const user = await this.users.findOneBy({id: claims.sub});
    if (!user) throw new UnauthorizedException();
    req.principal = {sub: user.id, role: user.role}; return true;
  }
}
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    if (ctx.switchToHttp().getRequest<AuthRequest>().principal?.role !== 'admin') throw new ForbiddenException();
    return true;
  }
}
