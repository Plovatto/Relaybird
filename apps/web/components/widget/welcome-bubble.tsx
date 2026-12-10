type WelcomeBubbleProps = Readonly<{ author: string; text: string }>;

export function WelcomeBubble({ author, text }: WelcomeBubbleProps) {
  return (
    <div className="flex max-w-[85%] flex-col gap-1">
      <span className="text-muted-foreground text-xs">{author}</span>
      <p className="bg-muted rounded-2xl rounded-tl-sm px-3 py-2 text-sm break-words whitespace-pre-line">
        {text}
      </p>
    </div>
  );
}
