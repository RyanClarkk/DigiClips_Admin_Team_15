import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {BaseChartDirective} from "ng2-charts";
import {CommonModule} from "@angular/common";
import {GraphBaseBoxComponent} from "../graph-base-box/graph-base-box.component";
import {ErrorsService} from "../../services/errors.service";
import { Error } from '../../models/error';

@Component({
  selector: 'app-fetch-adapter-error-box',
  templateUrl: '../graph-base-box/graph-base-box.component.html',
  styleUrl: '../graph-base-box/graph-base-box.component.css',
  imports: [BaseChartDirective, CommonModule]
})
export class FetchAdapterErrorBoxComponent extends GraphBaseBoxComponent implements OnInit
{
  serverUrl = environment.serverUrl;

  constructor(private http: HttpClient) {
    super();
  }

  //holds the result of each stored procedure
  queryResults = [];
  //holds the different graph titles
  graphTitles = ['# Fail To Record Errors by Adapter_No'];
  //holds
  errorData: Error[] = [];

  ngOnInit(): void {
	let errorService = new ErrorsService(this.http);
	errorService.fetchMachineStatus();
	errorService.errors$.subscribe({
		next: (errors) => {
			this.errorData = errors;
			console.log('Fetch successful');
		},
		error: (err) => {
			console.error('Error occurred while fetching errors:', err);
		}
	});


	//something is unexpected with the SP response
	console.error('not single response? todo'); //this is the case if we calling a SP that updates/alters the table, not fetch data?
  }

  fetchAdapterError(){
	let graphData = new Map()
	for(let i = 0; i < this.errorData.length; i++){
		let error = this.errorData[i]
		let errorStr = error["Error_Str"]
		let idx = errorStr.indexOf("adapter") + 7
		let key = "a" + idx
		if (graphData.has(key)){
			graphData[key] = graphData[key] + 1
		} else{
			graphData[key] = 1
		}
	}
	var responseObj = {
		name: 'FetchAdapterError',
		keys: graphData.keys(),
		result: graphData.values(),
	};

	this.queryResults.push(responseObj);
    console.log(responseObj);
	this.loadChart(responseObj);
  }

  loadChart(object) {
    var dataObj = { "data": [], "label": "Frequency" };
    var labelsObj = [];

    object.result.forEach(element => {
      labelsObj.push(element["Adaptor_No"]);
      dataObj.data.push(element["Frequency"]);
    });

    this.chartData = [dataObj];
    this.chartLabels = labelsObj;
  }
}




