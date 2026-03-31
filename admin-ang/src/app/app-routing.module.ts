import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { LoginComponent } from './login/login.component'
import { DashboardComponent } from './dashboard/dashboard.component'
import { LoggedInGuard } from "./guards/logged-in.guard";
import { AuthGuard } from "./guards/auth.guard";
import { OptionsComponent } from './options/options.component';
import { EmailAlertsComponent } from './email-alerts/email-alerts.component';
import { SubscriberGuard } from './guards/subscriber.guard';
import { SearchComponent } from './search/search.component';
import { UpgradeComponent } from './upgrade/upgrade.component';
const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [LoggedInGuard]
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'search',
    component: SearchComponent
  },
  {
    path: 'option',
    component: OptionsComponent
  },
  {
    path: 'emailalerts',
    component: EmailAlertsComponent,
    canActivate: [SubscriberGuard]
  },
  {
    path: 'upgrade',
    component: UpgradeComponent
  },
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: '**',
    component: LoginComponent
  }

];

@NgModule({
  imports: [RouterModule.forRoot(routes, { enableTracing: true })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
