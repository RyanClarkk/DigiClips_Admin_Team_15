import { Role } from "../interfaces/role"

export class User {
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  time: number;
  token?: string;
}