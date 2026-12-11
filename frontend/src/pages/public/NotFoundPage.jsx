import { ButtonLink } from '@/ui/Button';

export function NotFoundPage() {
  return (
    <div className="container page narrow center">
      <h1>Страница не найдена</h1>
      <p className="lead">Возможно, ссылка устарела или в адресе опечатка.</p>
      <ButtonLink to="/">На главную</ButtonLink>
    </div>
  );
}
