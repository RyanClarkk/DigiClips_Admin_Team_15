import {Component, OnInit} from '@angular/core';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { MachineStatus, StatusType } from '../../models/machine-status';
import { MachineStatusService } from '../../services/machine-status.service';
import {CommonModule} from "@angular/common";

@Component({
  selector: 'app-machine-status-box',
  templateUrl: './machine-status-box.component.html',
  styleUrls: ['./machine-status-box.component.css'],
  imports: [ CommonModule ]
})

export class MachineStatusBoxComponent extends BoxBaseComponent implements OnInit {

  constructor(private machineStatusService : MachineStatusService) { super() }

  statuses: MachineStatus[] = []
  expandedRow: number | null = null;

  ngOnInit(): void {
    this.machineStatusService.machineStatus$.subscribe(value => {
      this.statuses = value;
    });

    this.machineStatusService.fetchMachineStatus()
  }

  setExpandedRow(index: number): void {
    this.expandedRow = this.expandedRow === index ? null : index;
  }

  getStatusClass(status: StatusType): string {
    switch (status) {
      case StatusType.Active:
        return 'green';
      case StatusType.Reachable:
      case StatusType.Pending:
        return 'yellow'
      default:
        return 'red';
    }
  }

    getStatusMessage(status: MachineStatus): string
    {
      switch (status.status) {
        case StatusType.Active:
          return status.host_name + " has recently reported a check in!";
        case StatusType.Reachable:
        case StatusType.Pending:
          return status.host_name + " was able to be pinged; however, it has not checked in!"
        default:
          return status.host_name + " has not checked in nor is it able to be pinged. Resolve immediately!";
      }
    }
}
