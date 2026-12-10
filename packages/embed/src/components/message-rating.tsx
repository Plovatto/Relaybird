import type { FeedbackValue } from '../chat/types';
import type { WidgetDictionary } from '../dictionary';

type MessageRatingProps = Readonly<{
  value: FeedbackValue | null;
  dictionary: WidgetDictionary;
  onRate: (value: FeedbackValue) => void;
}>;

export function MessageRating({ value, dictionary, onRate }: MessageRatingProps) {
  const options: readonly (readonly [FeedbackValue, string])[] = [
    ['helpful', dictionary.helpfulLabel],
    ['not_helpful', dictionary.notHelpfulLabel],
  ];

  return (
    <div role="group" aria-label={dictionary.rateGroupLabel} className="rb-rating">
      {options.map(([option, label]) => (
        <button
          key={option}
          type="button"
          className="rb-pill"
          aria-pressed={value === option}
          onClick={() => onRate(option)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
