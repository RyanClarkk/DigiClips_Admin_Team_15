import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { BaseChartDirective } from 'ng2-charts';
import { CommonModule } from '@angular/common';
import { GraphBaseBoxComponent } from '../graph-base-box/graph-base-box.component';

@Component({
  selector: 'app-fetch-ffmpeg-adapter-year-freq-graph-box',
  templateUrl: '../graph-base-box/graph-base-box.component.html',
  styleUrl: '../graph-base-box/graph-base-box.component.css',
  imports: [BaseChartDirective, CommonModule],
})
export class FetchFfmpegAdapterYearFreqGraphBoxComponent
  extends GraphBaseBoxComponent
  implements OnInit
{
  procedureToRun = 'FetchffmpegAdapterYearrFreq';
  serverUrl = environment.serverUrl;

  constructor(private http: HttpClient) {
    super();
  }

  queryResults = [];

  ngOnInit(): void {
    this.graphTitle = '# FFMPEG Errors by Year, Split by Adapter Type';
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
            console.log('FFMPEG adapter year frequency data:', response);
            const responseObj = {
              name: this.procedureToRun,
              keys: response.length > 0 ? Object.keys(response[0]) : [],
              result: response,
            };
            this.queryResults.push(responseObj);
            this.loadChart(responseObj);
          } else if (Array.isArray(response[0]) && response[0].length > 0) {
            console.log('FFMPEG adapter year frequency data:', response[0]);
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
      console.error('Invalid data for FFMPEG adapter year frequency chart');
      return;
    }

    try {
      const dataObjArr = [];
      const uniqueYears = [
        ...new Set(object.result.map((item) => item.year)),
      ].sort();

      if (uniqueYears.length === 0) {
        console.error('No year data found');
        return;
      }

      // Group data by adapter type
      const groupedByAdapter = this.groupByAdapterType(object.result);

      // Generate distinct colors for each adapter type
      const adapterColors = this.generateColors(
        Object.keys(groupedByAdapter).length
      );

      // Create a dataset for each adapter type
      let colorIndex = 0;
      Object.entries(groupedByAdapter).forEach(([adapterType, records]) => {
        const dataset = {
          label: adapterType || 'Unknown Adapter',
          data: uniqueYears.map((year) => {
            const record = records.find((r) => r.year === year);
            return record ? record.Frequency || 0 : 0;
          }),
          backgroundColor: adapterColors[colorIndex],
          borderColor: adapterColors[colorIndex],
          borderWidth: 1,
          stack: 'a',
        };

        dataObjArr.push(dataset);
        colorIndex = (colorIndex + 1) % adapterColors.length;
      });

      this.chartData = dataObjArr;
      this.chartLabels = uniqueYears.map((year) => year.toString());

      // Force chart update
      setTimeout(() => {
        this.refreshChart();
      }, 0);
    } catch (error) {
      console.error(
        'Error processing FFMPEG adapter year frequency chart data:',
        error
      );
    }
  }

  private groupByAdapterType(data: any[]): Record<string, any[]> {
    return data.reduce((acc, item) => {
      const adapterType = item.Adapter_Type || 'Unknown';
      acc[adapterType] = acc[adapterType] || [];
      acc[adapterType].push(item);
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

  uniqueValues(value, index, self) {
    return self.indexOf(value) === index;
  }
}
