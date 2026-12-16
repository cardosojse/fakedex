import {asset, typeName} from "../catalog";

export function TypeBadges({types}: {types: string[]}) {
  if (types.length === 0)
    return <span className="missing-value">Not specified</span>;
  return (
    <div className="type-badges flex flex-wrap gap-2">
      {types.map((type) => (
        <span key={type} className="type-badge">
          <img src={asset(type)} alt={typeName(type)} />
        </span>
      ))}
    </div>
  );
}
