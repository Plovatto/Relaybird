import { findScript, startLoader } from './loader';

const script = findScript(document);

if (script) {
  void startLoader(script);
}
