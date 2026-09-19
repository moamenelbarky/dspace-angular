/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

export interface SlashCommandItem {
  title: string;
  description: string;
  placeholder: string;
  type: 'template' | 'config';
}

/**
 * Dropdown list component for slash-command variable suggestions.
 *
 * @author MoamenElbarky (moamen.elbarky@gmail.com)
 */
@Component({
  selector: 'ds-slash-command-list',
  imports: [
    CommonModule,
    TranslateModule,
  ],
  templateUrl: './slash-command-list.component.html',
  styleUrls: ['./slash-command-list.component.scss'],
})
export class SlashCommandListComponent {
  readonly items = input<SlashCommandItem[]>([]);
  readonly selectedIndex = model<number>(0);
  readonly selectItem = output<SlashCommandItem>();

  readonly listContainer = viewChild<ElementRef<HTMLDivElement>>('listContainer');

  /**
   * Select the specified item
   */
  chooseItem(item: SlashCommandItem): void {
    this.selectItem.emit(item);
  }

  /**
   * Handle keyboard navigation
   */
  onKeyDown(event: KeyboardEvent): boolean {
    if (event.key === 'ArrowUp') {
      this.upHandler();
      return true;
    }
    if (event.key === 'ArrowDown') {
      this.downHandler();
      return true;
    }
    if (event.key === 'Enter') {
      this.enterHandler();
      return true;
    }
    return false;
  }

  upHandler(): void {
    const list = this.items();
    if (list.length === 0) {
      return;
    }
    this.selectedIndex.update((current) => (current + list.length - 1) % list.length);
    this.scrollToSelected();
  }

  downHandler(): void {
    const list = this.items();
    if (list.length === 0) {
      return;
    }
    this.selectedIndex.update((current) => (current + 1) % list.length);
    this.scrollToSelected();
  }

  enterHandler(): void {
    const list = this.items();
    const idx = this.selectedIndex();
    if (list.length > 0 && idx >= 0 && idx < list.length) {
      this.chooseItem(list[idx]);
    }
  }

  private scrollToSelected(): void {
    setTimeout(() => {
      const container = this.listContainer()?.nativeElement;
      if (!container) {
        return;
      }
      const activeEl = container.querySelector('.active') as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    });
  }
}
