import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { AnswerSpec, ChoiceOption } from '../../../learning/mission.model';
import { RichText } from '../../../shared/ui/rich-text';

let nextId = 0;

/** Input for any answer type: radio options for choices, a monospace field for text and numbers. */
@Component({
  selector: 'app-answer-input',
  imports: [RichText],
  template: `
    @if (options().length > 0) {
      <fieldset class="choices" [disabled]="disabled()">
        <legend class="visually-hidden">{{ label() }}</legend>
        @for (option of options(); track option.id) {
          <label class="choice" [class.selected]="value() === option.id">
            <input
              type="radio"
              [name]="name"
              [value]="option.id"
              [checked]="value() === option.id"
              (change)="value.set(option.id)"
            />
            <app-rich-text [text]="option.text" plain />
          </label>
        }
      </fieldset>
    } @else {
      <input
        class="answer-field"
        type="text"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        [attr.inputmode]="spec().type === 'number' ? 'decimal' : null"
        [attr.aria-label]="label()"
        [placeholder]="placeholder()"
        [value]="value()"
        [disabled]="disabled()"
        (input)="onInput($event)"
        (keydown.enter)="submitted.emit()"
      />
    }
  `,
  styleUrl: './answer-input.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnswerInput {
  readonly spec = input.required<AnswerSpec>();
  readonly label = input('Your answer');
  readonly disabled = input(false);
  readonly value = model('');
  readonly submitted = output();

  protected readonly name = `answer-${nextId++}`;
  protected readonly options = computed<readonly ChoiceOption[]>(() => {
    const spec = this.spec();
    return spec.type === 'choice' ? spec.options : [];
  });
  protected readonly placeholder = computed(() => {
    const spec = this.spec();
    if (spec.type === 'choice') return '';
    return spec.placeholder ?? (spec.type === 'number' ? 'number' : 'answer');
  });

  protected onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }
}
