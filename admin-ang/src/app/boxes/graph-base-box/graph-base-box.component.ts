import { Component, OnInit, ViewChild } from '@angular/core';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartOptions } from 'chart.js';

@Component({
  selector: 'app-graph-base-box',
  templateUrl: './graph-base-box.component.html',
  styleUrl: './graph-base-box.component.css',
  imports: [BaseChartDirective, CommonModule],
})
export class GraphBaseBoxComponent extends BoxBaseComponent implements OnInit {
  @ViewChild(BaseChartDirective) chart: BaseChartDirective | undefined;

  chartLabels = [];
  chartData = [];
  chartOptions: ChartOptions = {};
  charType = 'bar';

  graphTitle = 'Unknown Title';
  textColor = '#DBDFFE';

  ngOnInit(): void {
    this.chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: this.graphTitle,
          color: this.textColor,
          font: {
            size: 16,
          },
        },
        legend: {
          display: true,
          position: 'top',
          labels: {
            color: this.textColor,
            font: {
              size: 12,
            },
          },
        },
        tooltip: {
          enabled: true,
          mode: 'index',
          intersect: false,
        },
      },
      scales: {
        x: {
          ticks: {
            color: this.textColor,
            maxRotation: 45,
            minRotation: 45,
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.1)',
          },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: this.textColor,
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.1)',
          },
        },
      },
    };
  }

  refreshChart(): void {
    if (this.chart) {
      this.chart.update();
    }
  }
}
