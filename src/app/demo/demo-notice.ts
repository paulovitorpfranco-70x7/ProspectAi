import { Injectable, signal } from '@angular/core';

/** Aviso mostrado no lugar de tudo que, no sistema real, sairia da página. */
@Injectable({ providedIn: 'root' })
export class DemoNotice {
  private readonly current = signal<string | null>(null);

  readonly text = this.current.asReadonly();

  show(text: string): void {
    this.current.set(text);
  }

  close(): void {
    this.current.set(null);
  }
}
