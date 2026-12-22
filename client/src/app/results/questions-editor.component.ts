
import { Component, input, output } from '@angular/core';
import { Question } from '../models';

@Component({
  selector: 'app-questions-editor',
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
              class="flex size-12 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-2xl"
              aria-hidden="true"
            >
              💬
            </span>

            <h2
              class="text-[34px] font-bold leading-tight text-[var(--text-primary)]"
            >
              Questions for the client
            </h2>
          </div>

          <p class="mt-4 text-2xl leading-9 text-[var(--text-secondary)]">
            Review and edit these questions before sharing them.
          </p>
        </div>

        <!-- COPY BUTTON -->
        <div class="flex flex-wrap items-center gap-3">
          @if (copied()) {
            <span
              class="rounded-full bg-emerald-100 px-4 py-2 text-xl font-bold text-emerald-800"
              role="status"
            >
              ✓ Copied
            </span>
          }

          <button
            type="button"
            class="rounded-xl bg-[var(--primary)] px-6 py-4 text-xl font-bold text-white shadow-sm transition hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
            [disabled]="questions().length === 0"
            (click)="copyQuestions.emit()"
          >
            <span aria-hidden="true">▢</span>
            Copy questions
          </button>
        </div>
      </div>

      <!-- QUESTIONS LIST -->
      @if (questions().length) {
        <ol class="space-y-5">
          @for (question of questions(); track $index) {
            <li
              class="flex items-start gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-5 transition hover:border-[var(--primary)] sm:p-6"
            >
              <!-- QUESTION NUMBER -->
              <span
                class="mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-2xl font-extrabold text-[var(--primary)]"
                aria-hidden="true"
              >
                {{ $index + 1 }}
              </span>

              <label
                class="sr-only"
                [for]="'question-' + $index"
              >
                Question {{ $index + 1 }}
              </label>

              <!-- EDITABLE QUESTION -->
              <input
                [id]="'question-' + $index"
                type="text"
                [value]="question.text"
                (input)="editQuestion($index, $event)"
                class="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-5 py-4 !text-[26px] !leading-[40px] text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
              />
            </li>
          }
        </ol>
      } @else {
        <!-- EMPTY STATE -->
        <div
          class="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-secondary)] px-5 py-12 text-center"
        >
          <div class="mb-4 text-5xl" aria-hidden="true">💡</div>

          <p class="text-2xl font-bold text-[var(--text-primary)]">
            No client questions yet
          </p>

          <p class="mt-3 text-xl leading-8 text-[var(--text-secondary)]">
            No additional clarification questions are needed at this stage.
          </p>
        </div>
      }
    </section>
  `,
})
export class QuestionsEditorComponent {
  readonly questions = input.required<Question[]>();
  readonly copied = input(false);
  readonly questionsChange = output<Question[]>();
  readonly copyQuestions = output<void>();

  editQuestion(index: number, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    this.questionsChange.emit(
      this.questions().map((question, currentIndex) =>
        currentIndex === index ? { ...question, text: target.value } : question,
      ),
    );
  }
}
