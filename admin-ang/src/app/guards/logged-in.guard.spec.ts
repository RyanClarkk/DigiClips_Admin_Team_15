import { TestBed, inject, waitForAsync } from '@angular/core/testing';
import {} from 'jasmine';

// Project components
import { LoggedInGuard } from './logged-in.guard';
import { AuthService } from "../services/auth.service";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

describe('LoggedInGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
    providers: [
        LoggedInGuard,
        AuthService,
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
    ]
});
  });

  it('should be created', inject([LoggedInGuard], (guard: LoggedInGuard) => {
    expect(guard).toBeTruthy();
  }));
});
