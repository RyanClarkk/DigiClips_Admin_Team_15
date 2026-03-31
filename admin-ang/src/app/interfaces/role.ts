export interface Role {
  id: number;
  name: string;
  permissions: string;
  delete?: boolean;
  nameModified?: boolean;
  permissionsModified?: boolean;
}

export interface RoleCollection {
	roles: Role[]
}