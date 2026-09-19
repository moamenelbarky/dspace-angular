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
import { SystemConfigVariable } from '../../core/shared/system-config-variable.model';
import { HostWindowServiceMock } from '../../core/testing/host-window-service.mock';
import { PaginationServiceStub } from '../../core/testing/pagination-service.stub';
import { createPaginatedList } from '../../core/testing/utils.test';
import { createSuccessfulRemoteDataObject$ } from '../../core/utilities/remote-data.utils';
import { HostWindowService } from '../../shared/host-window.service';
import { AdminEmailTemplatesComponent } from './admin-email-templates.component';
import { EmailTemplateEditComponent } from './email-template-edit/email-template-edit.component';
import { EmailTemplateListComponent } from './email-template-list/email-template-list.component';
import { EmailTemplateStateService } from './email-template-state.service';

describe('AdminEmailTemplatesComponent Integration', () => {
  let fixture: ComponentFixture<AdminEmailTemplatesComponent>;
  let component: AdminEmailTemplatesComponent;
  let stateService: EmailTemplateStateService;
  let emailTemplateDataService: any;
  let systemConfigVariableDataService: any;
  let notificationsService: any;

  const mockTemplates = [
    Object.assign(new EmailTemplate(), {
      name: 'register',
      content: '#set($subject="Register Account")\nDear ${params[0]}, welcome to our site!',
      subject: 'Register Account',
      mimetype: 'text/plain',
      etag: 'etag-integration-1',
      variables: [
        {
          index: 0,
          description: 'Registration URL',
          placeholder: '${params[0]}',
        },
      ],
    }),
    Object.assign(new EmailTemplate(), {
      name: 'request_item.granted_token',
      content: '#set($subject="Item Request Approved")\n#if( $params[7] )\nYour access will last until ${params[7]}.\n#end',
      subject: 'Item Request Approved',
      mimetype: 'text/plain',
      etag: 'etag-integration-2',
      variables: [
        {
          index: 7,
          description: 'Access Expiration Date',
          placeholder: '${params[7]}',
        },
      ],
    }),
  ];

  const mockConfigVariables = [
    Object.assign(new SystemConfigVariable(), {
      key: 'dspace.name',
      value: 'DSpace Institutional Repository',
      placeholder: "${config.get('dspace.name')}",
    }),
  ];

  const templateListSelector = 'ds-email-template-list';
  const templateEditSelector = 'ds-email-template-edit';

  const getListComponent = (): EmailTemplateListComponent =>
    fixture.debugElement.query(By.css(templateListSelector))?.componentInstance;
  const getEditComponent = (): EmailTemplateEditComponent =>
    fixture.debugElement.query(By.css(templateEditSelector))?.componentInstance;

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
        createSuccessfulRemoteDataObject$(createPaginatedList(mockConfigVariables)),
      ),
    };

    notificationsService = {
      success: jasmine.createSpy('success'),
      error: jasmine.createSpy('error'),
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
    stateService = fixture.debugElement.injector.get(EmailTemplateStateService);
    fixture.detectChanges();
  });

  it('should render template list and edit components in the DOM', () => {
    expect(fixture.debugElement.query(By.css(templateListSelector))).toBeTruthy();
    expect(fixture.debugElement.query(By.css(templateEditSelector))).toBeTruthy();
  });

  it('should flow selection from list component to edit component via state service', () => {
    expect(stateService.selectedTemplate()).toBeNull();

    // Select second template from list
    const listComponent = getListComponent();
    listComponent.onSelectTemplate(mockTemplates[1]);
    fixture.detectChanges();

    expect(stateService.selectedTemplate()).toEqual(mockTemplates[1]);

    // Verify edit component received template
    const editComponent = getEditComponent();
    expect(editComponent.activeTemplate()).toEqual(mockTemplates[1]);
    expect(editComponent.subject()).toBe('Item Request Approved');
  });

  it('should flow save from edit component to parent service call with ETag', () => {
    stateService.selectTemplate(mockTemplates[0]);
    fixture.detectChanges();

    const editComponent = getEditComponent();
    editComponent.onSave();

    expect(emailTemplateDataService.updateTemplate).toHaveBeenCalled();
    const calledArgs = emailTemplateDataService.updateTemplate.calls.argsFor(0);
    expect(calledArgs[0].content).toContain('Register Account');
    expect(calledArgs[1]).toBe('etag-integration-1');
    expect(notificationsService.success).toHaveBeenCalled();
  });

  it('should enforce character count boundaries end-to-end', () => {
    stateService.selectTemplate(mockTemplates[0]);
    fixture.detectChanges();

    const editComponent = getEditComponent();

    // Below minimum length (< 10)
    editComponent.rawContent.set('12345');
    expect(editComponent.isValid()).toBeFalse();

    // Valid length (>= 10 and <= 50,000)
    editComponent.rawContent.set('Valid content with more than 10 characters');
    expect(editComponent.isValid()).toBeTrue();

    // Above maximum length (> 50,000)
    editComponent.rawContent.set('X'.repeat(50001));
    expect(editComponent.isValid()).toBeFalse();
  });
});
