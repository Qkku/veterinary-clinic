import { useEffect, useId, useState } from 'react';
import { assetUrl } from '@/config';

/** Label + control + hint + error with the aria wiring done once. */
export function Field({ label, hint, error, children, className }) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={['field', className].filter(Boolean).join(' ')}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': describedBy })}
      {hint && (
        <small id={`${id}-hint`} className="field-hint">
          {hint}
        </small>
      )}
      {error && (
        <small id={`${id}-error`} className="field-error">
          {error}
        </small>
      )}
    </div>
  );
}

export function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  const label = visible ? 'Скрыть пароль' : 'Показать пароль';
  return (
    <span className="password-input">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button type="button" aria-label={label} title={label} aria-pressed={visible} onClick={() => setVisible((v) => !v)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </span>
  );
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // ImagesController.MaxFileSize

export function ImagePicker({ currentUrl, file, onChange, label = 'Фотография' }) {
  const [preview, setPreview] = useState(null); // { file, url }
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) return undefined;
    const reader = new FileReader();
    reader.onload = () => setPreview({ file, url: reader.result });
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);

  const shown = (file && preview?.file === file ? preview.url : '') || assetUrl(currentUrl);

  return (
    <div className="field image-picker">
      <span className="field-label">{label}</span>
      {shown && <img className="image-preview" src={shown} alt="" />}
      <div className="actions">
        <label className="btn btn-secondary btn-sm file-button">
          {shown ? 'Выбрать другое фото' : 'Выбрать фото'}
          <input
            type="file"
            accept={IMAGE_TYPES.join(',')}
            onChange={(event) => {
              const selected = event.target.files?.[0];
              event.target.value = '';
              if (!selected) return;
              if (!IMAGE_TYPES.includes(selected.type) || selected.size > MAX_IMAGE_SIZE) {
                setError('Нужен файл JPG, PNG или WEBP размером до 5 МБ.');
                return;
              }
              setError('');
              onChange(selected);
            }}
          />
        </label>
        {file && (
          <button type="button" className="link-button" onClick={() => onChange(null)}>
            Отменить выбор
          </button>
        )}
      </div>
      <small className="field-hint">JPG, PNG или WEBP, до 5 МБ</small>
      {error && (
        <small className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
