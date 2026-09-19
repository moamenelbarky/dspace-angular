/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import {
  hasNoValue,
  hasValue,
  isEmpty,
  isNotEmpty,
} from '@dspace/shared/utils/empty.util';
import {
  Observable,
  of,
} from 'rxjs';
import {
  switchMap,
  take,
} from 'rxjs/operators';

import { RemoteDataBuildService } from '../cache/builders/remote-data-build.service';
import { RequestParam } from '../cache/models/request-param.model';
import { ObjectCacheService } from '../cache/object-cache.service';
import { HttpOptions } from '../dspace-rest/dspace-rest.service';
import { NotificationsService } from '../notification-system/notifications.service';
import { EmailTemplate } from '../shared/email-template.model';
import { FollowLinkConfig } from '../shared/follow-link-config.model';
import { HALEndpointService } from '../shared/hal-endpoint.service';
import {
  FindAllData,
  FindAllDataImpl,
} from './base/find-all-data';
import { IdentifiableDataService } from './base/identifiable-data.service';
import { FindListOptions } from './find-list-options.model';
import { PaginatedList } from './paginated-list.model';
import { RemoteData } from './remote-data';
import {
  GetRequest,
  PutRequest,
} from './request.models';
import { RequestService } from './request.service';

/**
 * FindListOptions extended with optional searchTerm for email template filtering.
 */
export interface EmailTemplateFindListOptions extends FindListOptions {
  searchTerm?: string;
}

/**
 * Data service to retrieve and modify email templates
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
@Injectable({ providedIn: 'root' })
export class EmailTemplateDataService extends IdentifiableDataService<EmailTemplate> implements FindAllData<EmailTemplate> {
  private findAllData: FindAllDataImpl<EmailTemplate>;

  constructor(
    protected requestService: RequestService,
    protected rdbService: RemoteDataBuildService,
    protected objectCache: ObjectCacheService,
    protected halService: HALEndpointService,
    protected notificationsService: NotificationsService,
  ) {
    super('emailtemplates', requestService, rdbService, objectCache, halService);

    this.findAllData = new FindAllDataImpl(this.linkPath, requestService, rdbService, objectCache, halService, this.responseMsToLive);
  }

  /**
   * Returns {@link RemoteData} of all email templates with pagination and optional search term
   *
   * @param options                     Find list options object with optional searchTerm
   * @param useCachedVersionIfAvailable If this is true, the request will only be sent if there's
   *                                    no valid cached version. Defaults to true
   * @param reRequestOnStale            Whether or not the request should automatically be re-
   *                                    requested after the response becomes stale
   * @param linksToFollow               List of {@link FollowLinkConfig} that indicate which
   *                                    {@link HALLink}s should be automatically resolved
   */
  findAll(
    options: EmailTemplateFindListOptions = {},
    useCachedVersionIfAvailable = true,
    reRequestOnStale = true,
    ...linksToFollow: FollowLinkConfig<EmailTemplate>[]
  ): Observable<RemoteData<PaginatedList<EmailTemplate>>> {
    const searchParams = [...(options.searchParams || [])];
    if (isNotEmpty(options.searchTerm)) {
      searchParams.push(new RequestParam('search-term', options.searchTerm));
    }
    const mergedOptions = searchParams.length > 0
      ? Object.assign(new FindListOptions(), options, { searchParams })
      : options;

    return this.findAllData.findAll(mergedOptions, useCachedVersionIfAvailable, reRequestOnStale, ...linksToFollow);
  }

  /**
   * Returns {@link RemoteData} of an email template, conditionally sending If-None-Match header
   * for 304 Not Modified caching support.
   *
   * @param name The name of the email template
   * @param etag Optional ETag value for conditional GET
   * @param linksToFollow Optional links to follow
   */
  findByIdConditional(
    name: string,
    etag?: string,
    ...linksToFollow: FollowLinkConfig<EmailTemplate>[]
  ): Observable<RemoteData<EmailTemplate>> {
    if (hasNoValue(etag) || isEmpty(etag)) {
      return this.findById(name, false, true, ...linksToFollow);
    }

    const href$ = this.getIDHrefObs(encodeURIComponent(name), ...linksToFollow);
    return href$.pipe(
      take(1),
      switchMap((href: string) => {
        const requestId = this.requestService.generateRequestId();
        const formattedEtag = etag.startsWith('"') || etag.startsWith('W/"') ? etag : `"${etag}"`;
        const options: HttpOptions = {
          headers: new HttpHeaders({
            'If-None-Match': formattedEtag,
          }),
        };
        const request = new GetRequest(requestId, href, null, options);
        if (hasValue(this.responseMsToLive)) {
          request.responseMsToLive = this.responseMsToLive;
        }
        this.requestService.send(request, false);
        return this.rdbService.buildFromRequestUUID<EmailTemplate>(requestId);
      }),
    );
  }

  /**
   * Updates an email template using PUT with an optional If-Match header for optimistic concurrency control.
   *
   * @param template The template to update (must contain name and content)
   * @param etag The ETag value for the If-Match header
   */
  updateTemplate(
    template: EmailTemplate,
    etag?: string,
  ): Observable<RemoteData<EmailTemplate>> {
    const href$ = template._links?.self?.href
      ? of(template._links.self.href)
      : this.getIDHrefObs(encodeURIComponent(template.name));

    return href$.pipe(
      take(1),
      switchMap((href: string) => {
        const requestId = this.requestService.generateRequestId();
        const body = { content: template.content };
        let options: HttpOptions;

        if (hasValue(etag) && isNotEmpty(etag)) {
          const formattedEtag = etag.startsWith('"') || etag.startsWith('W/"') ? etag : `"${etag}"`;
          options = {
            headers: new HttpHeaders({
              'If-Match': formattedEtag,
            }),
          };
        }

        const request = new PutRequest(requestId, href, body, options);
        if (hasValue(this.responseMsToLive)) {
          request.responseMsToLive = this.responseMsToLive;
        }

        this.requestService.send(request);
        return this.rdbService.buildFromRequestUUID<EmailTemplate>(requestId);
      }),
    );
  }
}
