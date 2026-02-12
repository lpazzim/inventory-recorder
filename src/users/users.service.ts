import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { UpdateMeDto } from './dto/update-me.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';

@Injectable()
export class UsersService {
  constructor(private readonly supabase: SupabaseService) {}

  async me(userId: string) {
    const { data, error } = await this.supabase.admin
      .from('profiles')
      .select('id,email,full_name,is_active,deleted_at,created_at,updated_at')
      .eq('id', userId)
      .single();

    if (error) throw new NotFoundException('Profile not found');
    if (data.deleted_at) throw new NotFoundException('User deleted');
    return data;
  }

  async updateMe(userId: string, dto: UpdateMeDto) {
    const { data, error } = await this.supabase.admin
      .from('profiles')
      .update({ full_name: dto.fullName ?? null })
      .eq('id', userId)
      .is('deleted_at', null)
      .select('id,email,full_name,updated_at')
      .single();

    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async updatePassword(userId: string, dto: UpdatePasswordDto) {
    // altera senha no Supabase Auth (admin)
    const { data, error } = await this.supabase.admin.auth.admin.updateUserById(
      userId,
      {
        password: dto.newPassword,
      },
    );

    if (error) throw new BadRequestException(error.message);
    return { updated: true, userId: data.user.id };
  }

  async softDelete(userId: string) {
    // 1) soft delete no profile
    const { error } = await this.supabase.admin
      .from('profiles')
      .update({ is_active: false, deleted_at: new Date().toISOString() })
      .eq('id', userId)
      .is('deleted_at', null);

    if (error) throw new BadRequestException(error.message);

    // 2) “bloquear” usuário no Auth para impedir novos logins (produção recomendado)
    // opção A: ban por longuíssimo período (depende do plano/feature)
    // opção B: setar uma metadata e bloquear no login (já fazemos checagem no login)
    await this.supabase.admin.auth.admin.updateUserById(userId, {
      user_metadata: { disabled: true },
    });

    return { deleted: true };
  }
}
