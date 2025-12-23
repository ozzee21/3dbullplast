import { UserRole } from '../user.entity';

export class CreateUserDto {
  username: string;
  password: string;
  role: UserRole;
}