// login.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoginComponent } from './login'; // ✅ was: Login
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('LoginComponent', () => {
  let component: LoginComponent; // ✅ was: Login
  let fixture: ComponentFixture<LoginComponent>; // ✅ was: Login

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        LoginComponent,
        HttpClientTestingModule // ✅ needed since AuthService uses HttpClient
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent); // ✅ was: Login
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});