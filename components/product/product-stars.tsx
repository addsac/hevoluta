import { StarIcon } from '@heroicons/react/20/solid';

export default function ProductStars({ averageScore }: { averageScore: number }) {
  if (!Number.isFinite(averageScore) || averageScore <= 0) return null;
  const average = Math.round(averageScore * 2) / 2;

  return (
    <span
      className="flex gap-0.5"
      role="img"
      aria-label={`Valutazione media ${averageScore.toLocaleString('it-IT', {
        maximumFractionDigits: 1
      })} su 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className="relative">
          <StarIcon className={`h-5 w-5 ${star <= average ? 'text-ocean' : 'text-line'}`} />
          {star === average + 0.5 && (
            <StarIcon className="absolute inset-0 h-5 w-5 text-ocean [clip-path:inset(0_50%_0_0)]" />
          )}
        </span>
      ))}
    </span>
  );
}
