import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnDestroy, Output, signal } from '@angular/core';

/** Reusable image chooser with a local preview. The server must also validate file content. */
@Component({
  selector: 'vc-image-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './image-picker.component.html',
  styleUrls: ['./image-picker.component.scss']
})
export class VcImagePickerComponent implements OnDestroy {
  @Input({ required: true }) inputId = '';
  @Input() label = 'Selecionar imagem';
  @Input() previewLabel = 'Imagem';
  @Input() maxBytes = 512 * 1024;
  @Input() imageUrl = '';
  @Input() initials = '';
  @Output() selected = new EventEmitter<File | null>();
  readonly error = signal('');
  readonly preview = signal('');
  readonly fileName = signal('');

  choose(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    input.value = '';
    if (!file) { this.cancel(); return; }
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size === 0 || file.size > this.maxBytes) {
      this.clearPreview();
      this.error.set('Escolha uma imagem JPEG ou PNG dentro do limite de tamanho.');
      this.selected.emit(null);
      return;
    }
    this.clearPreview();
    this.preview.set(URL.createObjectURL(file));
    this.fileName.set(file.name);
    this.error.set('');
    this.selected.emit(file);
  }

  cancel(): void { this.clearPreview(); this.error.set(''); this.selected.emit(null); }
  ngOnDestroy(): void { this.clearPreview(); }

  private clearPreview(): void {
    const url = this.preview();
    if (url) URL.revokeObjectURL(url);
    this.preview.set('');
    this.fileName.set('');
  }
}
