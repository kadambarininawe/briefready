
import { Component, input } from '@angular/core';
import { Item } from '../models';

@Component({
  selector: 'app-review-list',
  standalone: true,
  template: `
    <section
      class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow)] sm:p-7"
    >
      <div class="mb-7">
        <div class="mb-3 flex items-center gap-2">
          <span class="h-3 w-3 rounded-full bg-[var(--accent)]"></span>
          <span
            class="text-lg font-bold uppercase tracking-[0.16em] text-[var(--accent)]"
          >
            Analysis
          </span>
        </div>

        <h2
          class="text-[34px] font-bold leading-tight tracking-tight text-[var(--text-primary)]"
        >
          Request review
        </h2>

        <p class="mt-3 text-xl leading-8 text-[var(--text-secondary)]">
          What the request says, and what still needs clarity.
        </p>
      </div>

      <ul class="space-y-5">
        @for (item of items(); track $index) {
          <li
            class="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-5 transition-colors sm:p-6"
          >
            <div class="flex flex-wrap items-center gap-3">
              <span
                class="inline-flex rounded-full px-4 py-2 text-lg font-bold"
                [class.bg-emerald-100]="item.label === 'confirmed'"
                [class.text-emerald-800]="item.label === 'confirmed'"
                [class.bg-amber-100]="item.label === 'unclear'"
                [class.text-amber-900]="item.label === 'unclear'"
                [class.bg-slate-200]="item.label === 'missing'"
                [class.text-slate-700]="item.label === 'missing'"
              >
                {{ item.label === 'confirmed' ? 'Confirmed' : item.label === 'unclear' ? 'Unclear' : 'Missing' }}
              </span>

              <span
                class="text-lg font-bold uppercase tracking-wider text-[var(--text-muted)]"
              >
                {{ item.category }}
              </span>
            </div>

            <p
              class="mt-4 text-[28px] leading-[42px] font-medium text-[var(--text-primary)]"
            >
              {{ item.text }}
            </p>

            @if (item.label !== 'missing' && item.quote) {
              <blockquote
                class="mt-5 rounded-lg border-l-4 border-[var(--primary)] bg-[var(--primary-soft)] px-5 py-4 text-xl italic leading-8 text-[var(--text-secondary)]"
              >
                “{{ item.quote }}”
              </blockquote>
            }
          </li>
        } @empty {
          <li
            class="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-secondary)] px-5 py-8 text-center"
          >
            <p class="text-xl font-medium text-[var(--text-secondary)]">
              No review items available.
            </p>
          </li>
        }
      </ul>
    </section>
  `,
})
export class ReviewListComponent {
  readonly items = input.required<Item[]>();
}
