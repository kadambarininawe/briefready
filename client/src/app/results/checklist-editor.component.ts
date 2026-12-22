
import { Component, input, output } from '@angular/core';

export interface ChecklistEntry {
  id: number;
  text: string;
  checked: boolean;
}

@Component({
  selector: 'app-checklist-editor',
  standalone: true,
  template: `
    <section
      class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow)] sm:p-8"
    >
      <!-- HEADER -->
      <div class="mb-7 flex flex-wrap items-start justify-between gap-5">
        <div>
          <div class="flex items-center gap-3">
            <span
              class="flex size-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-2xl"
              aria-hidden="true"
            >
              ✓
            </span>

            <h2
              class="text-[34px] font-bold leading-tight text-[var(--text-primary)]"
            >
              Checklist
            </h2>
          </div>

          <p class="mt-3 text-xl leading-8 text-[var(--text-secondary)]">
            Add, rename, complete, or remove items.
          </p>
        </div>

        <!-- ADD ITEM BUTTON -->
        <button
          type="button"
          class="shrink-0 rounded-xl bg-[var(--primary)] px-6 py-4 text-xl font-bold text-white shadow-sm transition hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          (click)="addItem()"
        >
          <span aria-hidden="true">+</span>
          Add item
        </button>
      </div>

      <!-- CHECKLIST ITEMS -->
      @if (items().length) {
        <ul class="space-y-4">
          @for (item of items(); track item.id; let index = $index) {
            <li
              class="flex items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-5 py-4 transition hover:border-[var(--primary)] sm:px-6"
            >
              <!-- COMPLETION CHECKBOX -->
              <input
                type="checkbox"
                [checked]="item.checked"
                [attr.aria-label]="'Mark checklist item ' + (index + 1) + ' complete'"
                class="size-7 shrink-0 cursor-pointer accent-[var(--primary)]"
                (change)="toggleItem(item.id, $event)"
              />

              <!-- EDITABLE ITEM TEXT -->
              <input
                type="text"
                [value]="item.text"
                [attr.aria-label]="'Checklist item ' + (index + 1)"
                [class.text-[var(--text-muted)]]="item.checked"
                [class.line-through]="item.checked"
                class="min-w-0 flex-1 border-0 bg-transparent py-3 !text-[26px] !leading-[40px] font-medium text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:ring-0"
                placeholder="Enter checklist item..."
                (input)="renameItem(item.id, $event)"
              />

              <!-- REMOVE BUTTON -->
              <button
                type="button"
                [attr.aria-label]="'Remove checklist item ' + (index + 1)"
                class="flex size-12 shrink-0 items-center justify-center rounded-lg text-3xl font-semibold text-[var(--text-muted)] transition hover:bg-rose-100 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                (click)="removeItem(item.id)"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          }
        </ul>
      } @else {
        <!-- EMPTY STATE -->
        <div
          class="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-secondary)] px-5 py-12 text-center"
        >
          <div class="mb-4 text-5xl" aria-hidden="true">📋</div>

          <p class="text-2xl font-bold text-[var(--text-primary)]">
            Your checklist is empty
          </p>

          <p class="mt-3 text-xl leading-8 text-[var(--text-secondary)]">
            Add an item to get started with your project tasks.
          </p>
        </div>
      }
    </section>
  `,
})
export class ChecklistEditorComponent {
  readonly items = input.required<ChecklistEntry[]>();
  readonly itemsChange = output<ChecklistEntry[]>();

  addItem(): void {
    const items = this.items();
    const id =
      items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;

    this.itemsChange.emit([...items, { id, text: '', checked: false }]);
  }

  toggleItem(id: number, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    this.itemsChange.emit(
      this.items().map((item) =>
        item.id === id ? { ...item, checked: target.checked } : item,
      ),
    );
  }

  renameItem(id: number, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    this.itemsChange.emit(
      this.items().map((item) =>
        item.id === id ? { ...item, text: target.value } : item,
      ),
    );
  }

  removeItem(id: number): void {
    this.itemsChange.emit(this.items().filter((item) => item.id !== id));
  }
}
