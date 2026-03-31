import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface BackendHealthResponse {
  status: 'healthy' | 'degraded' | string;
  api: {
    status: 'up' | string;
    hostname: string;
    uptimeSeconds: number;
    pid: number;
    nodeVersion: string;
    timestamp: string;
  };
  database: {
    status: 'up' | 'down' | string;
    responseTimeMs: number;
    error: string | null;
  };
  memory: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
    arrayBuffers: number;
  };
}

export interface MonitoringEndpointMetric {
  path: string;
  count: number;
  errorCount: number;
  errorRate: number;
  avgMs: number;
  maxMs: number;
  lastStatus: number;
  lastSeenAt: string | null;
}

export interface MonitoringOverviewResponse {
  overallStatus: 'healthy' | 'degraded' | 'critical' | string;
  generatedAt: string;
  uptimeSeconds: number;
  services: {
    api: { status: string };
    database: { status: string; responseTimeMs: number; error: string | null };
    subscriberAlerts: {
      status: string;
      running: boolean;
      intervalMs: number | null;
      lastRunAt: string | null;
      lastSuccessAt: string | null;
      lastError: string | null;
    };
    email: { status: string; host: string | null; usingEnvCredentials: boolean };
    uploads: { status: string; path: string };
  };
  requests: {
    startedAt: string;
    totalRequests: number;
    totalErrors: number;
    errorRate: number;
    topSlowEndpoints: MonitoringEndpointMetric[];
    topErrorEndpoints: MonitoringEndpointMetric[];
  };
}

@Injectable({
  providedIn: 'root'
})
export class BackendMonitoringService {
  private readonly baseUrl = environment.serverUrl;

  constructor(private http: HttpClient) {}

  getHealth(): Observable<BackendHealthResponse> {
    return this.http.get<BackendHealthResponse>(`${this.baseUrl}/monitoring/health`);
  }

  getOverview(): Observable<MonitoringOverviewResponse> {
    return this.http.get<MonitoringOverviewResponse>(`${this.baseUrl}/monitoring/overview`);
  }
}
