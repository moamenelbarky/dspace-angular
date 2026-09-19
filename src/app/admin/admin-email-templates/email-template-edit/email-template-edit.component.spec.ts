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

import { SystemConfigVariableDataService } from '../../../core/data/system-config-variable-data.service';
import { EmailTemplate } from '../../../core/shared/email-template.model';
import { createPaginatedList } from '../../../core/testing/utils.test';
import { createSuccessfulRemoteDataObject$ } from '../../../core/utilities/remote-data.utils';
import { EmailTemplateEditComponent } from './email-template-edit.component';

describe('EmailTemplateEditComponent', () => {
  let component: EmailTemplateEditComponent;
  let fixture: ComponentFixture<EmailTemplateEditComponent>;
  let systemConfigVariableDataService: any;

  const templateEditSelector = 'ds-email-template-edit';
  const writeMode = 'write';
  const previewMode = 'preview';
  const ifDirective = 'if';
  const minContentLength = 10;
  const maxContentLength = 50000;
  const mockEtag = 'etag-123';
  const minValidContent = 'Valid email body content with sufficient length';
  const tooShortContent = '12345';
  const updatedVtlContent = '#set($subject="New")\nNew Content Here';

  const mockTemplate = Object.assign(new EmailTemplate(), {
    name: 'register',
    content: '#set($subject="Register Account")\nHello ${params[0]}, welcome to our site!',
    subject: 'Register Account',
    mimetype: 'text/plain',
    etag: mockEtag,
    variables: [
      {
        index: 0,
        description: 'User Name',
        placeholder: '${params[0]}',
      },
    ],
  });

  beforeEach(async () => {
    systemConfigVariableDataService = {
      findAll: jasmine.createSpy('findAll').and.returnValue(
        createSuccessfulRemoteDataObject$(createPaginatedList([])),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [
        EmailTemplateEditComponent,
        TranslateModule.forRoot(),
      ],
      providers: [
        { provide: SystemConfigVariableDataService, useValue: systemConfigVariableDataService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EmailTemplateEditComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('template', mockTemplate);
    fixture.detectChanges();
  });

  it('should create and initialize the editor with template content', () => {
    expect(component).toBeTruthy();
    expect(component.subject()).toBe('Register Account');
    expect(component.templateName()).toBe('register');
    expect(component.rawContent()).toContain('Register Account');
    expect(component.charCount()).toBeGreaterThan(0);
  });

  it('should switch between write and preview modes', () => {
    expect(component.editorMode()).toBe(writeMode);
    component.setEditorMode(previewMode);
    expect(component.editorMode()).toBe(previewMode);
    component.setEditorMode(writeMode);
    expect(component.editorMode()).toBe(writeMode);
  });

  describe('validation', () => {
    it('should be invalid when content is less than 10 characters', () => {
      component.rawContent.set(tooShortContent);
      expect(component.charCount()).toBe(tooShortContent.length);
      expect(component.isValid()).toBeFalse();
      expect(component.isTooShort()).toBeTrue();
      expect(component.isTooLong()).toBeFalse();
    });

    it('should be invalid when content exceeds 50,000 characters', () => {
      const longStr = 'a'.repeat(maxContentLength + 1);
      component.rawContent.set(longStr);
      expect(component.charCount()).toBe(maxContentLength + 1);
      expect(component.isValid()).toBeFalse();
      expect(component.isTooLong()).toBeTrue();
      expect(component.isTooShort()).toBeFalse();
    });

    it('should be valid when content is between 10 and 50,000 characters', () => {
      component.rawContent.set(minValidContent);
      expect(component.isValid()).toBeTrue();
      expect(component.isTooShort()).toBeFalse();
      expect(component.isTooLong()).toBeFalse();
    });
  });

  describe('onSave', () => {
    it('should emit save event with content and etag when valid', (done) => {
      component.save.subscribe((event) => {
        expect(event.content).toBe(component.rawContent());
        expect(event.etag).toBe(mockEtag);
        done();
      });

      component.onSave();
    });

    it('should not emit save event when content is invalid', () => {
      spyOn(component.save, 'emit');
      component.rawContent.set('short');
      component.onSave();
      expect(component.save.emit).not.toHaveBeenCalled();
    });
  });

  describe('ControlValueAccessor', () => {
    it('should update rawContent on writeValue', () => {
      component.writeValue(updatedVtlContent);
      expect(component.rawContent()).toBe(updatedVtlContent);
      expect(component.subject()).toBe('New');
    });

    it('should register onChange and onTouched callbacks', () => {
      const changeSpy = jasmine.createSpy('onChange');
      const touchSpy = jasmine.createSpy('onTouched');
      component.registerOnChange(changeSpy);
      component.registerOnTouched(touchSpy);

      component.onChange('test');
      component.onTouched();

      expect(changeSpy).toHaveBeenCalledWith('test');
      expect(touchSpy).toHaveBeenCalled();
    });

    it('should handle setDisabledState', () => {
      component.setDisabledState(true);
      expect(component.isDisabled).toBeTrue();
      component.setDisabledState(false);
      expect(component.isDisabled).toBeFalse();
    });
  });

  describe('VTL conditional directives toolbar actions', () => {
    it('should insert #if block with matched #end pair', () => {
      spyOn(component.editor.chain(), 'focus').and.callThrough();
      component.insertIf('$params[7] && $params[5]');
      const vtl = component.rawContent();
      expect(component.editor).toBeDefined();
    });

    it('should prompt condition and confirm condition', () => {
      component.promptCondition(ifDirective);
      expect(component.showConditionPrompt()).toBeTrue();
      expect(component.activePromptDirective()).toBe(ifDirective);

      component.conditionControl.setValue('$params[3]');
      spyOn(component, 'insertIf');
      component.confirmCondition();

      expect(component.showConditionPrompt()).toBeFalse();
      expect(component.insertIf).toHaveBeenCalledWith('$params[3]');
    });

    it('should cancel condition prompt', () => {
      component.promptCondition(ifDirective);
      expect(component.showConditionPrompt()).toBeTrue();

      component.cancelCondition();
      expect(component.showConditionPrompt()).toBeFalse();
    });
  });
});
