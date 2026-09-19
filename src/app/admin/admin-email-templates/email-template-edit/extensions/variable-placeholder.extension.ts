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

export interface VariablePlaceholderAttributes {
  placeholder: string;
  description: string;
}

/**
 * Custom TipTap Node extension representing non-editable template and config variables
 * rendered as inline chips with their human-readable description.
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
export const VariablePlaceholderExtension = Node.create({
  name: 'variablePlaceholder',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      placeholder: {
        default: '',
      },
      description: {
        default: '',
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-variable-placeholder]',
        getAttrs: (element: HTMLElement) => ({
          placeholder: element.getAttribute('data-placeholder') || '',
          description: element.getAttribute('data-description') || '',
        }),
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const description = HTMLAttributes.description || HTMLAttributes.placeholder || '';
    return [
      'span',
      mergeAttributes(
        {
          'data-variable-placeholder': '',
          'data-placeholder': HTMLAttributes.placeholder,
          'data-description': HTMLAttributes.description,
          class: 'variable-chip badge bg-primary-subtle text-primary border border-primary px-2 py-1 mx-1 rounded user-select-none',
          contenteditable: 'false',
        },
        HTMLAttributes,
      ),
      description,
    ];
  },

  renderText({ node }) {
    return node.attrs.placeholder || '';
  },
});
