/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { DSpaceSerializer } from '../dspace-rest/dspace.serializer';
import { SystemConfigVariable } from './system-config-variable.model';
import { SYSTEM_CONFIG_VARIABLE } from './system-config-variable.resource-type';

describe('SystemConfigVariable', () => {
  it('should have the SYSTEM_CONFIG_VARIABLE resource type as static type', () => {
    expect(SystemConfigVariable.type).toBe(SYSTEM_CONFIG_VARIABLE);
    expect(SystemConfigVariable.type.value).toBe('systemconfigvariable');
  });

  it('should correctly instantiate a SystemConfigVariable', () => {
    const configVar = new SystemConfigVariable();
    configVar.key = 'dspace.name';
    configVar.value = 'DSpace Repository';
    configVar.placeholder = "${config.get('dspace.name')}";

    expect(configVar.key).toBe('dspace.name');
    expect(configVar.getId()).toBe('dspace.name');
    expect(configVar.value).toBe('DSpace Repository');
    expect(configVar.placeholder).toBe("${config.get('dspace.name')}");
  });

  it('should serialize and deserialize correctly with DSpaceSerializer', () => {
    const json = {
      key: 'dspace.ui.url',
      value: 'http://localhost:4000',
      placeholder: "${config.get('dspace.ui.url')}",
      _links: {
        self: {
          href: 'http://localhost:8080/server/api/system/systemconfigvariables/dspace.ui.url',
        },
      },
    };

    const serializer = new DSpaceSerializer(SystemConfigVariable);
    const deserialized = serializer.deserialize(json);
    expect(deserialized.key).toBe('dspace.ui.url');
    expect(deserialized.value).toBe('http://localhost:4000');
    expect(deserialized.placeholder).toBe("${config.get('dspace.ui.url')}");
    expect(deserialized._links.self.href).toBe('http://localhost:8080/server/api/system/systemconfigvariables/dspace.ui.url');

    const serialized = serializer.serialize(deserialized);
    expect(serialized.key).toBe('dspace.ui.url');
    expect(serialized.value).toBe('http://localhost:4000');
  });
});
