import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api';
import { Category, NewRequest, Person, RequestUpdate, ServiceRequest, Stats } from './models';

// All REST calls for service requests. Every method returns an Observable.
@Injectable({ providedIn: 'root' })
export class RequestService {
  private http = inject(HttpClient);

  getRequests(filters: { status?: string; category?: string } = {}): Observable<ServiceRequest[]> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.category) params = params.set('category', filters.category);
    return this.http.get<ServiceRequest[]>(`${API_URL}/requests`, { params });
  }

  getRequest(id: string): Observable<ServiceRequest> {
    return this.http.get<ServiceRequest>(`${API_URL}/requests/${id}`);
  }

  createRequest(data: NewRequest): Observable<ServiceRequest> {
    return this.http.post<ServiceRequest>(`${API_URL}/requests`, data);
  }

  updateRequest(id: string, changes: RequestUpdate): Observable<ServiceRequest> {
    return this.http.put<ServiceRequest>(`${API_URL}/requests/${id}`, changes);
  }

  deleteRequest(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${API_URL}/requests/${id}`);
  }

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${API_URL}/categories`);
  }

  getAdmins(): Observable<Person[]> {
    return this.http.get<Person[]>(`${API_URL}/users`, { params: { role: 'admin' } });
  }

  getStats(): Observable<Stats> {
    return this.http.get<Stats>(`${API_URL}/stats`);
  }
}
