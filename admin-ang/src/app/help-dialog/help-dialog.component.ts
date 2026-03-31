// help-dialog.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {MatDialogModule} from "@angular/material/dialog";
import {MatButtonModule} from "@angular/material/button";
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-help-dialog',
  templateUrl: './help-dialog.component.html',
  styleUrls: ['./help-dialog.component.scss'],
  imports: [CommonModule, MatButtonModule, MatDialogModule]
})
export class HelpDialogComponent {
  // Access AuthService to display help sections relevant to current roles

  constructor(public auth: AuthService) {}

  // List of section names and required permissions

  allSections: string[][] = [
    ["Overview",              ""],
    ["Customer Support",      "customerSupport"],
    ["Backend Analyst",       "backendAnalyst"],
    ["Graphs",                "graphs"],
    ["Manage Administrators", "manageAdministrators"]
  ]
  currentSection: string = "Overview";

  // Filter available sections based on user permissions

  get sections(): string[] {
    return this.allSections.filter((value) => {
      var hasPermission: boolean = true;

      var permissions = value[1].split(",");
      // Require no permissions if string is empty
      if(value[1] == "") permissions = [];

      for(var permission of permissions) if(!this.auth.hasPermission(permission)) hasPermission = false;

      return hasPermission;
    }).map(value => value[0]);
  }

  // Sets the currently viewed section according to the input

  openSection(section: string): void {
    this.currentSection = section;
  }
}
