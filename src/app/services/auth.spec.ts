// auth.spec.ts
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth'; // ✅ was: Auth
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('AuthService', () => {
  let service: AuthService; // ✅ was: Auth

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule] // ✅ needed since AuthService uses HttpClient
    });
    service = TestBed.inject(AuthService); // ✅ was: Auth
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});