import { Component, AfterViewInit, Input, ElementRef, Renderer2 } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

@Component({
  standalone: true,
  selector: 'app-user-status-graph-box',
  templateUrl: './user-status-graph-box.component.html',
  styleUrls: ['./user-status-graph-box.component.css'],
  imports: [CommonModule, MatCardModule]
})
export class UserStatusGraphBoxComponent implements AfterViewInit {

  @Input() width = '650px';
  @Input() height = '480px';
  @Input() backgroundColor = '#4E5165';
  @Input() borderRadius = '12px';

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  ngAfterViewInit(): void {
    const card = this.el.nativeElement.querySelector('.chart-card');
    if (card) {
      this.renderer.setStyle(card, 'width', this.width);
      this.renderer.setStyle(card, 'height', this.height);
      this.renderer.setStyle(card, 'background-color', this.backgroundColor);
      this.renderer.setStyle(card, 'border-radius', this.borderRadius);
    }

    setTimeout(() => {
      this.renderDonutChart();
      this.renderUserGrowthChart();
    }, 200);
  }

  private renderDonutChart() {
    const canvas = document.getElementById('userStatusChart') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Verified', 'Unverified', 'Blocked'],
        datasets: [{
          data: [420, 80, 30],
          backgroundColor: ['#4CAF50', '#FFC107', '#F44336'],
          borderWidth: 1.5,
          hoverOffset: 8
        }]
      },
      options: {
        cutout: '72%',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            align: 'center',
            labels: {
              color: '#F8F9FA',
              boxWidth: 14,
              padding: 14,
              font: { size: 13, weight: 'normal' }
            }
          },
          title: {
            display: true,
            text: 'User Verification Overview',
            color: '#FFFFFF',
            font: { size: 16, weight: 'normal' },
            padding: { bottom: 10 }
          }
        },
        animation: {
          duration: 1000,
          easing: 'easeInOutQuart',
          animateRotate: true,
          animateScale: true
        }
      }
    });
  }

  private renderUserGrowthChart() {
    const canvas = document.getElementById('userGrowthChart') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const months = [
      '2025-Jan', '2025-Feb', '2025-Mar', '2025-Apr',
      '2025-May', '2025-Jun', '2025-Jul', '2025-Aug', '2025-Sep'
    ];
    const newUsers = [10, 25, 18, 32, 40, 50, 65, 70, 78];
    const totalUsers = newUsers.map((_, i) => newUsers.slice(0, i + 1).reduce((a, b) => a + b));

    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: months,
        datasets: [
          {
            label: 'New Users',
            data: newUsers,
            backgroundColor: '#29B6F6',
            borderColor: '#29B6F6',
            borderWidth: 1
          },
          {
            label: 'Total Users',
            data: totalUsers,
            type: 'line',
            borderColor: '#00E676',
            backgroundColor: '#00E676',
            borderDash: [5, 5],
            fill: false,
            tension: 0.35,
            pointRadius: 3,
            pointBackgroundColor: '#00E676'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 1200,
          easing: 'easeInOutQuart'
        },
        plugins: {
          legend: {
            position: 'bottom',
            align: 'center',
            labels: {
              color: '#F8F9FA',
              boxWidth: 14,
              padding: 14,
              font: { size: 12, weight: 'normal' }
            }
          },
          title: {
            display: true,
            text: '# User Growth by Month',
            color: '#FFFFFF',
            font: { size: 15, weight: 'normal' },
            padding: { top: 5, bottom: 5 }
          },
          subtitle: {
            display: true,
            text: 'Data for 2025',
            color: '#D6D6D6',
            font: { size: 12, style: 'italic', weight: 'normal' },
            padding: { bottom: 8 }
          },
          tooltip: {
            backgroundColor: '#1E1E1E',
            titleColor: '#FFF',
            bodyColor: '#EEE',
            borderColor: '#29B6F6',
            borderWidth: 1,
            titleFont: { size: 13, weight: 'normal' },
            bodyFont: { size: 12, weight: 'normal' }
          }
        },
        scales: {
          x: {
            ticks: {
              color: '#FFFFFF',
              font: { size: 12, weight: 'normal' },
              padding: 6
            },
            grid: { color: '#666' }
          },
          y: {
            ticks: {
              color: '#FFFFFF',
              font: { size: 12, weight: 'normal' }
            },
            grid: { color: '#666' },
            beginAtZero: true
          }
        }
      }
    });
  }
}
