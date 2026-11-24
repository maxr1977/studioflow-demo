import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';
// Async UI assertions need time on constrained Windows runners.
configure({ asyncUtilTimeout: 5000 });
afterEach(cleanup);
// JSDOM has no layout or scrolling. Navigation focus is asserted in tests;
// actual scrolling and responsive layouts are verified with Playwright.
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }),
});
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};
