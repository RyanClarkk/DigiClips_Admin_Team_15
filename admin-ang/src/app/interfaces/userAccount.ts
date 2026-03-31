export interface UserAccount {
  email: string;
  firstName: string;
  lastName: string;
  isVerified: number;
  isBlocked: number;
  accept: boolean; // whether user will be unblocked
  delete: boolean; // whether user will be deleted
  clear: boolean;  // whether user will be blocked
}

export interface AdminAccount {
  email: string;
  firstName: string;
  lastName: string;
  role: number;
}

export interface UserCollection {
  verifiedUsers: UserAccount[];
  unverifiedUsers: UserAccount[];
  adminUsers: AdminAccount[];
  blockedUsers?: UserAccount[]; //  optional field for blocked users
}

export interface Admin {
  adminUsers: AdminAccount[];
}
