import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { Result } from './models';

@Injectable({ providedIn: 'root' })
export class AnalyseService {
  private readonly http = inject(HttpClient);

  analyse(text: string): Observable<Result> {
    return this.http.post<Result>(`${environment.apiUrl}/api/analyse`, { text });
  }
}
