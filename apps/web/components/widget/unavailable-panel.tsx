type UnavailablePanelProps = Readonly<{ title: string; text: string }>;

export function UnavailablePanel({ title, text }: UnavailablePanelProps) {
  return (
    <div className="bg-card text-foreground flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-base font-semibold">{title}</h1>
      <p className="text-muted-foreground text-sm">{text}</p>
    </div>
  );
}
