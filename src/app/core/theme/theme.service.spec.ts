import { TestBed } from '@angular/core/testing';
import { THEME_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  afterEach(() => {
    localStorage.removeItem(THEME_KEY);
    delete document.documentElement.dataset['theme'];
  });

  function create(): ThemeService {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  }

  it('follows the system by default and leaves <html> unmarked', () => {
    const theme = create();
    expect(theme.choice()).toBe('system');
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('stores an explicit choice and marks <html> with it', () => {
    const theme = create();
    theme.set('dark');
    TestBed.tick();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(theme.dark()).toBe(true);
  });

  it('forgets the stored choice when set back to system', () => {
    localStorage.setItem(THEME_KEY, 'light');
    const theme = create();
    expect(theme.choice()).toBe('light');
    theme.set('system');
    TestBed.tick();
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('toggle flips what is on screen', () => {
    const theme = create();
    theme.set('light');
    theme.toggle();
    expect(theme.choice()).toBe('dark');
    theme.toggle();
    expect(theme.choice()).toBe('light');
  });
});
