// Adds DOM matchers such as toBeInTheDocument() to expect().
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { primeVenues } from './db/venues';
import { compiled } from './test/venues';

// The app loads its venue before it renders; tests get it from the sources.
// They run in the demo building unless they choose otherwise (a new visitor
// would get the default venue, see venues.test.ts).
window.localStorage.setItem('indoor-nav.venue', 'engineering');
primeVenues(compiled);

afterEach(() => cleanup());
