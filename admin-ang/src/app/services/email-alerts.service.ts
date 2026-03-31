import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { MediaOptions } from './media-options-state.service';

export interface EmailAlertConfig {
  keywords: string;
  subjects?: string;
  frequency: string;
  options: MediaOptions | null;
  savedAt: string;
  lastSentAt?: string | null;
  lastSendStatus?: string | null;
  lastSendError?: string | null;
}

export interface DeliveryHistoryItem {
  sentAt: string;
  status: 'success' | 'failed' | string;
  severity: string;
  host: string;
  message: string;
  frequency: string;
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class EmailAlertsService {
  private readonly baseUrl = `${environment.serverUrl}/api/subscriber`;

  constructor(private http: HttpClient, private auth: AuthService) { }

  private authParams(): HttpParams {
    return new HttpParams()
      .set('email', this.auth.getEmail() || '')
      .set('token', this.auth.getToken() || '');
  }

  private authPayload() {
    const email = this.auth.getEmail();
    const token = this.auth.getToken();
    if (!email || !token) {
      throw new Error('Not authenticated');
    }
    return { email, token };
  }

  getOptions(): Observable<MediaOptions | null> {
    return this.http.get<MediaOptions>(`${this.baseUrl}/options`, { params: this.authParams() }).pipe(
      catchError((error) => {
        if (error.status === 404) {
          return of(null);
        }
        return throwError(() => error);
      })
    );
  }

  saveOptions(options: MediaOptions): Observable<any> {
    const auth = this.authPayload();
    return this.http.post(`${this.baseUrl}/options`, {
      ...auth,
      options
    });
  }

  getAlert(): Observable<EmailAlertConfig | null> {
    return this.http.get<EmailAlertConfig>(`${this.baseUrl}/alert`, { params: this.authParams() }).pipe(
      catchError((error) => {
        if (error.status === 404) {
          return of(null);
        }
        return throwError(() => error);
      })
    );
  }

  saveAlert(alert: Omit<EmailAlertConfig, 'savedAt'>): Observable<any> {
    const auth = this.authPayload();
    return this.http.post(`${this.baseUrl}/alert`, {
      ...auth,
      alert
    });
  }

  sendTestAlert(): Observable<any> {
    const auth = this.authPayload();
    return this.http.post(`${this.baseUrl}/alert/test`, auth);
  }

  getAlertHistory(): Observable<DeliveryHistoryItem[]> {
    return this.http.get<{ history: DeliveryHistoryItem[] }>(`${this.baseUrl}/alert/history`, { params: this.authParams() }).pipe(
      map((res) => Array.isArray(res?.history) ? res.history : []),
      catchError((error) => {
        if (error.status === 404) {
          return of([]);
        }
        return throwError(() => error);
      })
    );
  }

  clearAlertHistory(): Observable<any> {
    const auth = this.authPayload();
    return this.http.delete(`${this.baseUrl}/alert/history`, {
      body: auth
    });
  }
}
