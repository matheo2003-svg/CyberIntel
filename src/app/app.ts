import { Component, signal } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
// ✅ HttpClientModule and interceptor providers removed from here

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink], // ✅ HttpClientModule removed
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
  providers: []                        // ✅ clean
})
export class App {
  title = signal('cyber-intelligence-ui');
}