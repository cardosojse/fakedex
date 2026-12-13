import {asset} from "../catalog";
import imageBounds from "../image-bounds.json";

// Frame transparent source images without changing the original artwork files.
export function PokemonImage({
  path,
  label,
  className = "",
}: {
  path: string;
  label?: string;
  className?: string;
}) {
  const bounds = imageBounds[path as keyof typeof imageBounds];
  if (!bounds)
    return <img className={className} src={asset(path)} alt={label ?? ""} />;
  return (
    <svg
      className={`framed-image ${className}`}
      viewBox={`${bounds.left} ${bounds.top} ${bounds.right - bounds.left} ${bounds.bottom - bounds.top}`}
      preserveAspectRatio="xMidYMid meet"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <image href={asset(path)} width={bounds.width} height={bounds.height} />
    </svg>
  );
}
