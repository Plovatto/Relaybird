type WelcomeBubbleProps = Readonly<{ author: string; text: string }>;

export function WelcomeBubble({ author, text }: WelcomeBubbleProps) {
  return (
    <div className="rb-message">
      <span className="rb-author">{author}</span>
      <p className="rb-bubble">{text}</p>
    </div>
  );
}
