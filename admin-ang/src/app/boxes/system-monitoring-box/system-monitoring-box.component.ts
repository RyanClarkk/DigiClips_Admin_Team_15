import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription, forkJoin, interval, of } from 'rxjs';
import { catchError, startWith, switchMap } from 'rxjs/operators';
import { MachineStatusService } from '../../services/machine-status.service';
import { MachineStatus, StatusType } from '../../models/machine-status';
import { MACHINES } from '../../interfaces/machine';
import {
  BackendHealthResponse,
  BackendMonitoringService,
  MonitoringOverviewResponse
} from '../../services/backend-monitoring.service';

@Component({
  standalone: true,
  selector: 'app-system-monitoring-box',
  templateUrl: './system-monitoring-box.component.html',
  styleUrls: ['./system-monitoring-box.component.css'],
  imports: [CommonModule]
})
export class SystemMonitoringBoxComponent implements OnInit, OnDestroy {
  @Input() width: string = '750px';
  @Input() height: string = '300px';
  @Input() backgroundColor: string = '#4E5165';
  @Input() borderRadius: string = '15px';

  statuses: MachineStatus[] = [];
  health: BackendHealthResponse | null = null;
  overview: MonitoringOverviewResponse | null = null;
  errorMessage = '';
  tableFilter: 'all' | 'errors' = 'all';
  private sub = new Subscription();

  constructor(
    private machineStatusService: MachineStatusService,
    private backendMonitoring: BackendMonitoringService
  ) {}

  ngOnInit(): void {
    this.sub.add(this.machineStatusService.machineStatus$.subscribe((value) => {
      this.statuses = value || [];
    }));

    this.machineStatusService.fetchMachineStatus();

    this.sub.add(
      interval(30000)
        .pipe(
          startWith(0),
          switchMap(() => forkJoin({
            health: this.backendMonitoring.getHealth().pipe(
              catchError(() => of(null))
            ),
            overview: this.backendMonitoring.getOverview().pipe(
              catchError(() => of(null))
            )
          }))
        )
        .subscribe((result) => {
          if (result.health) {
            this.health = result.health;
          }
          if (result.overview) {
            this.overview = result.overview;
          }
          if (result.health || result.overview) {
            this.errorMessage = '';
          } else {
            this.errorMessage = 'Failed to load monitoring data.';
          }
        })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  refreshNow(): void {
    this.machineStatusService.fetchMachineStatus();
    forkJoin({
      health: this.backendMonitoring.getHealth().pipe(catchError(() => of(null))),
      overview: this.backendMonitoring.getOverview().pipe(catchError(() => of(null)))
    }).subscribe((result) => {
      if (result.health) {
        this.health = result.health;
      }
      if (result.overview) {
        this.overview = result.overview;
      }
      if (result.health || result.overview) {
        this.errorMessage = '';
      } else {
        this.errorMessage = 'Failed to load monitoring data.';
      }
    });
  }

  countBy(type: StatusType): number {
    return this.statuses.filter((item) => item.status === type).length;
  }

  totalHosts(): number {
    return this.statuses.length;
  }

  backendState(): string {
    return this.health?.status || '-';
  }

  dbState(): string {
    return this.health?.database?.status || '-';
  }

  backendStateClass(): string {
    const state = this.backendState().toLowerCase();
    if (state === 'healthy' || state === 'up') return 'ok';
    if (state === 'degraded' || state === 'warning') return 'warn';
    return 'bad';
  }

  dbStateClass(): string {
    const state = this.dbState().toLowerCase();
    if (state === 'up' || state === 'healthy') return 'ok';
    if (state === 'degraded' || state === 'warning') return 'warn';
    return 'bad';
  }

  overallStatus(): string {
    return this.overview?.overallStatus || '-';
  }

  errorRatePercent(): string {
    const rate = this.overview?.requests?.errorRate;
    if (rate === null || rate === undefined) return '-';
    return `${(rate * 100).toFixed(1)}%`;
  }

  hostErrorRatePercent(): string {
    const total = this.totalHosts();
    if (total <= 0) return '-';
    const hostErrorRate = this.countBy(StatusType.Error) / total;
    return `${(hostErrorRate * 100).toFixed(1)}%`;
  }

  apiErrorRateClass(): string {
    const rate = this.overview?.requests?.errorRate;
    if (rate === null || rate === undefined) return '';
    if (rate > 0.05) return 'bad';
    if (rate >= 0.01) return 'warn';
    return 'ok';
  }

  hostErrorRateClass(): string {
    const total = this.totalHosts();
    if (total <= 0) return '';
    const rate = this.countBy(StatusType.Error) / total;
    if (rate > 0.3) return 'bad';
    if (rate >= 0.1) return 'warn';
    return 'ok';
  }

  slowEndpoints() {
    return this.overview?.requests?.topSlowEndpoints?.slice(0, 3) || [];
  }

  missingConfiguredHosts(): string[] {
    const detected = new Set(
      (this.statuses || []).map((item) => String(item.host_name || '').trim().toLowerCase()).filter(Boolean)
    );

    return MACHINES
      .map((machine) => String(machine.name || '').trim())
      .filter(Boolean)
      .filter((name) => !detected.has(name.toLowerCase()));
  }

  sortedStatuses(): MachineStatus[] {
    const priority = (status: StatusType): number => {
      if (status === StatusType.Error) return 0;
      if (status === StatusType.Pending) return 1;
      if (status === StatusType.Reachable) return 2;
      return 3; // Active
    };

    return [...this.statuses].sort((a, b) => {
      const byPriority = priority(a.status) - priority(b.status);
      if (byPriority !== 0) return byPriority;
      return a.host_name.localeCompare(b.host_name);
    });
  }

  visibleStatuses(): MachineStatus[] {
    const sorted = this.sortedStatuses();
    if (this.tableFilter === 'errors') {
      return sorted.filter((machine) => machine.status === StatusType.Error);
    }
    return sorted;
  }
}
