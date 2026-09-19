/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { signal } from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { provideMockStore } from '@ngrx/store/testing';
import { TranslateModule } from '@ngx-translate/core';
import { of } from 'rxjs';

import { PaginationService } from '../../../core/pagination/pagination.service';
import { PaginationComponentOptions } from '../../../core/pagination/pagination-component-options.model';
import { EmailTemplate } from '../../../core/shared/email-template.model';
import { HostWindowServiceMock } from '../../../core/testing/host-window-service.mock';
import { PaginationServiceStub } from '../../../core/testing/pagination-service.stub';
import { HostWindowService } from '../../../shared/host-window.service';
import { EmailTemplateStateService } from '../email-template-state.service';
import { EmailTemplateListComponent } from './email-template-list.component';

describe('EmailTemplateListComponent', () => {
  let component: EmailTemplateListComponent;
  let fixture: ComponentFixture<EmailTemplateListComponent>;
  let stateServiceMock: any;

  const listItemSelector = '.list-group-item';
  const activeItemClass = 'active';
  const emptySearchI18nKey = 'admin.email-templates.list.empty.search';
  const emptyListI18nKey = 'admin.email-templates.list.empty';
  const paginationId = 'email-templates-pagination-test';
  const pageSizeOptions = [5, 10, 20, 50];
  const getListItems = (): NodeListOf<Element> =>
    fixture.nativeElement.querySelectorAll(listItemSelector);

  const mockTemplates = [
    Object.assign(new EmailTemplate(), {
      name: 'register',
      subject: 'Registration Subject',
      mimetype: 'text/plain',
    }),
    Object.assign(new EmailTemplate(), {
      name: 'request_item',
      subject: 'Request Item Subject',
      mimetype: 'text/html',
    }),
  ];

  beforeEach(async () => {
    stateServiceMock = {
      templates: signal<EmailTemplate[]>([...mockTemplates]),
      selectedTemplate: signal<EmailTemplate | null>(null),
      searchTerm: signal<string>(''),
      totalElements: signal<number>(2),
      isLoading: signal<boolean>(false),
      paginationOptions: signal<PaginationComponentOptions>(
        Object.assign(new PaginationComponentOptions(), {
          id: paginationId,
          pageSize: 10,
          currentPage: 1,
          pageSizeOptions: [...pageSizeOptions],
        }),
      ),
      selectTemplate: jasmine.createSpy('selectTemplate'),
      setSearchTerm: jasmine.createSpy('setSearchTerm'),
      setPage: jasmine.createSpy('setPage'),
      setPageSize: jasmine.createSpy('setPageSize'),
    };

    await TestBed.configureTestingModule({
      imports: [
        EmailTemplateListComponent,
        TranslateModule.forRoot(),
      ],
      providers: [
        provideMockStore(),
        {
          provide: HostWindowService,
          useValue: new HostWindowServiceMock(1024),
        },
        {
          provide: PaginationService,
          useValue: new PaginationServiceStub(
            Object.assign(new PaginationComponentOptions(), {
              id: paginationId,
              currentPage: 1,
              pageSize: 10,
              pageSizeOptions: [...pageSizeOptions],
            }),
          ),
        },
        {
          provide: EmailTemplateStateService,
          useValue: stateServiceMock,
        },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({}),
            params: of({}),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EmailTemplateListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and render templates in the list', () => {
    expect(component).toBeTruthy();
    const items = getListItems();
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('register');
    expect(items[1].textContent).toContain('request_item');
  });

  it('should call state.selectTemplate on onSelectTemplate', () => {
    component.onSelectTemplate(mockTemplates[1]);
    expect(stateServiceMock.selectTemplate).toHaveBeenCalledWith(mockTemplates[1]);
  });

  it('should highlight the selected template', () => {
    stateServiceMock.selectedTemplate.set(mockTemplates[0]);
    fixture.detectChanges();

    const items = getListItems();
    expect(items[0].classList).toContain(activeItemClass);
    expect(items[1].classList).not.toContain(activeItemClass);
  });

  it('should debounce search input changes by 300ms', fakeAsync(() => {
    component.searchControl.setValue('test');
    tick(100);
    expect(stateServiceMock.setSearchTerm).not.toHaveBeenCalledWith('test');

    tick(250);
    expect(stateServiceMock.setSearchTerm).toHaveBeenCalledWith('test');
  }));

  it('should clear search on clearSearch', () => {
    component.searchControl.setValue('abc');
    component.clearSearch();
    expect(component.searchControl.value).toBe('');
  });

  it('should call state.setPage and state.setPageSize on pagination change', () => {
    component.onPageChange(2);
    expect(stateServiceMock.setPage).toHaveBeenCalledWith(2);

    component.onPageSizeChange(20);
    expect(stateServiceMock.setPageSize).toHaveBeenCalledWith(20);
  });

  it('should show search empty state when no results and searchTerm is present', () => {
    stateServiceMock.templates.set([]);
    stateServiceMock.searchTerm.set('nonexistent');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain(emptySearchI18nKey);
  });

  it('should show generic empty state when no results and searchTerm is empty', () => {
    stateServiceMock.templates.set([]);
    stateServiceMock.searchTerm.set('');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain(emptyListI18nKey);
  });
});
