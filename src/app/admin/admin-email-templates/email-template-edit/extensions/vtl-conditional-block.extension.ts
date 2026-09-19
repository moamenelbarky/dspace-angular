/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import {
  mergeAttributes,
  Node,
} from '@tiptap/core';

export type VtlDirectiveType = 'if' | 'elseif' | 'else' | 'end';

export interface VtlConditionalBlockAttributes {
  directive: VtlDirectiveType;
  condition?: string | null;
}

/**
 * Custom TipTap Node extension representing non-editable Velocity Template Language (VTL)
 * conditional directive blocks (#if, #elseif, #else, #end), supporting logical operators (&&, ||, !).
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
export const VtlConditionalBlockExtension = Node.create({
  name: 'vtlConditionalBlock',
  group: 'block',
  atom: true,
  draggable: false,

  addAttributes() {
    return {
      directive: {
        default: 'if',
      },
      condition: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-vtl-conditional]',
        getAttrs: (element: HTMLElement) => ({
          directive: (element.getAttribute('data-directive') || 'if') as VtlDirectiveType,
          condition: element.getAttribute('data-condition') || null,
        }),
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const directive = HTMLAttributes.directive as VtlDirectiveType;
    const condition = HTMLAttributes.condition;

    let badgeClass = 'badge bg-primary-subtle text-primary border border-primary';
    let label = '🔀 IF';

    if (directive === 'if') {
      badgeClass = 'badge bg-primary-subtle text-primary border border-primary';
      label = `🔀 IF ${condition ? condition : ''}`;
    } else if (directive === 'elseif') {
      badgeClass = 'badge bg-info-subtle text-info border border-info';
      label = `🔀 ELSE IF ${condition ? condition : ''}`;
    } else if (directive === 'else') {
      badgeClass = 'badge bg-warning-subtle text-warning border border-warning';
      label = '🔀 ELSE';
    } else if (directive === 'end') {
      badgeClass = 'badge bg-secondary-subtle text-secondary border border-secondary';
      label = '🔀 END';
    }

    return [
      'div',
      mergeAttributes(
        {
          'data-vtl-conditional': '',
          'data-directive': directive,
          'data-condition': condition || '',
          class: `vtl-directive-marker my-2 py-1 px-3 rounded font-monospace small ${badgeClass} user-select-none d-inline-block`,
          contenteditable: 'false',
        },
        HTMLAttributes,
      ),
      label.trim(),
    ];
  },

  renderText({ node }) {
    const directive = node.attrs.directive as VtlDirectiveType;
    const condition = node.attrs.condition;

    if (directive === 'if') {
      return condition ? `#if( ${condition} )` : '#if()';
    }
    if (directive === 'elseif') {
      return condition ? `#elseif( ${condition} )` : '#elseif()';
    }
    if (directive === 'else') {
      return '#else';
    }
    if (directive === 'end') {
      return '#end';
    }
    return '';
  },
});
