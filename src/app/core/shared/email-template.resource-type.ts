/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { ResourceType } from './resource-type';

/**
 * The resource type for EmailTemplate
 *
 * Needs to be in a separate file to prevent circular
 * dependencies in webpack.
 */
export const EMAIL_TEMPLATE = new ResourceType('emailtemplate');
