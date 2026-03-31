import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { BaseChartDirective } from 'ng2-charts';
import { CommonModule } from '@angular/common';
import { GraphBaseBoxComponent } from '../graph-base-box/graph-base-box.component';

@Component({
  selector: 'app-fetch-adapter-error-box',
  templateUrl: '../graph-base-box/graph-base-box.component.html',
  styleUrl: '../graph-base-box/graph-base-box.component.css',
  imports: [BaseChartDirective, CommonModule],
})
export class FetchAdapterErrorBoxComponent
  extends GraphBaseBoxComponent
  implements OnInit
{
  serverUrl = environment.serverUrl;

  constructor(private http: HttpClient) {
    super();
  }

  //holds the result of each stored procedure
  queryResults = [];

  ngOnInit(): void {
    this.graphTitle = '# Fail To Record Errors by Adapter_No';
    super.ngOnInit();
    this.fetchData();
  }

  fetchData(): void {
    this.http.get<any>(`${this.serverUrl}/FetchAdapterError`).subscribe({
      next: (response) => {
        if (response && Array.isArray(response) && response.length >= 1) {
          // Check if response is an array of objects directly
          if (typeof response[0] === 'object' && response[0] !== null && !Array.isArray(response[0])) {
            console.log('Adapter error data:', response);
            const responseObj = {
              name: 'FetchAdapterError',
              keys: response.length > 0 ? Object.keys(response[0]) : [],
              result: response,
            };
            this.queryResults.push(responseObj);
            this.loadChart(responseObj);
          } else if (Array.isArray(response[0])) {
            console.log('Adapter error data:', response[0]);
            const responseObj = {
              name: 'FetchAdapterError',
              keys: response[0].length > 0 ? Object.keys(response[0][0]) : [],
              result: response[0],
            };
            this.queryResults.push(responseObj);
            this.loadChart(responseObj);
          } else {
            console.error('Unexpected data structure for first element:', response[0]);
          }
        } else {
          console.error('Unexpected response structure:', response);
        }
      },
      error: (error) => {
        console.error('Error fetching adapter error data:', error);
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
      console.error('Invalid data for chart');
      return;
    }

    try {
      var dataObj = {
        data: [],
        label: 'Frequency',
        backgroundColor: this.getRandomColorArray(object.result.length),
      };
      var labelsObj = [];

      object.result.forEach((element) => {
        if (
          element['Adaptor_No'] !== undefined &&
          element['Frequency'] !== undefined
        ) {
          labelsObj.push(element['Adaptor_No']);
          dataObj.data.push(element['Frequency']);
        }
      });

      this.chartData = [dataObj];
      this.chartLabels = labelsObj;

      // Force chart update
      setTimeout(() => {
        this.refreshChart();
      }, 0);
    } catch (error) {
      console.error('Error processing adapter error chart data:', error);
    }
  }

  // Generate array of random colors for chart
  private getRandomColorArray(count: number): string[] {
    const colors = [];
    for (let i = 0; i < count; i++) {
      colors.push(this.getRandomColor());
    }
    return colors;
  }

  private getRandomColor(): string {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }
}
