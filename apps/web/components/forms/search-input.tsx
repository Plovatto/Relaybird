import { LuSearch } from 'react-icons/lu';
import { controlClassName } from '@/components/team/control-class-name';
import { cn } from '@/lib/cn';

type SearchInputProps = Readonly<{
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}>;

export function SearchInput({ label, placeholder, value, onChange, className }: SearchInputProps) {
  return (
    <div className={cn('relative w-full', className)}>
      <LuSearch
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${controlClassName} w-full ps-9`}
      />
    </div>
  );
}
