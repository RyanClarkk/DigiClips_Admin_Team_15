import {
  Component,
  OnInit,
  AfterViewInit,
  Input,
  ElementRef,
  Renderer2,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';
import {
  BaseChartDirective,
  provideCharts,
  withDefaultRegisterables
} from 'ng2-charts';

import { ChartConfiguration, ChartOptions } from 'chart.js';
import { MediaInsightsService, MediaInsights } from '../../services/media-insights.service';

@Component({
  standalone: true,
  selector: 'app-media-analytics-box',
  imports: [CommonModule, BaseChartDirective],
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './media-analytics-box.component.html',
  styleUrls: ['./media-analytics-box.component.css']
})
export class MediaAnalyticsBoxComponent implements OnInit, AfterViewInit {

  // 🔥 Allow full dynamic control like User Growth Box
  @Input() width: string = '450px';
  @Input() height: string = '750px';
  @Input() backgroundColor: string = '#4E5165';
  @Input() borderRadius: string = '15px';

  loading = signal(true);
  data = signal<MediaInsights | null>(null);

  constructor(
    private insights: MediaInsightsService,
    private el: ElementRef,
    private renderer: Renderer2
  ) {}

  // =====================================================
  // 🔥 Apply dynamic size JUST LIKE user-status graph box
  // =====================================================
  ngAfterViewInit(): void {
    const card = this.el.nativeElement.querySelector('.analytics-card');

    if (card) {
      this.renderer.setStyle(card, 'width', this.width);
      this.renderer.setStyle(card, 'height', this.height);
      this.renderer.setStyle(card, 'background-color', this.backgroundColor);
      this.renderer.setStyle(card, 'border-radius', this.borderRadius);
      this.renderer.setStyle(card, 'overflow', 'hidden');
      this.renderer.setStyle(card, 'display', 'flex');
      this.renderer.setStyle(card, 'flex-direction', 'column');
    }
  }

  ngOnInit(): void {
    this.refresh();
  }

  // =====================================================
  // Chart configs (NO ZOOM — always scale correctly)
  // =====================================================

  doughnutLabels = ['Positive', 'Neutral', 'Negative'];
  doughnutData: ChartConfiguration<'doughnut'>['data'] = {
    labels: this.doughnutLabels,
    datasets: [{ data: [0, 0, 0] }]
  };
  doughnutOpts: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,   // 🔥 prevents zoom
    plugins: { legend: { position: 'bottom' } }
  };

  lineLabels: string[] = [];
  lineData: ChartConfiguration<'line'>['data'] = {
    labels: this.lineLabels,
    datasets: [{ data: [], label: 'Mentions', fill: false, tension: 0.35 }]
  };
  lineOpts: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
    scales: { y: { beginAtZero: true } }
  };

  barLabels: string[] = [];
  barData: ChartConfiguration<'bar'>['data'] = {
    labels: this.barLabels,
    datasets: [{ data: [], label: 'Mentions' }]
  };
  barOpts: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } }
  };

  topKeywords: { term: string; count: number }[] = [];

  // =====================================================
  // Modal system
  // =====================================================

  showModal = false;
  modalTitle = '';
  modalColumns: string[] = [];
  modalRows: any[] = [];

  refresh(): void {
    this.loading.set(true);

    this.insights.getInsights().subscribe((res) => {
      this.data.set(res);

      this.doughnutData = {
        labels: this.doughnutLabels,
        datasets: [{
          data: [
            res.sentiment.positive,
            res.sentiment.neutral,
            res.sentiment.negative
          ]
        }]
      };

      this.lineLabels = res.trend.map(t => t.label);
      this.lineData = {
        labels: this.lineLabels,
        datasets: [{
          data: res.trend.map(t => t.mentions),
          label: 'Mentions',
          fill: false,
          tension: 0.35
        }]
      };

      this.barLabels = res.stationBreakdown.map(s => s.station);
      this.barData = {
        labels: this.barLabels,
        datasets: [{
          data: res.stationBreakdown.map(s => s.mentions),
          label: 'Mentions'
        }]
      };

      this.topKeywords = res.keywords
        .sort((a, b) => b.count - a.count)
        .slice(0, 12);

      this.loading.set(false);
    });
  }

  openModal(type: string): void {
    const d = this.data();
    if (!d) return;

    this.showModal = true;

    switch (type) {
      case 'sentiment':
        this.modalTitle = 'Sentiment Details';
        this.modalColumns = ['Type', 'Count'];
        this.modalRows = [
          { Type: 'Positive', Count: d.sentiment.positive },
          { Type: 'Neutral', Count: d.sentiment.neutral },
          { Type: 'Negative', Count: d.sentiment.negative }
        ];
        break;

      case 'trend':
        this.modalTitle = 'Mentions Over Time';
        this.modalColumns = ['Month', 'Mentions'];
        this.modalRows = d.trend.map(t => ({
          Month: t.label,
          Mentions: t.mentions
        }));
        break;

      case 'keywords':
        this.modalTitle = 'Top Keywords';
        this.modalColumns = ['Keyword', 'Mentions'];
        this.modalRows = d.keywords.map(k => ({
          Keyword: k.term,
          Mentions: k.count
        }));
        break;

      case 'station':
        this.modalTitle = 'Mentions by Station';
        this.modalColumns = ['Station', 'Mentions'];
        this.modalRows = d.stationBreakdown.map(s => ({
          Station: s.station,
          Mentions: s.mentions
        }));
        break;
    }
  }

  closeModal(): void {
    this.showModal = false;
  }
}
