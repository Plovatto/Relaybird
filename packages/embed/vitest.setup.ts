import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanupUi } from './test/render';

afterEach(() => {
  cleanupUi();
});
