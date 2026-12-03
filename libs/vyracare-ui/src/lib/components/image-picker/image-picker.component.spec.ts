import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VcImagePickerComponent } from './image-picker.component';

describe('VcImagePickerComponent', () => {
  let fixture: ComponentFixture<VcImagePickerComponent>;
  let component: VcImagePickerComponent;
  let input: HTMLInputElement;

  beforeEach(async () => {
    URL.createObjectURL = jest.fn().mockReturnValue('blob:preview');
    URL.revokeObjectURL = jest.fn();
    await TestBed.configureTestingModule({ imports: [VcImagePickerComponent] }).compileComponents();
    fixture = TestBed.createComponent(VcImagePickerComponent);
    component = fixture.componentInstance;
    component.inputId = 'photo';
    fixture.detectChanges();
    input = fixture.nativeElement.querySelector('input');
  });

  function choose(file: File): void {
    Object.defineProperty(input, 'files', { configurable: true, value: { item: () => file } });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  it('labels the input and describes accepted formats and errors', () => {
    expect(fixture.nativeElement.querySelector('label').htmlFor).toBe('photo');
    expect(input.getAttribute('accept')).toBe('image/jpeg,image/png');
    expect(input.getAttribute('aria-describedby')).toBe('photo-help photo-error');
  });

  it('emits a valid image and allows selecting the same file again', () => {
    const emit = jest.spyOn(component.selected, 'emit');
    const file = new File(['abc'], 'photo.png', { type: 'image/png' });
    choose(file);
    choose(file);
    expect(emit).toHaveBeenCalledTimes(2);
    expect(emit).toHaveBeenLastCalledWith(file);
    expect(component.error()).toBe('');
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('blob:preview');
    expect(fixture.nativeElement.textContent).toContain('photo.png');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  });

  it('shows the current image before selection and restores it when selection is invalid', () => {
    fixture.componentRef.setInput('imageUrl', 'https://example.test/photo.png');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe(component.imageUrl);
    choose(new File(['abc'], 'photo.png', { type: 'image/png' }));
    choose(new File(['abc'], 'bad.txt', { type: 'text/plain' }));
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe(component.imageUrl);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  });

  it('releases the preview on destruction', () => {
    choose(new File(['abc'], 'photo.png', { type: 'image/png' }));
    fixture.destroy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  });

  it.each([
    new File(['abc'], 'bad.txt', { type: 'text/plain' }),
    new File([], 'empty.png', { type: 'image/png' }),
    new File([new Uint8Array(513 * 1024)], 'large.jpg', { type: 'image/jpeg' })
  ])('rejects invalid image %s and announces the error', file => {
    const emit = jest.spyOn(component.selected, 'emit');
    choose(file);
    expect(emit).toHaveBeenLastCalledWith(null);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).not.toBe('');
  });

  it('clears selection and error on cancellation', () => {
    const emit = jest.spyOn(component.selected, 'emit');
    choose(new File([], 'empty.png', { type: 'image/png' }));
    input.dispatchEvent(new Event('cancel'));
    fixture.detectChanges();
    expect(emit).toHaveBeenLastCalledWith(null);
    expect(component.error()).toBe('');
  });
});
