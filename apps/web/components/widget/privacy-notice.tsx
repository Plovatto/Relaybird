type PrivacyNoticeProps = Readonly<{ id: string; text: string }>;

export function PrivacyNotice({ id, text }: PrivacyNoticeProps) {
  return (
    <p id={id} className="text-muted-foreground px-4 pt-1 text-center text-xs">
      {text}
    </p>
  );
}
