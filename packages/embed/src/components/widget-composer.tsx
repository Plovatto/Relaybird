import type { Ref } from 'preact';
import { useId, useState } from 'preact/hooks';
import { MESSAGE_MAX_LENGTH } from '../chat/types';

const COUNTER_VISIBLE_RATIO = 0.8;

type WidgetComposerProps = Readonly<{
  label: string;
  placeholder: string;
  sendLabel: string;
  charactersLabel: string;
  limitLabel: string;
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
  limitLabel,
  describedBy,
  disabled = false,
  maxLength = MESSAGE_MAX_LENGTH,
  textareaRef,
  onSubmit,
}: WidgetComposerProps) {
  const id = useId();
  const limitId = useId();
  const [value, setValue] = useState('');
  const empty = value.trim() === '';
  const counterVisible = value.length >= maxLength * COUNTER_VISIBLE_RATIO;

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
      <textarea
        id={id}
        ref={textareaRef}
        rows={1}
        value={value}
        maxLength={maxLength}
        readOnly={disabled}
        placeholder={placeholder}
        aria-describedby={describedBy ? `${describedBy} ${limitId}` : limitId}
        className="rb-input rb-composer-input"
        onInput={(event) => setValue(event.currentTarget.value.slice(0, maxLength))}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            void submit();
          }
        }}
      />
      <button type="submit" disabled={disabled || empty} className="rb-send">
        {sendLabel}
      </button>
      <span id={limitId} className="rb-sr-only">
        {limitLabel.replace('{max}', String(maxLength))}
      </span>
      <p aria-live="polite" className="rb-counter">
        {counterVisible ? (
          <>
            {value.length}/{maxLength}
            <span className="rb-sr-only"> {charactersLabel}</span>
          </>
        ) : null}
      </p>
    </form>
  );
}
