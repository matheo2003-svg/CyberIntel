// src/app/services/ai.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AiService {
  private aiUrl = 'http://localhost:5000';

  constructor(private http: HttpClient) {}

  getPredictions(): Observable<any> {
    return this.http.get(`${this.aiUrl}/predict`);
  }
}