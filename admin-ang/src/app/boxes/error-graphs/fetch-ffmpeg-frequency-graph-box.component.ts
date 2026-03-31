import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { BaseChartDirective } from 'ng2-charts';
import { CommonModule } from '@angular/common';
import { GraphBaseBoxComponent } from '../graph-base-box/graph-base-box.component';

@Component({
  selector: 'app-fetch-ffmpeg-frequency-graph-box',
  templateUrl: '../graph-base-box/graph-base-box.component.html',
  styleUrl: '../graph-base-box/graph-base-box.component.css',
  imports: [BaseChartDirective, CommonModule],
})
export class FetchFfmpegFrequencyGraphBoxComponent
  extends GraphBaseBoxComponent
  implements OnInit
{
  procedureToRun = 'FetchffmpegFrequency';
  serverUrl = environment.serverUrl;

  constructor(private http: HttpClient) {
    super();
  }

  //holds the result of each stored procedure
  queryResults = [];

  ngOnInit(): void {
    this.graphTitle = '# FFMPEG Errors by Host_Name, split by Station';
    super.ngOnInit();
    this.fetchData();
  }

  fetchData(): void {
    this.http.get<any>(`${this.serverUrl}/${this.procedureToRun}`).subscribe({
      next: (response) => {
        if (response && Array.isArray(response) && response.length >= 1) {
          // Check if response is an array of objects directly
          if (
            typeof response[0] === 'object' &&
            response[0] !== null &&
            !Array.isArray(response[0])
          ) {
            console.log('FFMPEG frequency data:', response);
            const responseObj = {
              name: this.procedureToRun,
              keys: response.length > 0 ? Object.keys(response[0]) : [],
              result: response,
            };
            this.queryResults.push(responseObj);
            this.loadChart(responseObj);
          } else if (Array.isArray(response[0]) && response[0].length > 0) {
            console.log('FFMPEG frequency data:', response[0]);
            const responseObj = {
              name: this.procedureToRun,
              keys: Object.keys(response[0][0]),
              result: response[0],
            };
            this.queryResults.push(responseObj);
            this.loadChart(responseObj);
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
        console.error(`Error fetching ${this.procedureToRun} data:`, error);
      },
    });
  }

  loadChart(object) {
    if (
      !object ||
      !object.result ||
      !Array.isArray(object.result) ||
      object.result.length === 0
    ) {
      console.error('Invalid data for FFMPEG frequency chart');
      return;
    }

    try {
      // Group data by Station
      const groupedByStation = this.groupByStation(object.result);

      // Get unique Host_Name values for x-axis
      const uniqueHostNames = [
        ...new Set(object.result.map((item) => item.Host_Name)),
      ].sort();

      if (uniqueHostNames.length === 0) {
        console.error('No host names found in data');
        return;
      }

      // Generate colors for different stations
      const stationColors = this.generateColors(
        Object.keys(groupedByStation).length
      );

      // Create a dataset for each station
      const chartDatasets = [];
      let colorIndex = 0;

      Object.entries(groupedByStation).forEach(([station, records]) => {
        const dataset = {
          label: station || 'Unknown Station',
          data: uniqueHostNames.map((hostName) => {
            const record = records.find((r) => r.Host_Name === hostName);
            return record ? record.Frequency || 0 : 0;
          }),
          backgroundColor: stationColors[colorIndex],
          borderColor: stationColors[colorIndex],
          borderWidth: 1,
          stack: 'a',
        };

        chartDatasets.push(dataset);
        colorIndex = (colorIndex + 1) % stationColors.length;
      });

      this.chartData = chartDatasets;
      this.chartLabels = uniqueHostNames;

      // Force chart update
      setTimeout(() => {
        this.refreshChart();
      }, 0);
    } catch (error) {
      console.error('Error processing FFMPEG frequency chart data:', error);
    }
  }

  private groupByStation(data: any[]): Record<string, any[]> {
    return data.reduce((acc, item) => {
      const station = item.Station || 'Unknown';
      acc[station] = acc[station] || [];
      acc[station].push(item);
      return acc;
    }, {});
  }

  private generateColors(count: number): string[] {
    // Predefined set of colors for better visibility
    const baseColors = [
      '#ff6384',
      '#36a2eb',
      '#ffce56',
      '#4bc0c0',
      '#9966ff',
      '#ff9f40',
      '#2ecc71',
      '#e74c3c',
      '#3498db',
      '#9b59b6',
      '#f1c40f',
      '#e67e22',
    ];

    // If we need more colors than our predefined set, generate random ones
    if (count <= baseColors.length) {
      return baseColors.slice(0, count);
    } else {
      return [
        ...baseColors,
        ...Array(count - baseColors.length)
          .fill(0)
          .map(() => this.getRandomColor()),
      ];
    }
  }

  private getRandomColor(): string {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  // Helper function to filter an array to only its unique values
  uniqueValues(value, index, self) {
    return self.indexOf(value) === index;
  }
}
