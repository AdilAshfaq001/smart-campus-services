import { Pipe, PipeTransform } from '@angular/core';

// Custom pipe:  {{ date | timeAgo }}  ->  "3 days ago"
@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(value: string | Date): string {
    const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
    const units: [string, number][] = [
      ['year', 31536000], ['month', 2592000], ['week', 604800],
      ['day', 86400], ['hour', 3600], ['minute', 60],
    ];
    for (const [name, size] of units) {
      const n = Math.floor(seconds / size);
      if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`;
    }
    return 'just now';
  }
}
