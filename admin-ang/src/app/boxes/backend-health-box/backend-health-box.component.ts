import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { interval, of, Subscription } from 'rxjs';
import { catchError, startWith, switchMap } from 'rxjs/operators';
import { BackendHealthResponse, BackendMonitoringService } from '../../services/backend-monitoring.service';

@Component({
  standalone: true,
  selector: 'app-backend-health-box',
  templateUrl: './backend-health-box.component.html',
  styleUrls: ['./backend-health-box.component.css'],
  imports: [CommonModule]
})
export class BackendHealthBoxComponent implements OnInit, OnDestroy {
  @Input() width: string = '400px';
  @Input() height: string = '300px';
  @Input() backgroundColor: string = '#4E5165';
  @Input() borderRadius: string = '15px';

  health: BackendHealthResponse | null = null;
  loading = true;
  errorMessage = '';
  private refreshSub?: Subscription;

  constructor(private backendMonitoring: BackendMonitoringService) {}

  ngOnInit(): void {
    this.refreshSub = interval(30000)
      .pipe(
        startWith(0),
        switchMap(() => this.backendMonitoring.getHealth().pipe(
          catchError((error) => {
            this.errorMessage = error?.error?.database?.error || error?.error?.message || 'Failed to fetch backend health.';
            this.loading = false;
            return of(null);
          })
        ))
      )
      .subscribe((health) => {
        if (health) {
          this.health = health;
          this.errorMessage = '';
        }
        this.loading = false;
      });
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  refreshNow(): void {
    this.loading = true;
    this.backendMonitoring.getHealth().pipe(
      catchError((error) => {
        this.errorMessage = error?.error?.database?.error || error?.error?.message || 'Failed to fetch backend health.';
        this.loading = false;
        return of(null);
      })
    ).subscribe((health) => {
      if (health) {
        this.health = health;
        this.errorMessage = '';
      }
      this.loading = false;
    });
  }

  formatUptime(seconds: number): string {
    if (!seconds && seconds !== 0) return '-';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}h ${m}m ${s}s`;
  }

  formatMb(bytes: number): string {
    if (!bytes && bytes !== 0) return '-';
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }
}

