import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';

/** Accessible single-image chooser. The server must also validate file content. */
@Component({
  selector: 'vc-image-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="inputId">{{ label }}</label>
    <input [id]="inputId" type="file" accept="image/jpeg,image/png" [attr.aria-describedby]="inputId + '-help ' + inputId + '-error'" (change)="choose($event)" (cancel)="cancel()">
    <p [id]="inputId + '-help'">JPEG ou PNG, até {{ maxBytes / 1024 }} KB.</p>
    <p [id]="inputId + '-error'" role="alert">{{ error() }}</p>
  `
})
export class VcImagePickerComponent {
  @Input({ required: true }) inputId = '';
  @Input() label = 'Selecionar imagem';
  @Input() maxBytes = 512 * 1024;
  @Output() selected = new EventEmitter<File | null>();
  readonly error = signal('');

  choose(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    input.value = '';
    if (!file) { this.cancel(); return; }
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size === 0 || file.size > this.maxBytes) {
      this.error.set('Escolha uma imagem JPEG ou PNG dentro do limite de tamanho.');
      this.selected.emit(null);
      return;
    }
    this.error.set('');
    this.selected.emit(file);
  }

  cancel(): void { this.error.set(''); this.selected.emit(null); }
}
