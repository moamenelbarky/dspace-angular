/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { typedObject } from '@dspace/core/cache/builders/build-decorators';
import { CacheableObject } from '@dspace/core/cache/cacheable-object.model';
import { HALLink } from '@dspace/core/shared/hal-link.model';
import { ResourceType } from '@dspace/core/shared/resource-type';
import { excludeFromEquals } from '@dspace/core/utilities/equals.decorators';
import {
  autoserialize,
  deserialize,
} from 'cerialize';

import { EMAIL_TEMPLATE } from './email-template.resource-type';

/**
 * Interface representing a variable in an email template
 */
export interface EmailTemplateVariable {
  index: number;
  description: string;
  placeholder: string;
}

/**
 * Object representing an email template in DSpace
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
@typedObject
export class EmailTemplate implements CacheableObject {
  static type = EMAIL_TEMPLATE;

  /**
   * The object type
   */
  @excludeFromEquals
  @autoserialize
  type: ResourceType;

  /**
   * The unique identifier (name) of the email template
   */
  @autoserialize
  id: string;

  /**
   * The name of the email template
   */
  @autoserialize
  name: string;

  /**
   * The body content of the email template
   */
  @autoserialize
  content: string;

  /**
   * The subject line of the email template
   */
  @autoserialize
  subject: string;

  /**
   * The MIME type of the email template (e.g., text/plain, text/html)
   */
  @autoserialize
  mimetype: string;

  /**
   * The list of supported variables for this email template
   */
  @autoserialize
  variables: EmailTemplateVariable[];

  /**
   * The last modified timestamp of the email template
   */
  @autoserialize
  lastModified: string;

  /**
   * The ETag header value for concurrency control
   */
  @autoserialize
  etag: string;

  /**
   * The {@link HALLink}s for this email template
   */
  @deserialize
  _links: {
    self: HALLink;
  };

  /**
   * Returns the identifier of this template
   */
  getId(): string {
    return this.name || this.id;
  }
}
