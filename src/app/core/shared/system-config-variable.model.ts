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

import { SYSTEM_CONFIG_VARIABLE } from './system-config-variable.resource-type';

/**
 * Object representing a system configuration variable in DSpace
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
@typedObject
export class SystemConfigVariable implements CacheableObject {
  static type = SYSTEM_CONFIG_VARIABLE;

  /**
   * The object type
   */
  @excludeFromEquals
  @autoserialize
  type: ResourceType;

  /**
   * The unique identifier (key)
   */
  @autoserialize
  id: string;

  /**
   * The configuration key (e.g. dspace.name, dspace.url)
   */
  @autoserialize
  key: string;

  /**
   * The current value of the configuration variable
   */
  @autoserialize
  value: string;

  /**
   * The placeholder syntax for VTL templates (e.g. ${config.get('dspace.name')})
   */
  @autoserialize
  placeholder: string;

  /**
   * The {@link HALLink}s for this system config variable
   */
  @deserialize
  _links: {
    self: HALLink;
  };

  /**
   * Returns the identifier of this config variable
   */
  getId(): string {
    return this.key || this.id;
  }
}
