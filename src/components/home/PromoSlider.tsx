import Link from "next/link";

interface PromoSlide {
  id: string;
  title: string;
  image: string;
  href: string;
}

const SLIDES: PromoSlide[] = [
  { id: "kukulu", title: "Kukulu", image: "/ads/kukulu.jpg", href: "/games" },
  { id: "et-pool", title: "Et Pool", image: "/ads/et-pool.jpg", href: "/games" },
  { id: "conquer", title: "Conquer", image: "/ads/conquer.jpg", href: "/games" },
  { id: "gebeta-board", title: "Gebeta", image: "/ads/gebeta-board.jpg", href: "/games" },
  { id: "run-senzero", title: "Run Senzero", image: "/ads/run-senzero.jpg", href: "/games" },
  { id: "enkokelesh", title: "Enkokelesh", image: "/ads/enkokelesh.jpg", href: "/games" },
  { id: "mamo", title: "Mamo", image: "/ads/mamo.jpg", href: "/games" },
];

export function PromoSlider() {
  const loopSlides = [...SLIDES, ...SLIDES];

  return (
    <div className="relative overflow-hidden py-1">
      {/* Subtle left & right fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-gebeta-black to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-gebeta-black to-transparent"
      />

      <div className="animate-marquee gap-4">
        {loopSlides.map((slide, idx) => (
          <Link
            key={`${slide.id}-${idx}`}
            href={slide.href}
            aria-label={slide.title}
            className="group relative w-56 sm:w-64 shrink-0 aspect-[16/9] overflow-hidden rounded-xl border border-gebeta-gold/30 bg-gebeta-black shadow-md hover:border-gebeta-gold transition-colors"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.image}
              alt={slide.title}
              loading="lazy"
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </Link>
        ))}
      </div>
    </div>
  );
}
