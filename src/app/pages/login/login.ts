import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { CommonModule } from '@angular/common';

/**
 * LoginComponent handles user authentication for the CyberIntel platform.
 *
 * Responsibilities:
 * - Collects email and password from the login form
 * - Submits credentials to the Spring Boot AuthController via AuthService
 * - Stores the returned JWT token in localStorage on success
 * - Navigates to the dashboard on successful login
 * - Displays user-friendly error messages for different failure scenarios
 * - Manages a loading state to disable the button and show a spinner during the request
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    FormsModule,    // Required for [(ngModel)] two-way binding on form fields
    RouterLink,     // Required for routerLink directive on the forgot password link
    CommonModule    // Required for *ngIf directives in the template
  ],
  templateUrl: './login.html'
})
export class LoginComponent {

  // ── Form Fields ───────────────────────────────────────────────────────────────

  /** Bound to the email input via [(ngModel)] */
  email: string = '';

  /** Bound to the password input via [(ngModel)] */
  password: string = '';

  // ── UI State ──────────────────────────────────────────────────────────────────

  /** Holds an error message shown in the red alert box below the form */
  errorMessage: string = '';

  /**
   * True while the login HTTP request is in flight.
   * Used to show a spinner on the button and prevent duplicate submissions
   * via the [disabled] binding on the submit button.
   */
  isLoading: boolean = false;

  // ── Constructor ───────────────────────────────────────────────────────────────

  constructor(
    private auth: AuthService,  // Handles the HTTP POST to /auth/login
    private router: Router      // Used to navigate to /dashboard on success
  ) {}

  // ── Login Handler ─────────────────────────────────────────────────────────────

  /**
   * Submits the login credentials to the backend and handles the response.
   *
   * The email field value is sent as 'username' because the backend's
   * AuthService looks up users by email using findByEmail().
   *
   * On success:
   * - The JWT token is saved to localStorage
   * - The AuthInterceptor will automatically attach it to all future requests
   * - The user is navigated to the dashboard
   *
   * On failure:
   * - HTTP status codes are mapped to human-readable error messages
   * - 401/403: wrong credentials
   * - 0: server is unreachable (backend not running)
   * - 500: unexpected server error
   */
  login() {
    this.errorMessage = ''; // Clear any previous error before a new attempt
    this.isLoading    = true;

    this.auth.login({
      username: this.email,   // Backend expects 'username' but we use email as identifier
      password: this.password
    }).subscribe({
      next: (res) => {
        this.isLoading = false;

        // Store the JWT token — AuthInterceptor reads this on every subsequent request
        localStorage.setItem('token', res.token);

        // Navigate to the main dashboard after successful authentication
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading = false;

        // Map HTTP status codes to user-friendly messages
        // rather than exposing raw technical errors to the user
        if (err.status === 401 || err.status === 403) {
          // Wrong email or password returned from AuthController
          this.errorMessage = 'Invalid email or password. Please try again.';
        } else if (err.status === 0) {
          // Status 0 means the request never reached the server
          // Usually means the Spring Boot backend is not running
          this.errorMessage = 'Cannot reach the server. Please check your connection.';
        } else if (err.status === 500) {
          // Unexpected server-side exception
          this.errorMessage = 'Something went wrong on our end. Please try again later.';
        } else {
          // Fallback for any other unexpected status codes
          this.errorMessage = 'Login failed. Please try again.';
        }
      }
    });
  }
}