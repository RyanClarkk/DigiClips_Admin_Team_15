import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, catchError} from 'rxjs/operators';
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { environment } from "../../environments/environment"


@Injectable()
export class FileUploadService {

	constructor(private http: HttpClient) {
	}

	url = environment.serverUrl;

  postConfigAndCheckSuccess(config : File): Observable<boolean> {
    const formData = new FormData();
    formData.append('configFile', config);
    return this.http.post('http://localhost:8080/api/upload', formData).pipe(
      map(response => {
        // If the response is successful, return true
        return true;
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('Error during POST request:', error);
        // If an error occurs, return false
        return of(false);
      })
    );
  }
}
