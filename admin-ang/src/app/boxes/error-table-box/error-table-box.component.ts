import { Component, OnInit } from '@angular/core';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { Error } from "../../models/error";
import { ErrorsService } from '../../services/errors.service';
import { BaseChartDirective } from "ng2-charts";
import {CommonModule} from "@angular/common";
import {FormsModule} from "@angular/forms";

@Component({
  selector: 'app-error-table-box',
  templateUrl: './error-table-box.component.html',
  styleUrls: ['./error-table-box.component.css'],
  imports: [ CommonModule, FormsModule ]
})

export class ErrorTableBoxComponent extends BoxBaseComponent implements OnInit {
  sortBy = "";
  sortOrder: 'asc' | 'desc' = 'desc';
  expandedRow: number | null = null;
  errors: Error[] = [];
  combined_errors = {};
  fields = ["Hostname", "Station", "Line", "Severity"];

  constructor(private service: ErrorsService) { super(); }

  ngOnInit(): void {
    this.service.errors$.subscribe(value => {
      this.errors = value;
      this.sortBy = this.fields.length === 0 ? '' : this.fields[0];
      this.filterErrors()
    });

    this.service.fetchMachineStatus()
  }

  // create a dictionary from error list
  combineErrors(errors, combine_on) {
    let combined_errors = {};

    // add errors
    for (let i = 0; i < errors.length; i++) {

      // if first instance of error initialize a new list
      if (!combined_errors[errors[i][combine_on]]) {
        combined_errors[errors[i][combine_on]] = [];
      }

      // push a new error to the appropriate dictionary location
      combined_errors[errors[i][combine_on]].push(errors[i]);
    }

    // add the dictionary keys to the dictionary for convenience and sort the keys
    combined_errors["keys"] = Object.keys(combined_errors).sort();

    return combined_errors;
  }

  filterErrors() {
    this.combined_errors = this.combineErrors(this.errors, this.sortBy);
  }

  toggleRow(index: number) {
    this.expandedRow = this.expandedRow === index ? null : index;
  }

  sortErrorsByDate(errors: any[]): any[] {
    return errors.sort((a, b) => {
      const dateA = new Date(a.Timestamp); // Adjust the property name if needed
      const dateB = new Date(b.Timestamp);
      return dateB.getTime() - dateA.getTime(); // Ascending order
    });
  }

  toggleSort() {
    this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
  }

  sortErrorsByCount(errors: any[]) {
    return errors.sort((a, b) => {
      const countA = this.combined_errors[a]?.length || 0;
      const countB = this.combined_errors[b]?.length || 0;

      return this.sortOrder === 'asc' ? countA - countB : countB - countA; // Ascending or Descending
    });
  }
}
