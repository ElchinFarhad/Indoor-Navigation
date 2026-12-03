import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import App from './App';

beforeEach(() => window.history.pushState({}, '', '/app'));
afterEach(() => window.history.pushState({}, '', '/app'));

test('the bare address opens the welcome page, not the map', () => {
  window.history.pushState({}, '', '/');
  render(<App />);
  expect(window.location.pathname).toBe('/welcome');
});

test('a scanned marker link on the bare address still opens the app', () => {
  window.history.pushState({}, '', '/?at=1');
  const { container } = render(<App />);
  expect(window.location.pathname).toBe('/');
  expect(container.querySelector('.hero__lead--here')).not.toBeNull();
});

test('lists the rooms of the building as destinations', () => {
  const { getByText, getByLabelText, queryByLabelText } = render(<App />);
  expect(getByText(/choose your destination/i)).toBeInTheDocument();
  for (const name of ['Main entrance', 'Café', 'Library', 'Auditorium', 'Lab 1.30']) {
    expect(getByLabelText(`Navigate to ${name}`)).toBeInTheDocument();
  }
  // Junctions, stairs and lifts are waypoints, not destinations.
  expect(queryByLabelText('Navigate to Lobby')).toBeNull();
  expect(queryByLabelText('Navigate to Stairs A')).toBeNull();
});

test('filters destinations with the search box and by category', () => {
  const { getByLabelText, queryByLabelText, getByText } = render(<App />);
  fireEvent.change(getByLabelText('Search rooms'), { target: { value: 'caf' } });
  expect(getByLabelText('Navigate to Café')).toBeInTheDocument();
  expect(queryByLabelText('Navigate to Library')).toBeNull();
  fireEvent.change(getByLabelText('Search rooms'), { target: { value: '' } });
  fireEvent.click(getByText('Labs'));
  expect(getByLabelText('Navigate to Lab 0.30')).toBeInTheDocument();
  expect(queryByLabelText('Navigate to Café')).toBeNull();
});

test('choosing a destination opens the navigation screen on the original route', () => {
  const { getByLabelText, getByText, container } = render(<App />);
  fireEvent.click(getByLabelText('Navigate to Café'));
  expect(window.location.pathname).toBe('/qrScanner/3');
  expect(getByText('Start camera navigation')).toBeInTheDocument();
  expect(container.querySelector('.sheet h2')!.textContent).toBe('Café');
});

test('a room can be chosen by tapping it on the floor plan', () => {
  const { container, getByText } = render(<App />);
  const room = container.querySelector('[data-room="library"]')!;
  expect(room).not.toBeNull();
  fireEvent.click(room);
  fireEvent.click(getByText('Navigate'));
  expect(window.location.pathname).toMatch(/^\/qrScanner\/\d+$/);
  expect(container.querySelector('.sheet h2')!.textContent).toBe('Library');
});

test('a marker link that says where the user is carries the start position along', () => {
  window.history.pushState({}, '', '/?at=1');
  const { container, getByLabelText } = render(<App />);
  expect(container.querySelector('.hero__lead--here')!.textContent).toContain('You are at Lobby');
  fireEvent.click(getByLabelText('Navigate to Café'));
  expect(window.location.pathname + window.location.search).toBe('/qrScanner/3?from=1');
});

test('an unknown destination shows a helpful message instead of crashing', () => {
  window.history.pushState({}, '', '/qrScanner/999');
  const { getByText } = render(<App />);
  expect(getByText(/destination not found/i)).toBeInTheDocument();
});

test('the Locoo product page leads into the app, and the app leads back to it', () => {
  window.history.pushState({}, '', '/welcome');
  const { getByText, getAllByText, container } = render(<App />);
  expect(container.querySelector('.lc-hero h1')!.textContent).toContain('Find your way');
  expect(getByText('Open a demo place')).toBeInTheDocument();
  // every demo venue is offered, as a full page load that picks that venue
  expect(container.querySelectorAll('.lc-try__card').length).toBe(3);
  fireEvent.click(getAllByText('Start navigating')[0]);
  expect(window.location.pathname).toBe('/app');
  expect(getByText(/choose your destination/i)).toBeInTheDocument();
  // the Locoo logo in the top bar goes back to the product page
  fireEvent.click(container.querySelector('.app-navbar__brand')!);
  expect(window.location.pathname).toBe('/welcome');
});
