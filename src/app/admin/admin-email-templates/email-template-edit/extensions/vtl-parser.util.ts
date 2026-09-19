/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { EmailTemplateVariable } from '../../../../core/shared/email-template.model';
import { SystemConfigVariable } from '../../../../core/shared/system-config-variable.model';
import { VtlDirectiveType } from './vtl-conditional-block.extension';

export interface SplitTemplateResult {
  header: string;
  body: string;
  subject: string | null;
}

/**
 * Splits a raw email template into its header portion (comments + #set directive)
 * and its body content portion for the visual editor.
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
export function splitTemplateHeaderAndBody(rawContent: string): SplitTemplateResult {
  if (!rawContent) {
    return { header: '', body: '', subject: null };
  }

  // Regex to detect #set( $subject = "..." ) or #set($subject = '...')
  const subjectRegex = /^(.*?(?:^|\n)\s*#set\s*\(\s*\$subject\s*=\s*["'](.*?)["']\s*\)\s*(?:\r?\n)?)([\s\S]*)$/m;
  const match = rawContent.match(subjectRegex);

  if (match) {
    return {
      header: match[1],
      subject: match[2],
      body: match[3],
    };
  }

  // Fallback: If no #set directive, check if there's header comments starting with ##
  return {
    header: '',
    body: rawContent,
    subject: null,
  };
}

/**
 * Reassembles header and body into the full raw content.
 */
export function assembleFullContent(header: string, body: string): string {
  return `${header || ''}${body || ''}`;
}

/**
 * Parses raw VTL body string into a TipTap ProseMirror JSON document.
 */
export function parseVtlContentToTipTapDoc(
  bodyText: string,
  variables: EmailTemplateVariable[] = [],
  configVariables: SystemConfigVariable[] = [],
): any {
  if (!bodyText) {
    return {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
        },
      ],
    };
  }

  // Build variable maps for quick lookup of descriptions
  const varMap = new Map<string, string>();
  for (const v of variables) {
    if (v.placeholder && v.description) {
      varMap.set(v.placeholder.trim(), v.description);
      // Also match without spaces or variations if any
      const normalized = v.placeholder.replace(/\s+/g, '');
      varMap.set(normalized, v.description);
    }
  }

  for (const c of configVariables) {
    if (c.placeholder) {
      varMap.set(c.placeholder.trim(), `${c.key} — ${c.value || ''}`);
      const normalized = c.placeholder.replace(/\s+/g, '');
      varMap.set(normalized, `${c.key} — ${c.value || ''}`);
    }
  }

  // Split lines
  const lines = bodyText.split(/\r?\n/);
  const content: any[] = [];

  // Regexes for VTL directives supporting logical operators (&&, ||, !)
  const ifRegex = /^\s*#if\s*\(\s*([\s\S]+?)\s*\)\s*$/;
  const elseIfRegex = /^\s*#elseif\s*\(\s*([\s\S]+?)\s*\)\s*$/;
  const elseRegex = /^\s*#else\s*$/;
  const endRegex = /^\s*#end\s*$/;

  for (const line of lines) {
    const ifMatch = line.match(ifRegex);
    if (ifMatch) {
      content.push({
        type: 'vtlConditionalBlock',
        attrs: {
          directive: 'if',
          condition: ifMatch[1].trim(),
        },
      });
      continue;
    }

    const elseIfMatch = line.match(elseIfRegex);
    if (elseIfMatch) {
      content.push({
        type: 'vtlConditionalBlock',
        attrs: {
          directive: 'elseif',
          condition: elseIfMatch[1].trim(),
        },
      });
      continue;
    }

    if (elseRegex.test(line)) {
      content.push({
        type: 'vtlConditionalBlock',
        attrs: {
          directive: 'else',
          condition: null,
        },
      });
      continue;
    }

    if (endRegex.test(line)) {
      content.push({
        type: 'vtlConditionalBlock',
        attrs: {
          directive: 'end',
          condition: null,
        },
      });
      continue;
    }

    // Normal paragraph line: parse inline variables ${...}
    const paragraphContent = parseInlineVariables(line, varMap);
    if (paragraphContent.length > 0) {
      content.push({
        type: 'paragraph',
        content: paragraphContent,
      });
    } else {
      content.push({
        type: 'paragraph',
      });
    }
  }

  if (content.length === 0) {
    content.push({ type: 'paragraph' });
  }

  return {
    type: 'doc',
    content,
  };
}

/**
 * Parses inline text with ${...} variables into TipTap inline nodes
 */
function parseInlineVariables(line: string, varMap: Map<string, string>): any[] {
  if (!line) {
    return [];
  }

  const nodes: any[] = [];
  const varRegex = /\$\{[^}]+\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = varRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({
        type: 'text',
        text: line.substring(lastIndex, match.index),
      });
    }

    const placeholder = match[0];
    const normalized = placeholder.replace(/\s+/g, '');
    const description = varMap.get(placeholder.trim()) || varMap.get(normalized) || placeholder;

    nodes.push({
      type: 'variablePlaceholder',
      attrs: {
        placeholder,
        description,
      },
    });

    lastIndex = match.index + placeholder.length;
  }

  if (lastIndex < line.length) {
    nodes.push({
      type: 'text',
      text: line.substring(lastIndex),
    });
  }

  return nodes;
}

/**
 * Serializes a TipTap document back into raw VTL text
 */
export function serializeTipTapDocToVtl(doc: any): string {
  if (!doc || !doc.content || !Array.isArray(doc.content)) {
    return '';
  }

  const lines: string[] = [];

  for (const block of doc.content) {
    if (block.type === 'vtlConditionalBlock') {
      const directive = block.attrs?.directive as VtlDirectiveType;
      const condition = block.attrs?.condition;

      if (directive === 'if') {
        lines.push(condition ? `#if( ${condition} )` : '#if()');
      } else if (directive === 'elseif') {
        lines.push(condition ? `#elseif( ${condition} )` : '#elseif()');
      } else if (directive === 'else') {
        lines.push('#else');
      } else if (directive === 'end') {
        lines.push('#end');
      }
    } else if (block.type === 'paragraph') {
      if (!block.content || block.content.length === 0) {
        lines.push('');
      } else {
        let lineText = '';
        for (const inline of block.content) {
          if (inline.type === 'text') {
            lineText += inline.text || '';
          } else if (inline.type === 'variablePlaceholder') {
            lineText += inline.attrs?.placeholder || '';
          }
        }
        lines.push(lineText);
      }
    }
  }

  return lines.join('\n');
}
