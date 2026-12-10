import type { WidgetDictionary } from '../dictionary';

type HandoffOfferProps = Readonly<{
  dictionary: WidgetDictionary;
  onAccept: () => void;
}>;

export function HandoffOffer({ dictionary, onAccept }: HandoffOfferProps) {
  return (
    <div className="rb-offer">
      <p>{dictionary.handoffOffer}</p>
      <button type="button" className="rb-pill rb-pill-solid" onClick={onAccept}>
        {dictionary.talkToPerson}
      </button>
    </div>
  );
}
