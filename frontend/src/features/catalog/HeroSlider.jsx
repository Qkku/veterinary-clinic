import { useEffect, useState } from 'react';
import first from '@/assets/pets-1.jpg';
import second from '@/assets/pets-2.jpg';
import third from '@/assets/pets-3.jpg';

const slides = [
  { src: first, alt: 'Кошка и собака спят рядом' },
  { src: second, alt: 'Собака обнимает кошку' },
  { src: third, alt: 'Кот и улыбающаяся собака' },
];

const INTERVAL = 5000;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (paused || hovered) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => clearTimeout(timer);
  }, [index, paused, hovered]);

  const move = (step) => setIndex((i) => (i + step + slides.length) % slides.length);

  return (
    <section
      className="slider"
      aria-roledescription="карусель"
      aria-label="Фотографии питомцев"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="slider-frame">
        {slides.map((slide, i) => (
          <img key={slide.src} src={slide.src} alt={slide.alt} aria-hidden={i !== index} className={i === index ? 'current' : ''} />
        ))}
        <button type="button" className="slider-arrow prev" aria-label="Предыдущая фотография" onClick={() => move(-1)}>
          ‹
        </button>
        <button type="button" className="slider-arrow next" aria-label="Следующая фотография" onClick={() => move(1)}>
          ›
        </button>
      </div>
      <div className="slider-controls">
        {slides.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            className={i === index ? 'slider-dot current' : 'slider-dot'}
            aria-label={`Фотография ${i + 1}`}
            aria-current={i === index || undefined}
            onClick={() => setIndex(i)}
          />
        ))}
        <button
          type="button"
          className="slider-pause"
          aria-label={paused ? 'Включить автопрокрутку' : 'Остановить автопрокрутку'}
          onClick={() => setPaused((v) => !v)}
        >
          {paused ? '▶' : '❚❚'}
        </button>
      </div>
    </section>
  );
}
