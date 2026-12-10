import type { ComponentProps } from 'react';
import { LuLoaderCircle } from 'react-icons/lu';
import { cn } from '@/lib/cn';
import { primaryButtonClassName } from './button-styles';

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
      className={cn(primaryButtonClassName, 'w-full', className)}
    >
      {pending ? (
        <LuLoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
