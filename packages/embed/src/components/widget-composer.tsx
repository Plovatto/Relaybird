import type { Ref } from 'preact';
import { useId } from 'preact/hooks';

type WidgetComposerProps = Readonly<{
  label: string;
  placeholder: string;
  sendLabel: string;
  describedBy?: string;
  disabled?: boolean;
  textareaRef?: Ref<HTMLTextAreaElement>;
  onSubmit?: () => void;
}>;

export function WidgetComposer({
  label,
  placeholder,
  sendLabel,
  describedBy,
  disabled = false,
  textareaRef,
  onSubmit,
}: WidgetComposerProps) {
  const id = useId();

  return (
    <form
      className="rb-composer"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled) {
          onSubmit?.();
        }
      }}
    >
      <label htmlFor={id} className="rb-sr-only">
        {label}
      </label>
      <textarea
        id={id}
        ref={textareaRef}
        rows={1}
        readOnly={disabled}
        placeholder={placeholder}
        aria-describedby={describedBy}
        className="rb-input"
      />
      <button type="submit" disabled={disabled} className="rb-send">
        {sendLabel}
      </button>
    </form>
  );
}
