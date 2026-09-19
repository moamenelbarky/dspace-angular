/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import {
  ApplicationRef,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  EnvironmentInjector,
  forwardRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormControl,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  NgbDropdownModule,
  NgbTooltipModule,
} from '@ng-bootstrap/ng-bootstrap';
import {
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import { Editor } from '@tiptap/core';
import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import { TiptapEditorDirective } from 'ngx-tiptap';

import { SystemConfigVariableDataService } from '../../../core/data/system-config-variable-data.service';
import { EmailTemplate } from '../../../core/shared/email-template.model';
import { SystemConfigVariable } from '../../../core/shared/system-config-variable.model';
import { EmailTemplateStateService } from '../email-template-state.service';
import { SlashCommandExtension } from './extensions/slash-command.extension';
import {
  SlashCommandItem,
  SlashCommandListComponent,
} from './extensions/slash-command-list.component';
import { VariablePlaceholderExtension } from './extensions/variable-placeholder.extension';
import { VtlConditionalBlockExtension } from './extensions/vtl-conditional-block.extension';
import {
  assembleFullContent,
  parseVtlContentToTipTapDoc,
  serializeTipTapDocToVtl,
  splitTemplateHeaderAndBody,
} from './extensions/vtl-parser.util';

/**
 * Rich TipTap & VTL editor component for editing and previewing email templates.
 * Supports ControlValueAccessor, direct state service injection, non-editable
 * variable placeholder chips, VTL conditional blocks, and real-time character validation.
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
@Component({
  selector: 'ds-email-template-edit',
  imports: [
    NgbDropdownModule,
    NgbTooltipModule,
    ReactiveFormsModule,
    SlashCommandListComponent,
    TiptapEditorDirective,
    TranslateModule,
  ],
  templateUrl: './email-template-edit.component.html',
  styleUrls: ['./email-template-edit.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => EmailTemplateEditComponent),
      multi: true,
    },
  ],
})
export class EmailTemplateEditComponent implements OnInit, OnDestroy, ControlValueAccessor {
  readonly template = input<EmailTemplate | null>(null);
  readonly save = output<{ content: string; etag: string }>();

  readonly editorContainer = viewChild<ElementRef<HTMLDivElement>>('editorContainer');

  protected stateService = inject(EmailTemplateStateService, { optional: true });
  protected systemConfigVariableDataService = inject(SystemConfigVariableDataService);
  protected translateService = inject(TranslateService);
  protected environmentInjector = inject(EnvironmentInjector);
  protected appRef = inject(ApplicationRef);
  private destroyRef = inject(DestroyRef);

  editor!: Editor;
  headerContent = '';
  configVariablesList: SystemConfigVariable[] = [];
  isDisabled = false;

  readonly activeTemplate = computed(() => this.template() ?? this.stateService?.selectedTemplate() ?? null);

  editorMode = signal<'write' | 'preview'>('write');
  rawContent = signal<string>('');
  subject = signal<string>('');
  templateName = signal<string>('');
  showConditionPrompt = signal<boolean>(false);
  activePromptDirective = signal<'if' | 'elseif'>('if');
  availableVariables = signal<SlashCommandItem[]>([]);
  conditionControl = new FormControl<string>('');

  charCount = computed(() => this.rawContent().length);
  isValid = computed(() => this.charCount() >= 10 && this.charCount() <= 50000);
  isTooShort = computed(() => this.charCount() < 10);
  isTooLong = computed(() => this.charCount() > 50000);

  previewBlocks = computed(() => {
    const raw = this.rawContent();
    const split = splitTemplateHeaderAndBody(raw);
    const doc = parseVtlContentToTipTapDoc(
      split.body,
      this.activeTemplate()?.variables || [],
      this.configVariablesList,
    );
    return doc?.content || [];
  });

  onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  constructor() {
    effect(() => {
      const tmpl = this.activeTemplate();
      if (tmpl) {
        this.updateFromTemplate(tmpl);
      }
    });
  }

  ngOnInit(): void {
    this.initEditor();
    this.loadConfigVariables();
  }

  ngOnDestroy(): void {
    if (this.editor) {
      this.editor.destroy();
    }
  }

  writeValue(value: string): void {
    if (value !== undefined && value !== null) {
      this.rawContent.set(value);
      const split = splitTemplateHeaderAndBody(value);
      this.headerContent = split.header;
      if (split.subject) {
        this.subject.set(split.subject);
      }
      if (this.editor) {
        const doc = parseVtlContentToTipTapDoc(
          split.body,
          this.activeTemplate()?.variables || [],
          this.configVariablesList,
        );
        this.editor.commands.setContent(doc);
      }
    }
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
    if (this.editor) {
      this.editor.setEditable(!isDisabled);
    }
  }

  private initEditor(): void {
    this.editor = new Editor({
      extensions: [
        StarterKit.configure({
          heading: false,
        }),
        Placeholder.configure({
          placeholder: this.translateService.instant('admin.email-templates.editor.slash.hint') || 'Type / to insert a variable',
        }),
        VariablePlaceholderExtension,
        VtlConditionalBlockExtension,
        SlashCommandExtension.configure({
          getItems: () => this.availableVariables(),
          environmentInjector: this.environmentInjector,
          appRef: this.appRef,
        }),
      ],
      content: '',
      onUpdate: ({ editor }) => {
        const bodyVtl = serializeTipTapDocToVtl(editor.getJSON());
        const fullContent = assembleFullContent(this.headerContent, bodyVtl);
        this.rawContent.set(fullContent);
        this.onChange(fullContent);
        this.onTouched();
      },
    });

    const tmpl = this.activeTemplate();
    if (tmpl) {
      this.updateFromTemplate(tmpl);
    }
  }

  private loadConfigVariables(): void {
    this.systemConfigVariableDataService.findAll({ elementsPerPage: 100 }).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((rd) => {
      if (rd?.payload?.page) {
        this.configVariablesList = rd.payload.page;
        this.refreshAvailableVariables();
      }
    });
  }

  private updateFromTemplate(template: EmailTemplate): void {
    this.templateName.set(template.name || '');
    this.subject.set(template.subject || '');

    const split = splitTemplateHeaderAndBody(template.content);
    this.headerContent = split.header;
    if (!this.subject() && split.subject) {
      this.subject.set(split.subject);
    }

    this.rawContent.set(template.content || '');

    if (this.editor) {
      const doc = parseVtlContentToTipTapDoc(
        split.body,
        template.variables || [],
        this.configVariablesList,
      );
      this.editor.commands.setContent(doc);
    }

    this.refreshAvailableVariables();
  }

  private refreshAvailableVariables(): void {
    const items: SlashCommandItem[] = [];

    const currentTemplate = this.activeTemplate();
    if (currentTemplate?.variables) {
      for (const v of currentTemplate.variables) {
        items.push({
          title: `{${v.index}}`,
          description: v.description,
          placeholder: v.placeholder,
          type: 'template',
        });
      }
    }

    for (const c of this.configVariablesList) {
      items.push({
        title: c.key,
        description: c.value ? `Value: ${c.value}` : '',
        placeholder: c.placeholder,
        type: 'config',
      });
    }

    this.availableVariables.set(items);
  }

  setEditorMode(mode: 'write' | 'preview'): void {
    this.editorMode.set(mode);
  }

  promptCondition(directive: 'if' | 'elseif'): void {
    this.activePromptDirective.set(directive);
    this.conditionControl.setValue('');
    this.showConditionPrompt.set(true);
  }

  confirmCondition(): void {
    const condition = this.conditionControl.value?.trim();
    const directive = this.activePromptDirective();
    this.showConditionPrompt.set(false);

    if (directive === 'if') {
      this.insertIf(condition || '$params[0]');
    } else {
      this.insertElseIf(condition || '$params[0]');
    }
  }

  cancelCondition(): void {
    this.showConditionPrompt.set(false);
    this.conditionControl.setValue('');
  }

  insertIf(condition: string): void {
    if (!this.editor) {
      return;
    }
    this.editor
      .chain()
      .focus()
      .insertContent([
        {
          type: 'vtlConditionalBlock',
          attrs: { directive: 'if', condition },
        },
        {
          type: 'paragraph',
        },
        {
          type: 'vtlConditionalBlock',
          attrs: { directive: 'end', condition: null },
        },
      ])
      .run();
  }

  insertElseIf(condition: string): void {
    if (!this.editor) {
      return;
    }
    this.editor
      .chain()
      .focus()
      .insertContent({
        type: 'vtlConditionalBlock',
        attrs: { directive: 'elseif', condition },
      })
      .run();
  }

  insertElse(): void {
    if (!this.editor) {
      return;
    }
    this.editor
      .chain()
      .focus()
      .insertContent({
        type: 'vtlConditionalBlock',
        attrs: { directive: 'else', condition: null },
      })
      .run();
  }

  insertEnd(): void {
    if (!this.editor) {
      return;
    }
    this.editor
      .chain()
      .focus()
      .insertContent({
        type: 'vtlConditionalBlock',
        attrs: { directive: 'end', condition: null },
      })
      .run();
  }

  onSave(): void {
    const tmpl = this.activeTemplate();
    if (this.isValid() && tmpl) {
      if (this.stateService) {
        this.stateService.saveTemplate(this.rawContent(), tmpl.etag);
      }
      this.save.emit({
        content: this.rawContent(),
        etag: tmpl.etag,
      });
    }
  }
}
