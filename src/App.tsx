import {useEffect, useRef, useState} from "react";
import {appearanceLabel, displayName, pokemons, variantsFor} from "./catalog";
import {Catalog} from "./components/Catalog";
import {Icon, Pokeball} from "./components/Icon";
import {Summary} from "./components/Summary";
import {VariantSelector} from "./components/VariantSelector";
import {PokemonImage} from "./components/PokemonImage";

function readRoute() {
  const hash = window.location.hash;
  if (
    hash === "#catalog" ||
    (!hash && window.location.pathname.endsWith("/fakedex.html"))
  )
    return "catalog";
  const num = hash.match(/^#pokemon\/(\d+)$/)?.[1]?.padStart(3, "0");
  return pokemons.find((pokemon) => pokemon.num === num)?.num ?? "001";
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [variantId, setVariantId] = useState("normal");
  const pendingVariant = useRef("normal");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const isCatalog = route === "catalog";
  const index = Math.max(
    0,
    pokemons.findIndex((pokemon) => pokemon.num === route),
  );
  const pokemon = pokemons[index];
  const variants = variantsFor(pokemon);
  const variant = variants.find((item) => item.id === variantId) ?? variants[0];
  const activeForm = pokemon.forms?.find((form) => form.id === variant.formId);
  const displayedPokemon = activeForm ? {...pokemon, ...activeForm} : pokemon;
  const formLabel = activeForm?.label ?? pokemon.baseFormLabel;
  const artworkLabel = variant.label === "Serigy Form" ? variant.label : formLabel
    ? `${formLabel}${variant.id.includes("shiny") ? " · Shiny" : ""}`
    : appearanceLabel(variant);

  function openPokemon(num: string, nextVariant = "normal") {
    pendingVariant.current =
      window.location.hash === `#pokemon/${num}` ? "normal" : nextVariant;
    window.location.hash = `pokemon/${num}`;
    setQuery("");
    setSearchOpen(false);
    setVariantId(nextVariant);
  }
  function movePokemon(direction: number) {
    openPokemon(
      pokemons[(index + direction + pokemons.length) % pokemons.length].num,
    );
  }

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readRoute());
      setVariantId(pendingVariant.current);
      pendingVariant.current = "normal";
      window.scrollTo({top: 0});
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    document.title = isCatalog
      ? "Catalog · Fakedex"
      : `${displayName(activeForm?.name ?? pokemon.name)} · No. ${pokemon.num} · Fakedex`;
  }, [isCatalog, pokemon, activeForm]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (
        isCatalog ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        (event.target instanceof HTMLElement &&
          event.target.closest(
            'input, textarea, select, button, a, [contenteditable="true"]',
          ))
      )
        return;
      if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        event.preventDefault();
        movePokemon(-1);
      }
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        event.preventDefault();
        movePokemon(1);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="site-header flex items-center justify-between gap-4 px-5 sm:px-10">
        <a
          className="brand flex items-center gap-3"
          href="#pokemon/001"
          onClick={() => {
            setQuery("");
            setSearchOpen(false);
          }}
        >
          <Pokeball className="brand-ball" />
          <span>
            FAKEDEX<span className="brand-subtitle">REGIONAL FIELD GUIDE</span>
          </span>
        </a>
        <div className="header-actions flex items-center gap-3 sm:gap-6">
          <form
            className={`search-form ${searchOpen ? "search-open" : ""}`}
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              window.location.hash = "catalog";
            }}
          >
            <Icon name="search" />
            <input
              type="search"
              aria-label="Search Pokémon by name or number"
              placeholder="Name or number…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                window.location.hash = "catalog";
              }}
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <Icon name="close" />
              </button>
            )}
          </form>
          <button
            className="mobile-search icon-button"
            aria-label={searchOpen ? "Close search" : "Open search"}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen(!searchOpen)}
          >
            <Icon name={searchOpen ? "close" : "search"} />
          </button>
          <a
            href="#catalog"
            className={`catalog-link flex items-center gap-2 ${isCatalog ? "active" : ""}`}
            onClick={() => setQuery("")}
          >
            <Icon name="grid" />
            <span>Catalog</span>
          </a>
        </div>
      </header>
      <div id="main-content" tabIndex={-1}>
        {isCatalog ? (
          <Catalog query={query} onSelect={openPokemon} />
        ) : (
          <main className="detail-main">
            <VariantSelector
              variants={variants}
              selected={variant.id}
              onSelect={setVariantId}
            />
            <section className="identity-bar" aria-label="Pokémon navigation">
              <div className="pokemon-switcher">
                <button
                  aria-label="Previous Pokémon"
                  title="Previous Pokémon (↑)"
                  onClick={() => movePokemon(-1)}
                >
                  <Icon name="up" />
                </button>
                <Pokeball className="identity-ball" />
                <button
                  aria-label="Next Pokémon"
                  title="Next Pokémon (↓)"
                  onClick={() => movePokemon(1)}
                >
                  <Icon name="down" />
                </button>
              </div>
              <h1 aria-live="polite">{displayName(displayedPokemon.name)}</h1>
              <span className="identity-number">
                No. <strong>{pokemon.num}</strong>
              </span>
            </section>
            <Summary
              pokemon={displayedPokemon}
              selectedVariant={variant.id}
              onSelect={openPokemon}
            />
            <section
              className="artwork-stage"
              data-species={pokemon.num}
              aria-label={`${displayName(displayedPokemon.name)} illustration`}
            >
              <div className="stage-grid" aria-hidden="true" />
              <Pokeball className="stage-watermark" />
              <span className="stage-index" aria-hidden="true">
                {pokemon.num}
              </span>
              <PokemonImage
                key={`${pokemon.num}-${variant.id}`}
                className="pokemon-artwork"
                path={variant.image}
                label={`${displayName(displayedPokemon.name)} — ${variant.label}`}
              />
              <div
                className="artwork-caption flex items-center gap-2"
                aria-live="polite"
              >
                {variant.id.includes("shiny") && <Icon name="sparkle" />}
                <span>{artworkLabel}</span>
              </div>
            </section>
            <footer className="detail-footer flex flex-wrap items-center justify-between gap-3">
              <span>
                <span className="footer-dot" />
                {pokemon.num} <span className="footer-divider">/</span>{" "}
                {pokemons.length} species
              </span>
              <span className="keyboard-hint">
                ↑ ↓ <span>Browse Pokémon</span>
              </span>
              <a href="#catalog">
                Explore the catalog <Icon name="grid" />
              </a>
            </footer>
          </main>
        )}
      </div>
    </div>
  );
}
