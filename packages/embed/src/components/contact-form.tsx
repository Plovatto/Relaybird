import { useEffect, useId, useRef, useState } from 'preact/hooks';
import type { ContactBody } from '../chat/types';
import type { WidgetDictionary } from '../dictionary';

const CONSENT_REQUIRED = 'CONSENT_REQUIRED';
const NAME_MAX_LENGTH = 120;
const EMAIL_MAX_LENGTH = 254;

type ContactFormProps = Readonly<{
  dictionary: WidgetDictionary;
  onSubmit: (contact: ContactBody) => Promise<string | null>;
}>;

export function ContactForm({ dictionary, onSubmit }: ContactFormProps) {
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const consentId = useId();
  const errorId = useId();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const consentInvalid = failure === CONSENT_REQUIRED;
  const generalFailure = failure !== null && !consentInvalid;

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const submit = async () => {
    if (!consent) {
      setFailure(CONSENT_REQUIRED);
      consentRef.current?.focus();
      return;
    }
    setSending(true);
    setFailure(null);
    const code = await onSubmit({ name, email, consent });
    setFailure(code);
    setSending(false);
  };

  return (
    <form
      className="rb-contact"
      aria-labelledby={titleId}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <p id={titleId} className="rb-contact-title">
        {dictionary.contactTitle}
      </p>
      <p className="rb-contact-intro">{dictionary.contactIntro}</p>
      <label htmlFor={nameId}>{dictionary.contactNameLabel}</label>
      <input
        ref={nameRef}
        id={nameId}
        type="text"
        className="rb-input rb-contact-input"
        autoComplete="name"
        required
        maxLength={NAME_MAX_LENGTH}
        value={name}
        onInput={(event) => setName(event.currentTarget.value)}
      />
      <label htmlFor={emailId}>{dictionary.contactEmailLabel}</label>
      <input
        id={emailId}
        type="email"
        className="rb-input rb-contact-input"
        autoComplete="email"
        required
        maxLength={EMAIL_MAX_LENGTH}
        value={email}
        onInput={(event) => setEmail(event.currentTarget.value)}
      />
      <div className="rb-consent">
        <input
          ref={consentRef}
          id={consentId}
          type="checkbox"
          checked={consent}
          aria-invalid={consentInvalid}
          aria-describedby={consentInvalid ? errorId : undefined}
          onChange={(event) => setConsent(event.currentTarget.checked)}
        />
        <label htmlFor={consentId}>{dictionary.contactConsentLabel}</label>
      </div>
      {consentInvalid ? (
        <p id={errorId} role="alert" className="rb-field-error">
          {dictionary.errorConsentRequired}
        </p>
      ) : null}
      {generalFailure ? (
        <p role="alert" className="rb-field-error">
          {dictionary.errorContactGeneric}
        </p>
      ) : null}
      <button type="submit" className="rb-send" disabled={sending}>
        {dictionary.contactSubmit}
      </button>
    </form>
  );
}
