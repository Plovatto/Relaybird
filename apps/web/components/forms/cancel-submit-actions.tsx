import { secondaryButtonClassName } from './button-styles';
import { SubmitButton } from './submit-button';

type CancelSubmitActionsProps = Readonly<{
  cancelLabel: string;
  submitLabel: string;
  pending: boolean;
  onCancel: () => void;
}>;

export function CancelSubmitActions({
  cancelLabel,
  submitLabel,
  pending,
  onCancel,
}: CancelSubmitActionsProps) {
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <button type="button" onClick={onCancel} className={secondaryButtonClassName}>
        {cancelLabel}
      </button>
      <SubmitButton pending={pending} className="sm:w-auto">
        {submitLabel}
      </SubmitButton>
    </div>
  );
}
