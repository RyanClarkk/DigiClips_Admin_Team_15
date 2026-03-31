import { Injectable } from '@angular/core';
import { Error } from '../models/error';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import {BehaviorSubject, Observable, firstValueFrom} from "rxjs";

@Injectable({
  providedIn: 'root'
})
export class ErrorsService {
  private errorSubject = new BehaviorSubject<Error[]>([]);
  public errors$: Observable<Error[]> = this.errorSubject.asObservable();

  constructor(private httpService : HttpClient) {this.fetchMachineStatus()}

  async fetchMachineStatus() {
    try {
      const rawErrorTable = await firstValueFrom(
      this.httpService.get<Array<Object>>(environment.serverUrl + "/error/recent")
      );
        let convertedErrorTable: Error[] = []
        // Convert the database to a machine status
        rawErrorTable.forEach((error) => {
          convertedErrorTable.push({
            Timestamp: error['Date_Time'],
            Hostname: error['Host_Name'],
            Station: error['Station'],
            Line: this.NullVal(error['LineNum']),
            Severity: this.NullVal(error['Severity']),
            Description: error['Error_Str']
          });
        });

        this.errorSubject.next(convertedErrorTable);
    }catch (error) {
      console.error('Error fetching error table from backend:', error);
    }
  }

  NullVal(cell: string) {
    return cell === null ? "NULL" : cell;
  }
}



