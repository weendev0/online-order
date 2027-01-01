import { Pipe, PipeTransform } from '@angular/core';

const formatter = new Intl.NumberFormat('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

@Pipe({ name: 'ringgit' })
export class RinggitPipe implements PipeTransform {
  transform(amount: number): string {
    return `RM${formatter.format(amount)}`;
  }
}
