// TypeScript interfaces describing the data returned by the REST API

export type Role = 'student' | 'admin';
export type Status = 'Submitted' | 'Assigned' | 'In Progress' | 'Resolved' | 'Closed';
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

export const STATUSES: Status[] = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
export const PRIORITIES: Priority[] = ['Low', 'Medium', 'High', 'Urgent'];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Category {
  _id: string;
  name: string;
  description: string;
  icon: string;
}

export interface Person {
  _id: string;
  name: string;
  email: string;
}

export interface HistoryItem {
  status: Status;
  note: string;
  date: string;
  changedBy?: { name: string; role: Role };
}

export interface ServiceRequest {
  _id: string;
  requestId: string;
  title: string;
  description: string;
  location: string;
  priority: Priority;
  status: Status;
  category: Category;
  requester: Person;
  assignedTo: Person | null;
  history: HistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface NewRequest {
  title: string;
  description: string;
  category: string;
  priority: Priority;
  location: string;
}

export interface RequestUpdate {
  status?: Status;
  assignedTo?: string;
  priority?: Priority;
  note?: string;
}

export interface Stats {
  total: number;
  byStatus: { status: Status; count: number }[];
  byPriority: { priority: Priority; count: number }[];
  byCategory: { category: string; icon: string; total: number; unresolved: number }[];
}

// CSS class that gives an element its status colour, e.g. "In Progress" -> "s-in-progress"
export const statusClass = (status: Status) => 's-' + status.toLowerCase().replace(' ', '-');

// the same colours as plain values, used by the 3D campus
export const STATUS_COLORS: Record<Status, string> = {
  Submitted: '#e0702e', Assigned: '#4a9fe8', 'In Progress': '#b48f1a', Resolved: '#2a9d70', Closed: '#7d8798',
};
