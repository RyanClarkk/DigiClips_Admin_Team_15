import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { BaseChartDirective } from 'ng2-charts';
import { CommonModule } from '@angular/common';
import { GraphBaseBoxComponent } from '../graph-base-box/graph-base-box.component';

@Component({
  selector: 'app-fetch-error-frequency-box',
  templateUrl: '../graph-base-box/graph-base-box.component.html',
  styleUrl: '../graph-base-box/graph-base-box.component.css',
  imports: [BaseChartDirective, CommonModule],
})
export class FetchErrorFrequencyBoxComponent
  extends GraphBaseBoxComponent
  implements OnInit
{
  serverUrl = environment.serverUrl;

  constructor(private http: HttpClient) {
    super();
  }

  ngOnInit(): void {
    this.graphTitle = '# Fail To Record Errors by Host_Name, split by Station';
    super.ngOnInit();
    this.fetchData();
  }

  fetchData(): void {
    this.http.get<any>(`${this.serverUrl}/FetchErrorFrequency`).subscribe({
      next: (response) => {
        if (response && Array.isArray(response) && response.length >= 1) {
          // Check if response is an array of objects directly
          if (
            typeof response[0] === 'object' &&
            response[0] !== null &&
            !Array.isArray(response[0])
          ) {
            this.loadChart(response);
          } else if (Array.isArray(response[0])) {
            this.loadChart(response[0]);
          } else {
            console.error(
              'Unexpected data structure for first element:',
              response[0]
            );
          }
        } else {
          console.error('Unexpected response structure:', response);
        }
      },
      error: (error) => {
        console.error('Error fetching data:', error);
      },
    });
  }

  private loadChart(data: any[]): void {
    if (!data || data.length === 0) {
      console.error('No data to display');
      return;
    }

    try {
      const groupedByStation = this.groupBy(data, 'Station');
      const uniqueHostNames = [...new Set(data.map((item) => item.Host_Name))];

      if (uniqueHostNames.length === 0) {
        console.error('No host names found in data');
        return;
      }

      // Create dataset for each station
      this.chartData = Object.entries(groupedByStation).map(
        ([station, records]) => {
          const dataset = {
            label: station || 'Unknown Station',
            data: uniqueHostNames.map((hostName) => {
              const record = records.find((r) => r.Host_Name === hostName);
              return record ? record.Frequency || 0 : 0;
            }),
            backgroundColor: this.getRandomColor(),
            stack: 'a',
          };
          return dataset;
        }
      );

      this.chartLabels = uniqueHostNames;

      // Force chart update
      setTimeout(() => {
        this.refreshChart();
      }, 0);
    } catch (error) {
      console.error('Error processing chart data:', error);
    }
  }

  // Generate random color for chart datasets
  private getRandomColor(): string {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  private groupBy<T>(array: T[], key: keyof T): Record<string, T[]> {
    return array.reduce((acc, item) => {
      const group = item[key] as unknown as string;
      acc[group] = acc[group] || [];
      acc[group].push(item);
      return acc;
    }, {} as Record<string, T[]>);
  }
}
