import { NgModule } from '@angular/core';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { BrowserModule } from '@angular/platform-browser';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';
import { DashboardComponent } from './dashboard/dashboard.component';
import { AuthService } from "./services/auth.service";
import { FileUploadService } from "./services/file-upload.service";
import { LoggedInGuard } from "./guards/logged-in.guard";
import { AuthGuard } from "./guards/auth.guard";
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideCharts, withDefaultRegisterables } from "ng2-charts";
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms'; // Add this import
import { CommonModule } from '@angular/common';





@NgModule({
  declarations: [
        AppComponent,
    ],
  imports: [
    AppRoutingModule,
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    DashboardComponent,

  ],
    providers: [
        AuthService,
        LoggedInGuard,
        AuthGuard,
        FileUploadService,
        provideHttpClient(withInterceptorsFromDi()),
        provideCharts(withDefaultRegisterables())
    ],
    bootstrap: [AppComponent], })
export class AppModule { }

