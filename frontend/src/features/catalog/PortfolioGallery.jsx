import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { keys, useApiMutation } from '@/api/hooks';
import { deletePortfolioPhoto, getPortfolio, uploadImage } from '@/api/endpoints';
import { assetUrl } from '@/config';
import { Button } from '@/ui/Button';
import { ImagePicker } from '@/ui/form';
import { ErrorMessage, QueryState } from '@/ui/QueryState';

/** Public gallery; with `editable` it also lets the admin add and remove photos. */
export function PortfolioGallery({ groomerId, editable = false }) {
  const [file, setFile] = useState(null);
  const portfolio = useQuery({
    queryKey: keys.portfolio(groomerId),
    queryFn: ({ signal }) => getPortfolio(groomerId, { signal }),
  });
  const upload = useApiMutation((photo) => uploadImage('portfolio', groomerId, photo), {
    invalidate: [keys.portfolio(groomerId)],
    onSuccess: () => setFile(null),
  });
  const remove = useApiMutation(deletePortfolioPhoto, { invalidate: [keys.portfolio(groomerId)] });
  const busy = upload.isPending || remove.isPending;

  return (
    <div className="portfolio">
      <QueryState query={portfolio} empty={editable ? 'Фотографий пока нет.' : 'Мастер ещё не добавил работы.'}>
        {(photos) => (
          <div className="portfolio-grid">
            {photos.map((photo, i) => (
              <figure key={photo.id}>
                <a href={assetUrl(photo.imageUrl)} target="_blank" rel="noopener noreferrer">
                  <img src={assetUrl(photo.imageUrl)} alt={`Работа ${i + 1}`} loading="lazy" />
                </a>
                {editable && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => window.confirm('Удалить фотографию из портфолио?') && remove.mutate(photo.id)}
                  >
                    Удалить
                  </Button>
                )}
              </figure>
            ))}
          </div>
        )}
      </QueryState>
      {editable && (
        <div className="portfolio-upload">
          <ImagePicker file={file} onChange={setFile} label="Новая фотография" />
          <Button disabled={!file || busy} onClick={() => upload.mutate(file)}>
            {upload.isPending ? 'Загружаем…' : 'Добавить в портфолио'}
          </Button>
          <ErrorMessage error={upload.error ?? remove.error} />
        </div>
      )}
    </div>
  );
}
