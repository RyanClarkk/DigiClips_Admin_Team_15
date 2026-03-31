import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, catchError, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SystemAnalyticsService {
  private baseUrl = 'http://localhost:8080';

  constructor(private http: HttpClient) {}

  /**
   * 🔹 Unified fetch for all real-time MySQL analytics
   * Pulls directly from backend endpoints (no mock / summary)
   */
  getAllAnalytics() {
    return forkJoin({
      // 🔸 Fail-To-Record (FTR) error data
      ftrByHost: this.safe(`${this.baseUrl}/FetchErrorFrequency`),
      ftrByAdapter: this.safe(`${this.baseUrl}/FetchAdapterError`),
      ftrByYear: this.safe(`${this.baseUrl}/FetchErrorYearFreq`),
      ftrByMonth: this.safe(`${this.baseUrl}/FetchErrorYearFreq`), // keep alias for charts

      // 🔹 FFMPEG data (real frequency + detailed breakdowns)
      ffmpegFrequency: this.safe(`${this.baseUrl}/FetchffmpegFrequency`), // ✅ main real source
      ffmpegStation: this.safe(`${this.baseUrl}/FetchffmpegStationFrequency`),
      ffmpegAdapter: this.safe(`${this.baseUrl}/FetchffmpegAdapterYearrFreq`),
      ffmpegErrors: this.safe(`${this.baseUrl}/FetchffmpegErrorYearFreq`),

      // 🔸 Optional: include adapter/year for completeness
      adapterYear: this.safe(`${this.baseUrl}/FetchffmpegAdapterYearrFreq`)
    });
  }

  /**
   * Gracefully handle failed endpoints so the UI still renders.
   */
  private safe(url: string) {
    return this.http.get(url).pipe(
      catchError((err) => {
        console.error('❌ Failed to fetch from:', url, err);
        return of([]);
      })
    );
  }
}
