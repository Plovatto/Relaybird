import type { ContactBody } from '../chat/types';
import type { WidgetDictionary } from '../dictionary';
import { ContactForm } from './contact-form';

type WaitingNoticeProps = Readonly<{
  dictionary: WidgetDictionary;
  contactSaved: boolean;
  agentsOnline: boolean | null;
  onContact: (contact: ContactBody) => Promise<string | null>;
}>;

export function WaitingNotice({
  dictionary,
  contactSaved,
  agentsOnline,
  onContact,
}: WaitingNoticeProps) {
  if (agentsOnline === false && !contactSaved) {
    return <ContactForm dictionary={dictionary} onSubmit={onContact} />;
  }
  return (
    <p role="status" className="rb-waiting">
      {contactSaved ? dictionary.contactSaved : dictionary.waitingText}
    </p>
  );
}
