import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { GraphBaseBoxComponent } from '../graph-base-box/graph-base-box.component';
import { BaseChartDirective } from 'ng2-charts';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-fetch-error-year-freq-box',
  templateUrl: '../graph-base-box/graph-base-box.component.html',
  styleUrl: '../graph-base-box/graph-base-box.component.css',
  imports: [BaseChartDirective, CommonModule],
})
export class FetchErrorYearFreqBoxComponent
  extends GraphBaseBoxComponent
  implements OnInit
{
  serverUrl = environment.serverUrl;

  constructor(private http: HttpClient) {
    super();
  }

  queryResults = [];

  ngOnInit(): void {
    this.graphTitle = '# Fail To Record Errors by Month';
    super.ngOnInit();
    this.fetchData();
  }

  fetchData(): void {
    this.http.get<any>(`${this.serverUrl}/FetchErrorYearFreq`).subscribe({
      next: (response) => {
        if (response && Array.isArray(response) && response.length >= 1) {
          // Check if response is an array of objects directly
          if (
            typeof response[0] === 'object' &&
            response[0] !== null &&
            !Array.isArray(response[0])
          ) {
            console.log('Error year frequency data:', response);
            const responseObj = {
              name: 'FetchErrorYearFreq',
              keys: response.length > 0 ? Object.keys(response[0]) : [],
              result: response,
            };
            this.queryResults.push(responseObj);
            this.loadChart(responseObj);
          } else if (Array.isArray(response[0]) && response[0].length > 0) {
            console.log('Error year frequency data:', response[0]);
            const responseObj = {
              name: 'FetchErrorYearFreq',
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
        console.error('Error fetching year frequency data:', error);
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
      console.error('Invalid data for year frequency chart');
      return;
    }

    try {
      // Sort data by year and month
      const sortedData = [...object.result].sort((a, b) => {
        if (a.year !== b.year) {
          return a.year - b.year;
        }
        // Handle month as string case
        const monthA =
          typeof a.month === 'string' ? this.getMonthIndex(a.month) : a.month;
        const monthB =
          typeof b.month === 'string' ? this.getMonthIndex(b.month) : b.month;
        return monthA - monthB;
      });

      const dataObj = {
        data: [],
        label: 'FTR Errors',
        backgroundColor: '#4bc0c0',
        borderColor: '#4bc0c0',
        borderWidth: 1,
      };

      const labelsObj = [];

      sortedData.forEach((element) => {
        // Format label based on month type (string or number)
        const monthLabel =
          typeof element['month'] === 'string'
            ? element['month'] // If already a string like "Apr"
            : this.getMonthName(element['month']); // Convert numeric month to name

        labelsObj.push(`${element['year']}-${monthLabel}`);
        dataObj.data.push(element['Frequency']);
      });

      this.chartData = [dataObj];
      this.chartLabels = labelsObj;

      // Force chart update
      setTimeout(() => {
        this.refreshChart();
      }, 0);
    } catch (error) {
      console.error('Error processing year frequency chart data:', error);
    }
  }

  private getMonthName(monthNumber: number): string {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    // Adjust for 0-based or 1-based month numbers
    const index =
      monthNumber >= 1 && monthNumber <= 12
        ? monthNumber - 1 // 1-based
        : monthNumber; // 0-based

    return months[index] || monthNumber.toString();
  }

  private getMonthIndex(monthName: string): number {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    return months.indexOf(monthName) + 1;
  }
}
