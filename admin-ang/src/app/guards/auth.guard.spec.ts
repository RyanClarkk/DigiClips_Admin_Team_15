import { TestBed, inject, waitForAsync } from '@angular/core/testing';
import { provideHttpClientTesting } from "@angular/common/http/testing";
import {} from 'jasmine';

// Project components
import { AuthGuard } from './auth.guard';
import { AuthService } from "../services/auth.service";
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

describe('AuthGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
    providers: [
        AuthGuard,
        AuthService,
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
    ]
});
  });

  it('should be created', inject([AuthGuard], (guard: AuthGuard) => {
    expect(guard).toBeTruthy();
  }));
});
