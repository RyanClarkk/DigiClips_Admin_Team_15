import { Injectable } from '@angular/core';
import {  MACHINES } from '../interfaces/machine';
import { MachineStatus, StatusType} from '../models/machine-status';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import {BehaviorSubject, firstValueFrom, Observable} from "rxjs";

@Injectable({
  providedIn: 'root'
})
export class MachineStatusService {
  private machineStatusSubject = new BehaviorSubject<MachineStatus[]>([]);
  public machineStatus$: Observable<MachineStatus[]> = this.machineStatusSubject.asObservable();
  private fetchVersion = 0;

  constructor(private httpService : HttpClient) {this.fetchMachineStatus()}

  async fetchMachineStatus() {
    const currentVersion = ++this.fetchVersion;
    try {
      const checkInStatus = await firstValueFrom(
      this.httpService.get<Array<Object>>(environment.serverUrl + "/GetMachineCheckInStatus")
      );
      const deduped = this.buildDedupedStatuses(checkInStatus || []);

      // Resolve ping statuses for non-active hosts and publish one stable snapshot.
      const pingTargets = deduped.filter((machine) => machine.status === StatusType.Pending);
      const pingResults = await Promise.all(
        pingTargets.map(async (machine) => {
          const online = await this.pingMachine(machine.host_name);
          return {
            host: machine.host_name,
            status: online ? StatusType.Reachable : StatusType.Error
          };
        })
      );

      const statusByHost = new Map<string, StatusType>(pingResults.map((item) => [item.host, item.status]));
      const finalized = deduped.map((machine) => ({
        host_name: machine.host_name,
        status: machine.status === StatusType.Pending
          ? (statusByHost.get(machine.host_name) ?? StatusType.Error)
          : machine.status
      }));

      // Ignore stale requests if a newer refresh has already started.
      if (currentVersion !== this.fetchVersion) {
        return;
      }
      this.machineStatusSubject.next(finalized);
    } catch (error) {
      console.error('Error fetching dashboard procedures:', error);
    }
  }

  private buildDedupedStatuses(rawRows: Array<Object>): MachineStatus[] {
    const byHost = new Map<string, StatusType>();

    rawRows.forEach((machine) => {
      const host = String(machine['Host_name'] ?? '').trim();
      if (!host) return;

      const isCheckedIn = String(machine['Status'] ?? '').trim() === "1";
      const candidate = isCheckedIn ? StatusType.Active : StatusType.Pending;
      const existing = byHost.get(host);

      // "Active" wins for duplicate host rows; otherwise keep Pending for ping resolution.
      if (existing === undefined || existing !== StatusType.Active) {
        byHost.set(host, candidate);
      }
    });

    return Array.from(byHost.entries())
      .map(([host_name, status]) => ({ host_name, status }))
      .sort((a, b) => a.host_name.localeCompare(b.host_name));
  }

  async pingMachine(machineName: string) : Promise<boolean> {
    let returnVal = false

    try {
      let ip = ""
      MACHINES.forEach((machine) => {if(machineName === machine.name) { ip = machine.ip; }})

      // If we don't have the IP stored then provide a warning to developers
      if(ip !== "")
      {
        const response = await firstValueFrom(
          this.httpService.post(environment.serverUrl + "/ping", { "ip": ip })
          
        );
        returnVal = response['message'].includes('Got response');

      } else {
        console.warn('Error unable to find ip for machine: ' + machineName)
      }

      // Get ping response

    } catch (error) {
      console.error('Error fetching dashboard procedures:', error);
    }

    return returnVal;
  }
}

