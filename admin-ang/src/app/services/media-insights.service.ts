import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';

export interface MediaInsights {
  sentiment: { positive: number; neutral: number; negative: number };
  keywords: { term: string; count: number }[];
  trend: { label: string; mentions: number }[];
  stationBreakdown?: { station: string; mentions: number }[];
}

@Injectable({ providedIn: 'root' })
export class MediaInsightsService {
  // 👇 Use the same backend URL your index.js exposes (port 8080 by default)
  private readonly url = 'http://localhost:8080/api/media/insights';

  constructor(private http: HttpClient) {}

  /**
   * Fetches real analytics data from the backend API.
   * Falls back to mock data if the backend is offline.
   */
  getInsights() {
    return this.http.get<MediaInsights>(this.url).pipe(
      map((res) => this.normalize(res)),
      catchError((err) => {
        console.error('❌ MediaInsightsService failed to load real data:', err);
        return of(this.mock());
      })
    );
  }

  /**
   * Normalizes any backend response into a consistent MediaInsights format.
   */
  private normalize(res: any): MediaInsights {
    if (!res) return this.mock();

    const sentiment = res.sentiment ?? { positive: 0, neutral: 0, negative: 0 };

    const keywords = Array.isArray(res.keywords)
      ? res.keywords.map((k: any) => ({
          term: k.term ?? k.keyword ?? '',
          count: Number(k.count ?? 0),
        }))
      : [];

    const trend = Array.isArray(res.trend)
      ? res.trend.map((t: any) => ({
          label: t.label ?? t.month ?? '',
          mentions: Number(t.mentions ?? 0),
        }))
      : [];

    const stationBreakdown = Array.isArray(res.stationBreakdown)
      ? res.stationBreakdown.map((s: any) => ({
          station: s.station ?? '',
          mentions: Number(s.mentions ?? 0),
        }))
      : [];

    return { sentiment, keywords, trend, stationBreakdown };
  }

  /**
   * Mock data for local frontend testing
   * (Only used when backend fails or is unavailable)
   */
  private mock(): MediaInsights {
    return {
      sentiment: { positive: 0, neutral: 0, negative: 0 },
      keywords: [
        { term: 'demo.local', count: 5 },
        { term: 'backend.offline', count: 3 },
      ],
      trend: [
        { label: '2025-09', mentions: 2 },
        { label: '2025-10', mentions: 3 },
      ],
      stationBreakdown: [
        { station: 'pending', mentions: 1 },
        { station: 'approved', mentions: 1 },
      ],
    };
  }
}
