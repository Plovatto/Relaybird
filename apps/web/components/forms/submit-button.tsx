import type { ComponentProps } from 'react';
import { LuLoaderCircle } from 'react-icons/lu';
import { cn } from '@/lib/cn';

type SubmitButtonProps = Omit<ComponentProps<'button'>, 'type'> & {
  pending?: boolean;
};

export function SubmitButton({
  pending = false,
  disabled,
  className,
  children,
  ...buttonProps
}: SubmitButtonProps) {
  return (
    <button
      {...buttonProps}
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      className={cn(
        'bg-primary text-primary-foreground focus-visible:ring-ring inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60',
        className,
      )}
    >
      {pending ? (
        <LuLoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
