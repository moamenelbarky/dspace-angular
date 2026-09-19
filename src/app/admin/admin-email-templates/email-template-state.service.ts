/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import {
  computed,
  DestroyRef,
  inject,
  Injectable,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PaginationComponentOptions } from '@dspace/core/pagination/pagination-component-options.model';
import { TranslateService } from '@ngx-translate/core';

import {
  EmailTemplateDataService,
  EmailTemplateFindListOptions,
} from '../../core/data/email-template-data.service';
import { NotificationsService } from '../../core/notification-system/notifications.service';
import { EmailTemplate } from '../../core/shared/email-template.model';
import { getFirstCompletedRemoteData } from '../../core/shared/operators';

/**
 * Mapping interface of HTTP status codes to i18n translation keys.
 */
export interface StatusCodeErrorMap {
  [statusCode: number]: string;
}

/**
 * Dictionary mapping HTTP error status codes to localized toast notification keys for template saving.
 */
export const SAVE_ERROR_I18N_MAP: StatusCodeErrorMap = {
  412: 'admin.email-templates.editor.save.conflict',
  428: 'admin.email-templates.editor.save.precondition-required',
  400: 'admin.email-templates.editor.save.validation-error',
};

/**
 * Default fallback i18n translation key for save errors.
 */
export const DEFAULT_SAVE_ERROR_I18N = 'admin.email-templates.editor.save.error';

/**
 * Service managing reactive state and operations for the Email Templates admin interface.
 * Scoped to AdminEmailTemplatesComponent via component providers.
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
@Injectable()
export class EmailTemplateStateService {
  protected emailTemplateDataService = inject(EmailTemplateDataService);
  protected notificationsService = inject(NotificationsService);
  protected translateService = inject(TranslateService);
  private destroyRef = inject(DestroyRef);

  readonly templates = signal<EmailTemplate[]>([]);
  readonly selectedTemplate = signal<EmailTemplate | null>(null);
  readonly searchTerm = signal<string>('');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(10);
  readonly totalElements = signal<number>(0);
  readonly isLoading = signal<boolean>(false);

  readonly paginationOptions = computed<PaginationComponentOptions>(() =>
    Object.assign(new PaginationComponentOptions(), {
      id: 'email-templates-pagination',
      pageSize: this.pageSize(),
      currentPage: this.currentPage(),
      pageSizeOptions: [5, 10, 20, 50],
    }),
  );

  /**
   * Set the currently selected email template.
   *
   * @param template The template to select, or null to clear selection.
   */
  selectTemplate(template: EmailTemplate | null): void {
    this.selectedTemplate.set(template);
  }

  /**
   * Update the search query term and reload templates starting from page 1.
   *
   * @param term The search term string.
   */
  setSearchTerm(term: string): void {
    this.searchTerm.set(term);
    this.currentPage.set(1);
    this.loadTemplates();
  }

  /**
   * Navigate to a specific pagination page and reload templates.
   *
   * @param page The 1-based page number.
   */
  setPage(page: number): void {
    this.currentPage.set(page);
    this.loadTemplates();
  }

  /**
   * Update the pagination page size, reset to page 1, and reload templates.
   *
   * @param size The number of items per page.
   */
  setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    this.loadTemplates();
  }

  /**
   * Fetch email templates from the backend matching current search and pagination state.
   */
  loadTemplates(): void {
    this.isLoading.set(true);

    const options: EmailTemplateFindListOptions = {
      currentPage: this.currentPage(),
      elementsPerPage: this.pageSize(),
      searchTerm: this.searchTerm().trim(),
    };

    this.emailTemplateDataService
      .findAll(options)
      .pipe(getFirstCompletedRemoteData(), takeUntilDestroyed(this.destroyRef))
      .subscribe((rd) => {
        this.isLoading.set(false);
        if (rd.hasSucceeded && rd.payload) {
          this.templates.set(rd.payload.page || []);
          this.totalElements.set(rd.payload.totalElements || 0);

          // Maintain active selection across page refreshes if present
          const currentSelected = this.selectedTemplate();
          if (currentSelected) {
            const matched = rd.payload.page.find(
              (t) => t.name === currentSelected.name,
            );
            if (matched) {
              this.selectedTemplate.set(matched);
            }
          }
        } else if (rd.hasFailed) {
          this.templates.set([]);
          this.totalElements.set(0);
          this.notificationsService.error(
            null,
            this.translateService.get('admin.email-templates.retrieval.error'),
          );
        }
      });
  }

  /**
   * Save changes to the currently selected template with optimistic concurrency check.
   *
   * @param content The updated template body/VTL content.
   * @param etag The ETag header value for optimistic locking (If-Match).
   */
  saveTemplate(content: string, etag: string): void {
    const current = this.selectedTemplate();
    if (!current) {
      return;
    }

    const templateToUpdate: EmailTemplate = Object.assign(
      new EmailTemplate(),
      current,
      {
        content,
      },
    );

    this.emailTemplateDataService
      .updateTemplate(templateToUpdate, etag)
      .pipe(getFirstCompletedRemoteData(), takeUntilDestroyed(this.destroyRef))
      .subscribe((rd) => {
        if (rd.hasSucceeded && rd.payload) {
          this.notificationsService.success(
            null,
            this.translateService.get(
              'admin.email-templates.editor.save.success',
            ),
          );
          this.selectedTemplate.set(rd.payload);
          this.loadTemplates();
        } else {
          this.handleSaveError(rd.statusCode);
        }
      });
  }

  /**
   * Display an error notification mapped from HTTP status code.
   *
   * @param statusCode The HTTP status code of the failed response.
   */
  private handleSaveError(statusCode?: number): void {
    const i18nKey = (statusCode && SAVE_ERROR_I18N_MAP[statusCode]) || DEFAULT_SAVE_ERROR_I18N;
    this.notificationsService.error(
      null,
      this.translateService.get(i18nKey),
    );
  }
}
