import { type Ref, useId } from 'react';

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
      className="border-border flex items-end gap-2 border-t p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled) {
          onSubmit?.();
        }
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea
        id={id}
        ref={textareaRef}
        rows={1}
        readOnly={disabled}
        placeholder={placeholder}
        aria-describedby={describedBy}
        className="border-border bg-card focus-visible:ring-ring max-h-32 min-h-11 flex-1 resize-none rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
      />
      <button
        type="submit"
        disabled={disabled}
        className="bg-widget-accent text-widget-accent-foreground focus-visible:ring-ring inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg px-4 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
      >
        {sendLabel}
      </button>
    </form>
  );
}
