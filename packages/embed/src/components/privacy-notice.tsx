type PrivacyNoticeProps = Readonly<{ id: string; text: string }>;

export function PrivacyNotice({ id, text }: PrivacyNoticeProps) {
  return (
    <p id={id} className="rb-notice">
      {text}
    </p>
  );
}
