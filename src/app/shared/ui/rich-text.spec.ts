import { TestBed } from '@angular/core/testing';
import { RichText, parseRichText } from './rich-text';

describe('parseRichText', () => {
  it('marks code and bold, and keeps asterisks inside code literal', () => {
    expect(parseRichText('A **switch** runs `show **x**` now')).toEqual([
      { kind: 'text', text: 'A ' },
      { kind: 'bold', text: 'switch' },
      { kind: 'text', text: ' runs ' },
      { kind: 'code', text: 'show **x**' },
      { kind: 'text', text: ' now' },
    ]);
  });

  it('turns [[term]] and [[shown|term]] into glossary links', () => {
    expect(parseRichText('A [[MAC address|mac address]] or [[Subnet]].')).toEqual([
      { kind: 'text', text: 'A ' },
      { kind: 'term', text: 'MAC address', term: 'mac address' },
      { kind: 'text', text: ' or ' },
      { kind: 'term', text: 'Subnet', term: 'subnet' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('leaves glossary syntax inside code alone', () => {
    expect(parseRichText('Run `echo [[x]]`')).toEqual([
      { kind: 'text', text: 'Run ' },
      { kind: 'code', text: 'echo [[x]]' },
    ]);
  });
});

describe('RichText', () => {
  function render(text: string, plain = false): HTMLElement {
    const fixture = TestBed.createComponent(RichText);
    fixture.componentRef.setInput('text', text);
    fixture.componentRef.setInput('plain', plain);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders a known term as a button that opens its definition', () => {
    const el = render('Each [[bit]] counts.');
    const button = el.querySelector<HTMLButtonElement>('button.term');
    const popover = el.querySelector<HTMLElement>('[popover]');
    expect(button?.textContent?.trim()).toBe('bit');
    expect(button?.type).toBe('button');
    expect(popover).not.toBeNull();
    expect(button?.getAttribute('popovertarget')).toBe(popover?.id);
    expect(popover?.textContent).toContain('a single 0 or 1');
  });

  it('shows unknown terms, and every term when plain, as text', () => {
    expect(render('A [[no such term]] here.').querySelector('button')).toBeNull();
    const plain = render('Each [[bit]] counts.', true);
    expect(plain.querySelector('button')).toBeNull();
    expect(plain.textContent).toContain('Each bit counts.');
  });

  it('gives each popover a unique id', () => {
    const ids = [render('[[bit]]'), render('[[bit]]')].map(
      (el) => el.querySelector('[popover]')?.id,
    );
    expect(new Set(ids).size).toBe(2);
  });
});
