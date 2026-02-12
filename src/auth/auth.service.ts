import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(private readonly supabase: SupabaseService) {}

  async register(dto: RegisterDto) {
    // 1) cria usuário no Supabase Auth COM senha (hash fica no Supabase)
    const { data, error } = await this.supabase.anon.auth.signUp({
      email: dto.email,
      password: dto.password,
    });

    if (error) throw new BadRequestException(error.message);
    if (!data.user) throw new BadRequestException('User not created');

    // 2) cria profile no banco (admin)
    const { error: profileError } = await this.supabase.admin
      .from('profiles')
      .insert({
        id: data.user.id,
        email: dto.email,
        full_name: dto.fullName ?? null,
      });

    if (profileError) throw new BadRequestException(profileError.message);

    // Observação importante:
    // - Se email confirmation estiver ON, data.session pode ser null (usuário precisa confirmar email)
    return {
      userId: data.user.id,
      email: dto.email,
      session: data.session ?? null,
      requiresEmailConfirmation: data.session === null,
    };
  }

  async login(dto: LoginDto) {
    const { data, error } = await this.supabase.anon.auth.signInWithPassword({
      email: dto.email,
      password: dto.password,
    });

    if (error) throw new UnauthorizedException('Invalid credentials');

    // (opcional) bloqueio por soft delete:
    // se quiser bloquear login de usuário deletado, cheque o profile aqui
    const { data: profile } = await this.supabase.admin
      .from('profiles')
      .select('deleted_at,is_active')
      .eq('id', data.user.id)
      .single();

    if (profile?.deleted_at || profile?.is_active === false) {
      throw new UnauthorizedException('User disabled');
    }

    return {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresIn: data.session.expires_in,
      user: { id: data.user.id, email: data.user.email },
    };
  }
}
