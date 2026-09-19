/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';

import {
  SlashCommandItem,
  SlashCommandListComponent,
} from './slash-command-list.component';

describe('SlashCommandListComponent', () => {
  let component: SlashCommandListComponent;
  let fixture: ComponentFixture<SlashCommandListComponent>;

  const listItemSelector = '.list-group-item';
  const getListItems = (): NodeListOf<Element> =>
    fixture.nativeElement.querySelectorAll(listItemSelector);

  const mockItems: SlashCommandItem[] = [
    {
      title: '{0}',
      description: 'Registration URL',
      placeholder: '${params[0]}',
      type: 'template',
    },
    {
      title: 'dspace.name',
      description: 'Repository name',
      placeholder: "${config.get('dspace.name')}",
      type: 'config',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SlashCommandListComponent, TranslateModule.forRoot()],
    }).compileComponents();

    fixture = TestBed.createComponent(SlashCommandListComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('items', [...mockItems]);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the list of items', () => {
    const buttons = getListItems();
    expect(buttons.length).toBe(2);
    expect(buttons[0].textContent).toContain('{0}');
    expect(buttons[0].textContent).toContain('Registration URL');
    expect(buttons[1].textContent).toContain('dspace.name');
  });

  it('should navigate down with downHandler', () => {
    expect(component.selectedIndex()).toBe(0);
    component.downHandler();
    expect(component.selectedIndex()).toBe(1);
    // Wrap around
    component.downHandler();
    expect(component.selectedIndex()).toBe(0);
  });

  it('should navigate up with upHandler', () => {
    expect(component.selectedIndex()).toBe(0);
    // Wrap around to last item
    component.upHandler();
    expect(component.selectedIndex()).toBe(1);
  });

  it('should emit selectItem when chooseItem is called', (done) => {
    component.selectItem.subscribe((item) => {
      expect(item).toEqual(mockItems[1]);
      done();
    });

    component.chooseItem(mockItems[1]);
  });

  it('should emit selectItem on enterHandler', (done) => {
    component.selectedIndex.set(0);
    component.selectItem.subscribe((item) => {
      expect(item).toEqual(mockItems[0]);
      done();
    });

    component.enterHandler();
  });

  it('should handle keyboard events via onKeyDown', () => {
    spyOn(component, 'downHandler');
    spyOn(component, 'upHandler');
    spyOn(component, 'enterHandler');

    const downEvent = new KeyboardEvent('keydown', { key: 'ArrowDown' });
    const upEvent = new KeyboardEvent('keydown', { key: 'ArrowUp' });
    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' });

    expect(component.onKeyDown(downEvent)).toBeTrue();
    expect(component.downHandler).toHaveBeenCalled();

    expect(component.onKeyDown(upEvent)).toBeTrue();
    expect(component.upHandler).toHaveBeenCalled();

    expect(component.onKeyDown(enterEvent)).toBeTrue();
    expect(component.enterHandler).toHaveBeenCalled();
  });
});
