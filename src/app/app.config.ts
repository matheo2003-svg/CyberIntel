import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'; // ✅ add this
import { HTTP_INTERCEPTORS } from '@angular/common/http';                          // ✅ add this
import { AuthInterceptor } from './interceptors/auth-interceptor';                 // ✅ add this
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi()), //  registers HttpClient + enables interceptors
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,                 //  registers your JWT interceptor
      multi: true
    }
  ]
};