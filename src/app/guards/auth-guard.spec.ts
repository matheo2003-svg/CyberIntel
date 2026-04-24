// auth-guard.spec.ts
import { TestBed } from '@angular/core/testing';
import { CanActivateFn } from '@angular/router';
import { AuthGuard } from './auth-guard'; // ✅ was: authGuard
import { RouterTestingModule } from '@angular/router/testing';

describe('AuthGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => AuthGuard(...guardParameters)); // ✅ was: authGuard

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterTestingModule] // ✅ needed since guard uses Router
    });
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });
});