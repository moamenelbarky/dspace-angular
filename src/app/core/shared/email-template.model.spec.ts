/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { DSpaceSerializer } from '../dspace-rest/dspace.serializer';
import { EmailTemplate } from './email-template.model';
import { EMAIL_TEMPLATE } from './email-template.resource-type';

describe('EmailTemplate', () => {
  it('should have the EMAIL_TEMPLATE resource type as static type', () => {
    expect(EmailTemplate.type).toBe(EMAIL_TEMPLATE);
    expect(EmailTemplate.type.value).toBe('emailtemplate');
  });

  it('should correctly instantiate an EmailTemplate', () => {
    const template = new EmailTemplate();
    template.name = 'test_template';
    template.content = '#set($subject="Test")\nHello world';
    template.subject = 'Test';
    template.mimetype = 'text/plain';
    template.etag = 'etag123';
    template.variables = [
      {
        index: 0,
        description: 'First parameter',
        placeholder: '${params[0]}',
      },
    ];

    expect(template.name).toBe('test_template');
    expect(template.getId()).toBe('test_template');
    expect(template.subject).toBe('Test');
    expect(template.content).toBe('#set($subject="Test")\nHello world');
    expect(template.variables.length).toBe(1);
    expect(template.variables[0].placeholder).toBe('${params[0]}');
  });

  it('should serialize and deserialize correctly with DSpaceSerializer', () => {
    const json = {
      name: 'register',
      content: '#set($subject="Register")\nWelcome ${params[0]}',
      subject: 'Register',
      mimetype: 'text/plain',
      lastModified: '2026-03-01T12:00:00Z',
      etag: 'abc-123',
      variables: [
        {
          index: 0,
          description: 'Registration URL',
          placeholder: '${params[0]}',
        },
      ],
      _links: {
        self: {
          href: 'http://localhost:8080/server/api/system/emailtemplates/register',
        },
      },
    };

    const serializer = new DSpaceSerializer(EmailTemplate);
    const deserialized = serializer.deserialize(json);
    expect(deserialized.name).toBe('register');
    expect(deserialized.subject).toBe('Register');
    expect(deserialized.etag).toBe('abc-123');
    expect(deserialized.variables[0].description).toBe('Registration URL');
    expect(deserialized._links.self.href).toBe('http://localhost:8080/server/api/system/emailtemplates/register');

    const serialized = serializer.serialize(deserialized);
    expect(serialized.name).toBe('register');
    expect(serialized.content).toBe(json.content);
    expect(serialized.subject).toBe('Register');
  });
});
