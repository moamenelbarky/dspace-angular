/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import {
  ApplicationRef,
  createComponent,
  EnvironmentInjector,
} from '@angular/core';
import { Extension } from '@tiptap/core';
import Suggestion from '@tiptap/suggestion';
import tippy, { Instance as TippyInstance } from 'tippy.js';

import {
  SlashCommandItem,
  SlashCommandListComponent,
} from './slash-command-list.component';

export interface SlashCommandOptions {
  getItems: () => SlashCommandItem[];
  environmentInjector: EnvironmentInjector;
  appRef: ApplicationRef;
}

/**
 * TipTap extension that provides a slash (/) command dropdown for inserting variables.
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
export const SlashCommandExtension = Extension.create<SlashCommandOptions>({
  name: 'slashCommand',

  addOptions() {
    return {
      getItems: () => [],
      environmentInjector: null as any,
      appRef: null as any,
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        char: '/',
        items: ({ query }) => {
          const allItems = this.options.getItems() || [];
          if (!query) {
            return allItems;
          }
          const lower = query.toLowerCase();
          return allItems.filter((item) =>
            item.title.toLowerCase().includes(lower) ||
            item.description.toLowerCase().includes(lower) ||
            item.placeholder.toLowerCase().includes(lower),
          );
        },
        command: ({ editor, range, props }) => {
          editor
            .chain()
            .focus()
            .deleteRange(range)
            .insertContent({
              type: 'variablePlaceholder',
              attrs: {
                placeholder: props.placeholder,
                description: props.description || props.title,
              },
            })
            .run();
        },
        render: () => {
          let componentRef: any;
          let popup: TippyInstance[];

          return {
            onStart: (props) => {
              const injector = this.options.environmentInjector;
              const appRef = this.options.appRef;

              if (!injector || !appRef) {
                return;
              }

              componentRef = createComponent(SlashCommandListComponent, {
                environmentInjector: injector,
              });

              componentRef.setInput('items', props.items);
              componentRef.instance.selectItem.subscribe((item: SlashCommandItem) => {
                props.command(item);
              });

              appRef.attachView(componentRef.hostView);
              componentRef.changeDetectorRef.detectChanges();

              popup = tippy('body', {
                getReferenceClientRect: props.clientRect,
                appendTo: () => document.body,
                content: componentRef.location.nativeElement,
                showOnCreate: true,
                interactive: true,
                trigger: 'manual',
                placement: 'bottom-start',
              });
            },

            onUpdate: (props) => {
              if (componentRef) {
                componentRef.setInput('items', props.items);
                componentRef.instance.selectedIndex.set(0);
                componentRef.changeDetectorRef.detectChanges();
              }

              if (popup && popup[0]) {
                popup[0].setProps({
                  getReferenceClientRect: props.clientRect,
                });
              }
            },

            onKeyDown: (props) => {
              if (props.event.key === 'Escape') {
                if (popup && popup[0]) {
                  popup[0].hide();
                }
                return true;
              }

              return componentRef ? componentRef.instance.onKeyDown(props.event) : false;
            },

            onExit: () => {
              if (popup && popup[0]) {
                popup[0].destroy();
              }
              if (componentRef) {
                this.options.appRef.detachView(componentRef.hostView);
                componentRef.destroy();
              }
            },
          };
        },
      }),
    ];
  },
});
