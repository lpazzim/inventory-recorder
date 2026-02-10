import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';

@Injectable()
export class SupabaseJwtGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const header = req.headers['authorization'] as string | undefined;

    if (!header?.startsWith('Bearer '))
      throw new UnauthorizedException('Missing Bearer token');

    const token = header.slice('Bearer '.length);
    try {
      const payload = jwt.verify(token, env('SUPABASE_JWT_SECRET'));
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
