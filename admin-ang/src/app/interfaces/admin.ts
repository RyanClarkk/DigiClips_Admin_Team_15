export interface Admin {
  email: string;
  firstName: string;
  lastName: string;
  role: number;
  delete?: boolean;
  roleChanged?: boolean;

  isActive?: boolean;          // For user active/inactive status
  lastLogin?: string | Date;   // Fixes TS2339 error
}

export interface AdminCollection {
  admins: Admin[];
}
