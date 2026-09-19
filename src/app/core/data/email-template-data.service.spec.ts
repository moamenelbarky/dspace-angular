/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { of } from 'rxjs';

import { RequestParam } from '../cache/models/request-param.model';
import { EmailTemplate } from '../shared/email-template.model';
import { testFindAllDataImplementation } from './base/find-all-data.spec';
import { EmailTemplateDataService } from './email-template-data.service';
import { FindListOptions } from './find-list-options.model';
import {
  GetRequest,
  PutRequest,
} from './request.models';

describe('EmailTemplateDataService', () => {
  let service: EmailTemplateDataService;
  let requestService: any;
  let rdbService: any;
  let objectCache: any;
  let halService: any;
  let notificationsService: any;

  const endpointURL = 'https://rest.api/system/emailtemplates';

  beforeEach(() => {
    requestService = {
      generateRequestId: jasmine.createSpy('generateRequestId').and.returnValue('request-id-123'),
      send: jasmine.createSpy('send'),
    };
    rdbService = {
      buildFromRequestUUID: jasmine.createSpy('buildFromRequestUUID').and.returnValue(of({})),
      buildSingle: jasmine.createSpy('buildSingle').and.returnValue(of({})),
    };
    objectCache = {
      getObjectByHref: jasmine.createSpy('getObjectByHref'),
    };
    halService = {
      getEndpoint: jasmine.createSpy('getEndpoint').and.returnValue(of(endpointURL)),
    };
    notificationsService = {};

    service = new EmailTemplateDataService(
      requestService,
      rdbService,
      objectCache,
      halService,
      notificationsService,
    );
  });

  describe('composition', () => {
    const initService = () => new EmailTemplateDataService(null, null, null, null, null);
    testFindAllDataImplementation(initService);
  });

  describe('findAll with searchTerm', () => {
    it('should add search-term param to FindListOptions when searchTerm is provided', (done) => {
      spyOn((service as any).findAllData, 'findAll').and.returnValue(of({} as any));

      service.findAll({ elementsPerPage: 10, searchTerm: 'test-term' }).subscribe(() => {
        expect((service as any).findAllData.findAll).toHaveBeenCalled();
        const callArgs = ((service as any).findAllData.findAll as jasmine.Spy).calls.argsFor(0);
        const options: FindListOptions = callArgs[0];
        expect(options.searchParams).toBeDefined();
        expect(options.searchParams.length).toBe(1);
        expect(options.searchParams[0]).toEqual(new RequestParam('search-term', 'test-term'));
        done();
      });
    });

    it('should not add search-term param when searchTerm is empty', (done) => {
      spyOn((service as any).findAllData, 'findAll').and.returnValue(of({} as any));

      service.findAll({ elementsPerPage: 10, searchTerm: '' }).subscribe(() => {
        expect((service as any).findAllData.findAll).toHaveBeenCalled();
        const callArgs = ((service as any).findAllData.findAll as jasmine.Spy).calls.argsFor(0);
        const options: FindListOptions = callArgs[0];
        expect(options.searchParams).toBeUndefined();
        done();
      });
    });
  });

  describe('findByIdConditional', () => {
    it('should delegate to findById when no etag is provided', () => {
      spyOn(service, 'findById').and.returnValue(of({} as any));
      service.findByIdConditional('test_template');
      expect(service.findById).toHaveBeenCalledWith('test_template', false, true);
    });

    it('should send a GetRequest with If-None-Match header when etag is provided', (done) => {
      service.findByIdConditional('test_template', 'etag123').subscribe(() => {
        expect(requestService.send).toHaveBeenCalled();
        const sentRequest = requestService.send.calls.argsFor(0)[0];
        expect(sentRequest instanceof GetRequest).toBeTrue();
        expect(sentRequest.options.headers.get('If-None-Match')).toBe('"etag123"');
        expect(rdbService.buildFromRequestUUID).toHaveBeenCalledWith('request-id-123');
        done();
      });
    });

    it('should not double quote an already quoted etag', (done) => {
      service.findByIdConditional('test_template', '"already-quoted"').subscribe(() => {
        const sentRequest = requestService.send.calls.argsFor(0)[0];
        expect(sentRequest.options.headers.get('If-None-Match')).toBe('"already-quoted"');
        done();
      });
    });
  });

  describe('updateTemplate', () => {
    const template = Object.assign(new EmailTemplate(), {
      name: 'register',
      content: 'Updated body',
      _links: {
        self: {
          href: `${endpointURL}/register`,
        },
      },
    });

    it('should send a PutRequest with body and If-Match header', (done) => {
      service.updateTemplate(template, 'etag-abc').subscribe(() => {
        expect(requestService.send).toHaveBeenCalled();
        const sentRequest = requestService.send.calls.argsFor(0)[0];
        expect(sentRequest instanceof PutRequest).toBeTrue();
        expect(sentRequest.href).toBe(`${endpointURL}/register`);
        expect(sentRequest.body).toEqual({ content: 'Updated body' });
        expect(sentRequest.options.headers.get('If-Match')).toBe('"etag-abc"');
        expect(rdbService.buildFromRequestUUID).toHaveBeenCalledWith('request-id-123');
        done();
      });
    });

    it('should support weak etag without altering W/ prefix', (done) => {
      service.updateTemplate(template, 'W/"weak-tag"').subscribe(() => {
        const sentRequest = requestService.send.calls.argsFor(0)[0];
        expect(sentRequest.options.headers.get('If-Match')).toBe('W/"weak-tag"');
        done();
      });
    });
  });
});
