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
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { provideMockStore } from '@ngrx/store/testing';
import { TranslateModule } from '@ngx-translate/core';
import { of } from 'rxjs';

import { EmailTemplateDataService } from '../../core/data/email-template-data.service';
import { SystemConfigVariableDataService } from '../../core/data/system-config-variable-data.service';
import { NotificationsService } from '../../core/notification-system/notifications.service';
import { PaginationService } from '../../core/pagination/pagination.service';
import { PaginationComponentOptions } from '../../core/pagination/pagination-component-options.model';
import { EmailTemplate } from '../../core/shared/email-template.model';
import { HostWindowServiceMock } from '../../core/testing/host-window-service.mock';
import { PaginationServiceStub } from '../../core/testing/pagination-service.stub';
import { createPaginatedList } from '../../core/testing/utils.test';
import { createSuccessfulRemoteDataObject$ } from '../../core/utilities/remote-data.utils';
import { HostWindowService } from '../../shared/host-window.service';
import { AdminEmailTemplatesComponent } from './admin-email-templates.component';

describe('AdminEmailTemplatesComponent', () => {
  let component: AdminEmailTemplatesComponent;
  let fixture: ComponentFixture<AdminEmailTemplatesComponent>;
  let emailTemplateDataService: any;
  let systemConfigVariableDataService: any;
  let notificationsService: any;

  const mockTemplates = [
    Object.assign(new EmailTemplate(), {
      name: 'register',
      content: '#set($subject="Register")\nWelcome!',
      subject: 'Register',
      mimetype: 'text/plain',
      etag: 'etag-1',
    }),
    Object.assign(new EmailTemplate(), {
      name: 'request_item',
      content: '#set($subject="Request Item")\nGranted!',
      subject: 'Request Item',
      mimetype: 'text/html',
      etag: 'etag-2',
    }),
  ];
  const templateListSelector = 'ds-email-template-list';
  const templateEditSelector = 'ds-email-template-edit';

  beforeEach(async () => {
    emailTemplateDataService = {
      findAll: jasmine.createSpy('findAll').and.returnValue(
        createSuccessfulRemoteDataObject$(createPaginatedList(mockTemplates)),
      ),
      search: jasmine.createSpy('search').and.returnValue(
        createSuccessfulRemoteDataObject$(createPaginatedList([mockTemplates[0]])),
      ),
      updateTemplate: jasmine.createSpy('updateTemplate').and.returnValue(
        createSuccessfulRemoteDataObject$(mockTemplates[0]),
      ),
    };

    systemConfigVariableDataService = {
      findAll: jasmine.createSpy('findAll').and.returnValue(
        createSuccessfulRemoteDataObject$(createPaginatedList([])),
      ),
    };

    notificationsService = {
      success: jasmine.createSpy('success'),
      error: jasmine.createSpy('error'),
      warning: jasmine.createSpy('warning'),
      info: jasmine.createSpy('info'),
    };

    await TestBed.configureTestingModule({
      imports: [
        AdminEmailTemplatesComponent,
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
              id: 'email-templates-pagination',
              currentPage: 1,
              pageSize: 10,
              pageSizeOptions: [5, 10, 20, 50],
            }),
          ),
        },
        { provide: EmailTemplateDataService, useValue: emailTemplateDataService },
        { provide: SystemConfigVariableDataService, useValue: systemConfigVariableDataService },
        { provide: NotificationsService, useValue: notificationsService },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({}),
            params: of({}),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminEmailTemplatesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and initialize layout and child components', () => {
    expect(component).toBeTruthy();
    expect(emailTemplateDataService.findAll).toHaveBeenCalled();
    expect(fixture.debugElement.query(By.css(templateListSelector))).toBeTruthy();
    expect(fixture.debugElement.query(By.css(templateEditSelector))).toBeTruthy();
  });

  it('should toggle sidebar visibility', () => {
    expect(component.sidebarOpen()).toBeTrue();
    expect(fixture.debugElement.query(By.css(templateListSelector))).toBeTruthy();

    component.toggleSidebar();
    fixture.detectChanges();
    expect(component.sidebarOpen()).toBeFalse();
    expect(fixture.debugElement.query(By.css(templateListSelector))).toBeNull();

    component.toggleSidebar();
    fixture.detectChanges();
    expect(component.sidebarOpen()).toBeTrue();
    expect(fixture.debugElement.query(By.css(templateListSelector))).toBeTruthy();
  });
});
