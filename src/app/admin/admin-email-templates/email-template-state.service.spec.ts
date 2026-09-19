import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { EmailTemplateDataService } from '../../core/data/email-template-data.service';
import { PaginatedList } from '../../core/data/paginated-list.model';
import { NotificationsService } from '../../core/notification-system/notifications.service';
import { EmailTemplate } from '../../core/shared/email-template.model';
import { createPaginatedList } from '../../core/testing/utils.test';
import {
  createFailedRemoteDataObject$,
  createSuccessfulRemoteDataObject$,
} from '../../core/utilities/remote-data.utils';
import { EmailTemplateStateService } from './email-template-state.service';

describe('EmailTemplateStateService', () => {
  let service: EmailTemplateStateService;
  let emailTemplateDataService: jasmine.SpyObj<EmailTemplateDataService>;
  let notificationsService: jasmine.SpyObj<NotificationsService>;
  let translateService: jasmine.SpyObj<TranslateService>;

  const mockTemplate1: EmailTemplate = Object.assign(new EmailTemplate(), {
    name: 'test-template-1',
    subject: 'Test Subject 1',
    content: 'Subject: Test\nBody 1',
    mimetype: 'text/plain',
    etag: 'W/"etag-1"',
  });

  const mockTemplate2: EmailTemplate = Object.assign(new EmailTemplate(), {
    name: 'test-template-2',
    subject: 'Test Subject 2',
    content: 'Subject: Test 2\nBody 2',
    mimetype: 'text/html',
    etag: 'W/"etag-2"',
  });

  const mockPaginatedList: PaginatedList<EmailTemplate> = createPaginatedList([
    mockTemplate1,
    mockTemplate2,
  ]);

  beforeEach(() => {
    emailTemplateDataService = jasmine.createSpyObj('EmailTemplateDataService', [
      'findAll',
      'updateTemplate',
    ]);
    notificationsService = jasmine.createSpyObj('NotificationsService', [
      'success',
      'error',
      'warning',
    ]);
    translateService = jasmine.createSpyObj('TranslateService', ['get']);
    translateService.get.and.callFake((key: string) => of(key));

    emailTemplateDataService.findAll.and.returnValue(
      createSuccessfulRemoteDataObject$(mockPaginatedList),
    );

    TestBed.configureTestingModule({
      providers: [
        EmailTemplateStateService,
        { provide: EmailTemplateDataService, useValue: emailTemplateDataService },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: TranslateService, useValue: translateService },
      ],
    });

    service = TestBed.inject(EmailTemplateStateService);
  });

  it('should be created with default values and computed pagination', () => {
    expect(service).toBeTruthy();
    expect(service.templates()).toEqual([]);
    expect(service.selectedTemplate()).toBeNull();
    expect(service.searchTerm()).toBe('');
    expect(service.currentPage()).toBe(1);
    expect(service.pageSize()).toBe(10);
    expect(service.totalElements()).toBe(0);
    expect(service.isLoading()).toBeFalse();
    expect(service.paginationOptions().currentPage).toBe(1);
    expect(service.paginationOptions().pageSize).toBe(10);
  });

  it('should load templates using findAll with empty searchTerm', () => {
    service.loadTemplates();

    expect(emailTemplateDataService.findAll).toHaveBeenCalledWith({
      currentPage: 1,
      elementsPerPage: 10,
      searchTerm: '',
    });
    expect(service.templates().length).toBe(2);
    expect(service.totalElements()).toBe(2);
    expect(service.isLoading()).toBeFalse();
  });

  it('should pass searchTerm in options when searchTerm is provided', () => {
    service.searchTerm.set('test');
    service.loadTemplates();

    expect(emailTemplateDataService.findAll).toHaveBeenCalledWith({
      currentPage: 1,
      elementsPerPage: 10,
      searchTerm: 'test',
    });
    expect(service.templates().length).toBe(2);
  });

  it('should update selection on selectTemplate', () => {
    service.selectTemplate(mockTemplate1);
    expect(service.selectedTemplate()).toEqual(mockTemplate1);

    service.selectTemplate(null);
    expect(service.selectedTemplate()).toBeNull();
  });

  it('should update search term and reset page on setSearchTerm', () => {
    spyOn(service, 'loadTemplates');
    service.currentPage.set(3);

    service.setSearchTerm('query');

    expect(service.searchTerm()).toBe('query');
    expect(service.currentPage()).toBe(1);
    expect(service.loadTemplates).toHaveBeenCalled();
  });

  it('should update page on setPage and update computed pagination', () => {
    spyOn(service, 'loadTemplates');
    service.setPage(2);

    expect(service.currentPage()).toBe(2);
    expect(service.paginationOptions().currentPage).toBe(2);
    expect(service.loadTemplates).toHaveBeenCalled();
  });

  it('should update page size and reset page on setPageSize', () => {
    spyOn(service, 'loadTemplates');
    service.currentPage.set(4);

    service.setPageSize(20);

    expect(service.pageSize()).toBe(20);
    expect(service.currentPage()).toBe(1);
    expect(service.paginationOptions().pageSize).toBe(20);
    expect(service.loadTemplates).toHaveBeenCalled();
  });

  describe('saveTemplate', () => {
    beforeEach(() => {
      service.selectTemplate(mockTemplate1);
    });

    it('should save template and notify on success', () => {
      const updatedTmpl = Object.assign(new EmailTemplate(), mockTemplate1, {
        content: 'Updated content',
        etag: 'W/"etag-new"',
      });
      emailTemplateDataService.updateTemplate.and.returnValue(
        createSuccessfulRemoteDataObject$(updatedTmpl),
      );
      spyOn(service, 'loadTemplates');

      service.saveTemplate('Updated content', 'W/"etag-1"');

      expect(emailTemplateDataService.updateTemplate).toHaveBeenCalled();
      expect(notificationsService.success).toHaveBeenCalled();
      expect(service.selectedTemplate()).toEqual(updatedTmpl);
      expect(service.loadTemplates).toHaveBeenCalled();
    });

    it('should notify conflict error on 412 Precondition Failed', () => {
      const errorRD = createFailedRemoteDataObject$<EmailTemplate>(
        'Precondition Failed',
        412,
      );
      emailTemplateDataService.updateTemplate.and.returnValue(errorRD);

      service.saveTemplate('Updated content', 'W/"etag-1"');

      expect(notificationsService.error).toHaveBeenCalled();
      expect(translateService.get).toHaveBeenCalledWith(
        'admin.email-templates.editor.save.conflict',
      );
    });

    it('should notify precondition required error on 428', () => {
      const errorRD = createFailedRemoteDataObject$<EmailTemplate>(
        'Precondition Required',
        428,
      );
      emailTemplateDataService.updateTemplate.and.returnValue(errorRD);

      service.saveTemplate('Updated content', 'W/"etag-1"');

      expect(notificationsService.error).toHaveBeenCalled();
      expect(translateService.get).toHaveBeenCalledWith(
        'admin.email-templates.editor.save.precondition-required',
      );
    });

    it('should notify validation error on 400', () => {
      const errorRD = createFailedRemoteDataObject$<EmailTemplate>(
        'Bad Request',
        400,
      );
      emailTemplateDataService.updateTemplate.and.returnValue(errorRD);

      service.saveTemplate('Updated content', 'W/"etag-1"');

      expect(notificationsService.error).toHaveBeenCalled();
      expect(translateService.get).toHaveBeenCalledWith(
        'admin.email-templates.editor.save.validation-error',
      );
    });

    it('should notify fallback generic error on unmapped error status', () => {
      const errorRD = createFailedRemoteDataObject$<EmailTemplate>(
        'Internal Server Error',
        500,
      );
      emailTemplateDataService.updateTemplate.and.returnValue(errorRD);

      service.saveTemplate('Updated content', 'W/"etag-1"');

      expect(notificationsService.error).toHaveBeenCalled();
      expect(translateService.get).toHaveBeenCalledWith(
        'admin.email-templates.editor.save.error',
      );
    });
  });
});
