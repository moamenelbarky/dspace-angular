/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import {
  Component,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

import { EmailTemplateEditComponent } from './email-template-edit/email-template-edit.component';
import { EmailTemplateListComponent } from './email-template-list/email-template-list.component';
import { EmailTemplateStateService } from './email-template-state.service';

/**
 * Main administration page container for Email Templates management.
 * Provides the EmailTemplateStateService scoped to this component tree and
 * controls the collapsible sidebar layout.
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
@Component({
  selector: 'ds-admin-email-templates',
  imports: [
    EmailTemplateEditComponent,
    EmailTemplateListComponent,
    TranslateModule,
  ],
  providers: [EmailTemplateStateService],
  templateUrl: './admin-email-templates.component.html',
  styleUrls: ['./admin-email-templates.component.scss'],
})
export class AdminEmailTemplatesComponent implements OnInit {
  protected stateService = inject(EmailTemplateStateService);

  sidebarOpen = signal<boolean>(true);

  ngOnInit(): void {
    this.stateService.loadTemplates();
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }
}
