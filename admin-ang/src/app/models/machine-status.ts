export enum StatusType {
    Active,
    Reachable,
    Pending,
    Error
}

export class MachineStatus {
    host_name: string;
    status: StatusType;
}
