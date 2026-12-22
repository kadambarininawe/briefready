
import { Component, input, output } from '@angular/core';
import { Brief, BriefField } from '../models';

@Component({
  selector: 'app-brief-editor',
  standalone: true,
  template: `
    <section
      class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow)] sm:p-8"
    >
      <!-- HEADER -->
      <div class="mb-7">
        <div class="flex items-center gap-3">
          <span
            class="flex size-12 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-2xl"
            aria-hidden="true"
          >
            📝
          </span>

          <div>
            <h2
              class="text-[34px] font-bold leading-tight text-[var(--text-primary)]"
            >
              Draft brief
            </h2>

            <p class="mt-3 text-xl leading-8 text-[var(--text-secondary)]">
              Review and refine your project requirements.
            </p>
          </div>
        </div>

        <p class="mt-5 text-2xl leading-9 text-[var(--text-secondary)]">
          Suggested by AI. Edit any field, then tick it once you have confirmed
          it with the client.
        </p>
      </div>

      <!-- BRIEF FIELDS -->
      <div class="grid gap-6 sm:grid-cols-2">
        @for (field of brief(); track field.key) {
          <div
            class="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-5 transition hover:border-[var(--primary)] sm:p-6"
          >
            <!-- FIELD LABEL AND AI STATUS -->
            <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
              <label
                class="text-xl font-bold text-[var(--text-primary)]"
                [attr.for]="'brief-' + field.key"
              >
                {{ field.label }}
              </label>

              <span
                class="rounded-full px-4 py-2 text-base font-bold uppercase tracking-wide"
                [class.bg-emerald-100]="field.aiStatus === 'confirmed'"
                [class.text-emerald-800]="field.aiStatus === 'confirmed'"
                [class.bg-amber-100]="field.aiStatus === 'unclear'"
                [class.text-amber-800]="field.aiStatus === 'unclear'"
                [class.bg-[var(--bg-card)]]="field.aiStatus === 'missing'"
                [class.text-[var(--text-secondary)]]="field.aiStatus === 'missing'"
              >
                AI: {{ field.aiStatus }}
              </span>
            </div>

            <!-- EDITABLE INPUT -->
            <input
              type="text"
              [id]="'brief-' + field.key"
              [value]="field.value"
              (input)="editValue(field.key, $event)"
              placeholder="To be confirmed"
              class="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-5 py-4 !text-[26px] !leading-[40px] text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
            />

            <!-- CONFIRMATION CHECKBOX -->
            <label
              class="mt-5 flex cursor-pointer items-center gap-3 text-xl font-semibold text-[var(--text-secondary)]"
            >
              <input
                type="checkbox"
                [checked]="field.confirmed"
                [disabled]="!field.value.trim()"
                (change)="toggleConfirmed(field.key, $event)"
                class="size-6 cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed"
              />

              <span>Mark as confirmed</span>
            </label>
          </div>
        }
      </div>
    </section>
  `,
})
export class BriefEditorComponent {
  readonly brief = input.required<Brief>();
  readonly briefChange = output<Brief>();

  editValue(key: string, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    const value = target.value;
    this.update(key, (field) => ({
      ...field,
      value,
      confirmed: value.trim() ? field.confirmed : false,
    }));
  }

  toggleConfirmed(key: string, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    const confirmed = target.checked;
    this.update(key, (field) => ({ ...field, confirmed }));
  }

  private update(key: string, change: (field: BriefField) => BriefField): void {
    this.briefChange.emit(
      this.brief().map((f) => (f.key === key ? change(f) : f)),
    );
  }
}
