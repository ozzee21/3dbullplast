import { IsIn, IsString, MinLength } from 'class-validator';
import { UserRole } from '../../users/user.entity';

export class RegisterDto {
  @IsString()
  username: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsIn([UserRole.OPERATOR, UserRole.MANAGER])
  role: UserRole;
}