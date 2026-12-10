import type { Ref } from 'preact';
import { useId, useState } from 'preact/hooks';
import { MESSAGE_MAX_LENGTH } from '../chat/types';

type WidgetComposerProps = Readonly<{
  label: string;
  placeholder: string;
  sendLabel: string;
  charactersLabel: string;
  describedBy?: string;
  disabled?: boolean;
  maxLength?: number;
  textareaRef?: Ref<HTMLTextAreaElement>;
  onSubmit?: (text: string) => Promise<boolean>;
}>;

export function WidgetComposer({
  label,
  placeholder,
  sendLabel,
  charactersLabel,
  describedBy,
  disabled = false,
  maxLength = MESSAGE_MAX_LENGTH,
  textareaRef,
  onSubmit,
}: WidgetComposerProps) {
  const id = useId();
  const counterId = useId();
  const [value, setValue] = useState('');
  const empty = value.trim() === '';

  const submit = async () => {
    const text = value.trim();
    if (disabled || text === '') {
      return;
    }
    setValue('');
    const sent = await onSubmit?.(text);
    if (sent === false) {
      setValue((current) => (current === '' ? text : current));
    }
  };

  return (
    <form
      className="rb-composer"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label htmlFor={id} className="rb-sr-only">
        {label}
      </label>
      <div className="rb-field">
        <textarea
          id={id}
          ref={textareaRef}
          rows={1}
          value={value}
          maxLength={maxLength}
          readOnly={disabled}
          placeholder={placeholder}
          aria-describedby={describedBy ? `${describedBy} ${counterId}` : counterId}
          className="rb-input"
          onInput={(event) => setValue(event.currentTarget.value.slice(0, maxLength))}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
              event.preventDefault();
              void submit();
            }
          }}
        />
        <p id={counterId} className="rb-counter">
          {value.length}/{maxLength}
          <span className="rb-sr-only"> {charactersLabel}</span>
        </p>
      </div>
      <button type="submit" disabled={disabled || empty} className="rb-send">
        {sendLabel}
      </button>
    </form>
  );
}
