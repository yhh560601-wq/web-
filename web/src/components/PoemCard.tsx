import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  LoaderCircle,
} from "lucide-react";
import type { PoemSummary } from "@shared/types";
import { cn, themeLabel } from "../lib/format";
import { useDialog } from "../state/DialogContext";
import { useFavorites } from "../state/FavoritesContext";
import { TitleText } from "./VerseText";

interface PoemCardProps {
  poem: PoemSummary;
  index: number;
}

export function PoemCard({ poem, index }: PoemCardProps) {
  const { openPoem } = useDialog();
  const { isFavorite, toggleFavorite, pendingIds, ready } = useFavorites();
  const favorite = isFavorite(poem.id);
  const pending = pendingIds.has(poem.id);
  const number = String(index + 1).padStart(2, "0");
  const favoriteLabel = favorite
    ? `将《${poem.title}》移出我的诗笺`
    : `将《${poem.title}》收入我的诗笺`;

  return (
    <article className={cn("poem-card", favorite && "is-favorite")}>
      <button
        type="button"
        className="poem-card-open"
        onClick={() => openPoem(poem.id)}
        aria-label={`细读《${poem.title}》，${poem.dynasty} · ${poem.author}`}
      />

      <div className="poem-card-top">
        <span className="poem-card-index" aria-hidden="true">
          {number}
        </span>
        <button
          type="button"
          className={cn("poem-card-fav", favorite && "is-active")}
          onClick={() => void toggleFavorite(poem.id, poem)}
          aria-label={favoriteLabel}
          aria-pressed={favorite}
          title={favoriteLabel}
          disabled={!ready || pending}
        >
          {pending ? (
            <LoaderCircle size={17} className="spin" aria-hidden="true" />
          ) : favorite ? (
            <BookmarkCheck size={18} aria-hidden="true" />
          ) : (
            <Bookmark size={18} aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="poem-card-body">
        <p className="poem-card-kicker">
          {poem.dynasty}
          <span aria-hidden="true">·</span>
          {poem.genre}
        </p>
        <h3 className="poem-card-title">
          <TitleText title={poem.title} />
        </h3>
        <p className="poem-card-author">{poem.author}</p>
        <div className="poem-card-ornament" aria-hidden="true">
          <span />
          <i />
        </div>
        <div className="poem-card-excerpt">
          {poem.excerpt.map((line, lineIndex) => (
            <span key={lineIndex}>{line}</span>
          ))}
        </div>
      </div>

      <div className="poem-card-footer">
        <div className="poem-card-tags">
          {poem.themes.map((theme) => (
            <span key={theme} className="tag">
              {themeLabel(theme)}
            </span>
          ))}
        </div>
        <span className="poem-card-more" aria-hidden="true">
          细读
          <ArrowUpRight size={15} />
        </span>
      </div>
    </article>
  );
}
