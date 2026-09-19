/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import {
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  ReactiveFormsModule,
} from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import {
  debounceTime,
  distinctUntilChanged,
} from 'rxjs/operators';

import { EmailTemplate } from '../../../core/shared/email-template.model';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { EmailTemplateStateService } from '../email-template-state.service';

/**
 * Sidebar list component displaying available email templates with search,
 * active item highlighting, and pagination controls.
 * Consumes the scoped EmailTemplateStateService.
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
@Component({
  selector: 'ds-email-template-list',
  imports: [
    PaginationComponent,
    ReactiveFormsModule,
    TranslateModule,
  ],
  templateUrl: './email-template-list.component.html',
  styleUrls: ['./email-template-list.component.scss'],
})
export class EmailTemplateListComponent implements OnInit {
  readonly state = inject(EmailTemplateStateService);
  private destroyRef = inject(DestroyRef);

  searchControl = new FormControl<string>('');

  ngOnInit(): void {
    const initialTerm = this.state.searchTerm();
    if (initialTerm) {
      this.searchControl.setValue(initialTerm, { emitEvent: false });
    }

    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((term: string | null) => {
      this.state.setSearchTerm(term || '');
    });
  }

  onSelectTemplate(template: EmailTemplate): void {
    this.state.selectTemplate(template);
  }

  onPageChange(page: number): void {
    this.state.setPage(page);
  }

  onPageSizeChange(size: number): void {
    this.state.setPageSize(size);
  }

  clearSearch(): void {
    this.searchControl.setValue('');
  }
}
