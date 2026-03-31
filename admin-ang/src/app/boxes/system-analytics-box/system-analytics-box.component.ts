import { Component, OnInit, AfterViewInit, Input, ElementRef, Renderer2, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { SystemAnalyticsService } from '../../services/system-analytics.service';

Chart.register(...registerables);

@Component({
  standalone: true,
  selector: 'app-system-analytics-box',
  imports: [CommonModule],
  templateUrl: './system-analytics-box.component.html',
  styleUrls: ['./system-analytics-box.component.css']
})
export class SystemAnalyticsBoxComponent implements OnInit, AfterViewInit {

  /** Added so dashboard.component.html can control size */
  @Input() width = '600px';
  @Input() height = '450px';
  @Input() backgroundColor = '#4E5165';
  @Input() borderRadius = '15px';

  loading = signal(true);
  charts: any = {};
  rawData: any;
  lastUpdated = '';

  constructor(
    private system: SystemAnalyticsService,
    private el: ElementRef,
    private renderer: Renderer2
  ) {}

  ngOnInit() {
    this.fetchData();
  }

  /** Apply dynamic size like other components */
  ngAfterViewInit() {
    const card = this.el.nativeElement.querySelector('.analytics-card');

    if (card) {
      this.renderer.setStyle(card, 'width', this.width);
      this.renderer.setStyle(card, 'height', this.height);
      this.renderer.setStyle(card, 'background-color', this.backgroundColor);
      this.renderer.setStyle(card, 'border-radius', this.borderRadius);
      this.renderer.setStyle(card, 'overflow', 'hidden'); // prevent canvas overflow
    }

    setTimeout(() => {
      if (this.rawData) this.renderStackedChart(this.rawData);
    }, 400);
  }

  /** Fetch real backend analytics */
  private fetchData() {
    this.system.getAllAnalytics().subscribe({
      next: (data) => {
        console.log('Real MySQL analytics received:', data);
        this.rawData = data;
        this.lastUpdated = new Date().toLocaleString();
        this.loading.set(false);

        setTimeout(() => this.renderStackedChart(data), 200);
      },
      error: (err) => {
        console.error('Failed to load analytics:', err);
        this.loading.set(false);
      }
    });
  }

  /** 🔹 Helper: merge duplicate Station rows */
  private sumByStation(records: any[]): Record<string, number> {
    return records.reduce((acc, r) => {
      const key = r.Station;
      const val = Number(r.Frequency || 0);
      acc[key] = (acc[key] || 0) + val;
      return acc;
    }, {} as Record<string, number>);
  }

  /**  Build the complete stacked bar + trend chart */
  private renderStackedChart(data: any) {
    const canvas = document.getElementById('systemSummary') as HTMLCanvasElement;
    if (!canvas) return;

    // Combine duplicates
    const ffmpeg = this.sumByStation(data.ffmpegFrequency || []);
    const ftr = this.sumByStation(data.ftrByHost || []);
    const adapter = this.sumByStation(data.ffmpegAdapter || []);

    // Unique stations
    const stations = Array.from(
      new Set([...Object.keys(ffmpeg), ...Object.keys(ftr), ...Object.keys(adapter)])
    );

    // Values
    const ffmpegValues = stations.map(s => ffmpeg[s] || 0);
    const ftrValues = stations.map(s => ftr[s] || 0);
    const adapterValues = stations.map(s => adapter[s] || 0);
    const totalValues = stations.map(
      (_, i) => ffmpegValues[i] + ftrValues[i] + adapterValues[i]
    );

    if (this.charts['systemSummary']) this.charts['systemSummary'].destroy();

    this.charts['systemSummary'] = new Chart(canvas, <ChartConfiguration<'bar' | 'line'>>{
      type: 'bar',
      data: {
        labels: stations,
        datasets: [
          {
            label: 'FFMPEG Errors',
            data: ffmpegValues,
            backgroundColor: '#00b4d8cc',
            borderColor: '#0077b6',
            borderWidth: 1.5,
            stack: 'errors'
          },
          {
            label: 'Fail-To-Record Errors',
            data: ftrValues,
            backgroundColor: '#ffb703cc',
            borderColor: '#f48c06',
            borderWidth: 1.5,
            stack: 'errors'
          },
          {
            label: 'Adapter Errors',
            data: adapterValues,
            backgroundColor: '#90be6dcc',
            borderColor: '#43aa8b',
            borderWidth: 1.5,
            stack: 'errors'
          },
          {
            type: 'line',
            label: 'Total Error Trend',
            data: totalValues,
            borderColor: '#ffffff',
            borderWidth: 3,
            tension: 0.4,
            fill: false,
            pointRadius: 5,
            pointHoverRadius: 7
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,  // ★ important for dynamic sizing!
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#fff' }
          },
          title: {
            display: true,
            text: '# Combined System Error Trend (Live MySQL Data)',
            color: '#fff',
            font: { size: 16, weight: 'bold' }
          }
        },
        scales: {
          x: {
            stacked: true,
            ticks: { color: '#ccc' },
            grid: { color: 'rgba(255,255,255,0.1)' }
          },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: { color: '#ccc' },
            grid: { color: 'rgba(255,255,255,0.1)' }
          }
        }
      }
    });
  }
}
