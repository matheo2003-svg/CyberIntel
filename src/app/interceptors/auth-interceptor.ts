import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent
} from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * AuthInterceptor automatically attaches the JWT Bearer token to every
 * outgoing HTTP request made by the Angular application.
 *
 * This eliminates the need to manually add the Authorization header in
 * every service method. Any request to the Spring Boot API will
 * automatically carry the token as long as it exists in localStorage.
 *
 * Registered globally in app.config.ts via HTTP_INTERCEPTORS so it
 * intercepts all HttpClient calls across the entire application.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  /**
   * Intercepts every outgoing HTTP request before it is sent.
   *
   * Flow:
   * 1. Read the JWT token from localStorage
   * 2. If a token exists, clone the request and add the Authorization header
   *    (requests are immutable in Angular — they must be cloned to be modified)
   * 3. If no token exists (e.g. on the login page), pass the request through unchanged
   *
   * @param req  the outgoing HTTP request
   * @param next the next handler in the interceptor chain
   * @returns    an Observable of the HTTP event stream
   */
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {

    // Retrieve the JWT token stored after successful login
    const token = localStorage.getItem('token');

    if (token) {
      // Clone the request — HttpRequest objects are immutable and cannot be modified directly
      // Attach the Authorization header in the "Bearer <token>" format expected by JwtFilter
      const cloned = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
      return next.handle(cloned); // Forward the modified request
    }

    // No token available — forward the original request unchanged
    // This applies to public endpoints like /auth/login and /auth/register
    return next.handle(req);
  }
}