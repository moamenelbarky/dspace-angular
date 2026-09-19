/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import {
  assembleFullContent,
  parseVtlContentToTipTapDoc,
  serializeTipTapDocToVtl,
  splitTemplateHeaderAndBody,
} from './vtl-parser.util';

describe('VTL Parser and Conditional Block Extension', () => {
  describe('splitTemplateHeaderAndBody', () => {
    it('should correctly separate header comments and #set directive from body', () => {
      const raw = `## Template header comments
## Parameters: {0} url
#set( $subject = 'Registration Confirmation' )

Dear User,
Please visit the link below:
\${params[0]}`;

      const result = splitTemplateHeaderAndBody(raw);
      expect(result.subject).toBe('Registration Confirmation');
      expect(result.header).toContain('#set( $subject = \'Registration Confirmation\' )');
      expect(result.body).toContain('Dear User,');
      expect(result.body).toContain('${params[0]}');
    });

    it('should support double quotes in #set($subject = "...")', () => {
      const raw = `#set($subject="Test Double Quotes")\nBody content`;
      const result = splitTemplateHeaderAndBody(raw);
      expect(result.subject).toBe('Test Double Quotes');
      expect(result.body).toBe('Body content');
    });

    it('should handle templates without #set directive gracefully', () => {
      const raw = `Plain body with no headers`;
      const result = splitTemplateHeaderAndBody(raw);
      expect(result.subject).toBeNull();
      expect(result.header).toBe('');
      expect(result.body).toBe(raw);
    });
  });

  describe('assembleFullContent', () => {
    it('should reassemble header and body identically', () => {
      const header = '## Header\n#set($subject="Sub")\n\n';
      const body = 'Body line 1\nBody line 2';
      expect(assembleFullContent(header, body)).toBe(`${header}${body}`);
    });
  });

  describe('parseVtlContentToTipTapDoc and serializeTipTapDocToVtl', () => {
    it('should parse simple text with variables into paragraph and variablePlaceholder nodes', () => {
      const body = 'Welcome ${params[0]} to ${config.get(\'dspace.name\')}';
      const doc = parseVtlContentToTipTapDoc(body, [
        { index: 0, description: 'User name', placeholder: '${params[0]}' },
      ]);

      expect(doc.content.length).toBe(1);
      const paragraph = doc.content[0];
      expect(paragraph.type).toBe('paragraph');

      const variableNodes = paragraph.content.filter((n: any) => n.type === 'variablePlaceholder');
      expect(variableNodes.length).toBe(2);
      expect(variableNodes[0].attrs.placeholder).toBe('${params[0]}');
      expect(variableNodes[0].attrs.description).toBe('User name');

      const serialized = serializeTipTapDocToVtl(doc);
      expect(serialized).toBe(body);
    });

    it('should parse VTL conditional directives (#if, #elseif, #else, #end)', () => {
      const body = `#if( $params[7] )
Access valid until \${params[7]}.
#elseif( $params[5] )
Additional note: \${params[5]}
#else
Standard access
#end`;

      const doc = parseVtlContentToTipTapDoc(body);
      expect(doc.content.length).toBe(7);

      expect(doc.content[0].type).toBe('vtlConditionalBlock');
      expect(doc.content[0].attrs.directive).toBe('if');
      expect(doc.content[0].attrs.condition).toBe('$params[7]');

      expect(doc.content[2].type).toBe('vtlConditionalBlock');
      expect(doc.content[2].attrs.directive).toBe('elseif');
      expect(doc.content[2].attrs.condition).toBe('$params[5]');

      expect(doc.content[4].type).toBe('vtlConditionalBlock');
      expect(doc.content[4].attrs.directive).toBe('else');
      expect(doc.content[4].attrs.condition).toBeNull();

      expect(doc.content[6].type).toBe('vtlConditionalBlock');
      expect(doc.content[6].attrs.directive).toBe('end');
      expect(doc.content[6].attrs.condition).toBeNull();

      const serialized = serializeTipTapDocToVtl(doc);
      expect(serialized).toBe(body);
    });

    it('should support logical operators (&&, ||, !) inside condition expressions', () => {
      const conditions = [
        '$params[7] && $params[5]',
        '$params[7] || $params[5]',
        '!$params[3]',
        '$params[7] && !$params[3]',
        '($x || $y) && !$z',
      ];

      for (const cond of conditions) {
        const body = `#if( ${cond} )\nInner content\n#end`;
        const doc = parseVtlContentToTipTapDoc(body);

        expect(doc.content[0].type).toBe('vtlConditionalBlock');
        expect(doc.content[0].attrs.directive).toBe('if');
        expect(doc.content[0].attrs.condition).toBe(cond);

        const serialized = serializeTipTapDocToVtl(doc);
        expect(serialized).toBe(body);
      }
    });

    it('should accurately round-trip realistic backend template content with #if blocks', () => {
      const realisticBody = `#if( $params[7] )
Your access will last until \${params[7]}.
#end
#if( $params[5] )
An additional message from the approver follows:
\${params[5]}
#end`;

      const doc = parseVtlContentToTipTapDoc(realisticBody);
      const serialized = serializeTipTapDocToVtl(doc);
      expect(serialized).toBe(realisticBody);
    });
  });
});
