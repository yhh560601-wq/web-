import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Copy,
  LoaderCircle,
  Quote,
  X,
} from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAsyncData } from "../hooks/useAsyncData";
import { api } from "../lib/api";
import { cn, copyText, themeLabel } from "../lib/format";
import { useDialog } from "../state/DialogContext";
import { useFavorites } from "../state/FavoritesContext";
import { useToast } from "../state/ToastContext";
import { ModalShell } from "./ModalShell";
import { StatePanel } from "./StatePanel";
import { PhraseText, TitleText, withBreakHints } from "./VerseText";

type NoteTab = "translation" | "notes" | "appreciation";

const noteTabs: Array<{ id: NoteTab; label: string }> = [
  { id: "translation", label: "译文" },
  { id: "notes", label: "注释" },
  { id: "appreciation", label: "赏析" },
];

export function PoemDialog({ poemId }: { poemId: string }) {
  const navigate = useNavigate();
  const { closeDialog, openPoet } = useDialog();
  const { isFavorite, toggleFavorite, pendingIds, ready } = useFavorites();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<NoteTab>("translation");
  const { data, loading, error, reload } = useAsyncData(
    (signal) => api.getPoem(poemId, signal),
    [poemId],
  );

  const closeButton = (
    <button
      type="button"
      className="modal-close"
      onClick={closeDialog}
      aria-label="关闭细读面板"
    >
      <X size={20} aria-hidden="true" />
    </button>
  );

  if (loading && !data) {
    return (
      <ModalShell
        onClose={closeDialog}
        label="正在展开诗卷"
        className="poem-modal poem-modal--state"
      >
        {closeButton}
        <div className="dialog-state dialog-state--loading" role="status" aria-live="polite">
          <span className="dialog-state-glyph" aria-hidden="true">
            诗
          </span>
          <p className="dialog-state-title">正在展开诗卷…</p>
          <LoaderCircle size={18} className="spin dialog-state-spinner" aria-hidden="true" />
        </div>
      </ModalShell>
    );
  }

  if ((error && !data) || !data) {
    return (
      <ModalShell
        onClose={closeDialog}
        label="诗篇细读"
        className="poem-modal poem-modal--state"
      >
        {closeButton}
        <div className="dialog-state">
          <StatePanel
            glyph="叹"
            title="这首诗暂时没有展开"
            description={error ?? "诗库中没有找到这首诗。"}
            actionLabel="重新展开"
            onAction={reload}
            tone="error"
            compact
          />
        </div>
      </ModalShell>
    );
  }

  const { poem } = data;
  const favorite = isFavorite(poem.id);
  const pending = pendingIds.has(poem.id);
  const availableTabs = noteTabs.filter((tab) => {
    if (tab.id === "translation") return Boolean(poem.translation?.length);
    if (tab.id === "notes") return Boolean(poem.notes?.length);
    return Boolean(poem.appreciation?.length);
  });
  const currentTab: NoteTab | null = availableTabs.some(
    (tab) => tab.id === activeTab,
  )
    ? activeTab
    : (availableTabs[0]?.id ?? null);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (availableTabs.length === 0) return;
    let nextIndex = index;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % availableTabs.length;
    else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + availableTabs.length) % availableTabs.length;
    } else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = availableTabs.length - 1;
    else return;
    event.preventDefault();
    const nextTab = availableTabs[nextIndex]!;
    setActiveTab(nextTab.id);
    document.getElementById(`poem-tab-${nextTab.id}`)?.focus();
  };

  const handleCopy = async () => {
    const copyContent = [
      `《${poem.title}》`,
      `${poem.dynasty} · ${poem.author}`,
      "",
      ...(poem.preface ? [poem.preface, ""] : []),
      ...poem.lines,
    ].join("\n");
    const copied = await copyText(copyContent);
    showToast(
      copied ? `《${poem.title}》已复制到剪贴板` : "复制没有成功，请手动选择诗句",
      copied ? "success" : "error",
    );
  };

  return (
    <ModalShell
      onClose={closeDialog}
      label={`${poem.title} · 诗篇细读`}
      className="poem-modal"
    >
      {closeButton}
      <div className="poem-modal-scroll">
        <div className="poem-modal-grid">
          <article className="poem-reading">
            <span className="poem-watermark" aria-hidden="true">
              {poem.title.slice(0, 1)}
            </span>
            <div className="poem-meta-row">
              <span className="poem-meta-pill">{poem.dynasty}</span>
              <span>{poem.genre}</span>
              {availableTabs.length === 0 ? (
                <span className="poem-meta-raw">仅原文</span>
              ) : null}
            </div>
            <h2 className="poem-reading-title">
              <TitleText title={poem.title} />
            </h2>
            <p className="poem-reading-author">
              <button
                type="button"
                className="poem-author-link"
                onClick={() => openPoet(poem.authorId)}
                title={`认识诗人 ${poem.author}`}
              >
                {poem.author}
              </button>
            </p>
            <div className="poem-reading-ornament" aria-hidden="true">
              <span />
              <i />
              <span />
            </div>
            {poem.preface ? <p className="poem-preface">{poem.preface}</p> : null}
            <div className="poem-lines" lang="zh-Hans">
              {poem.lines.map((line, index) => (
                <p className="poem-line" key={index}>
                  {withBreakHints(line)}
                </p>
              ))}
            </div>
            {poem.source ? (
              <p className="poem-source">—— {poem.source}</p>
            ) : null}
            <div className="poem-reading-tags" aria-label="诗篇主题">
              {poem.themes.map((theme) => (
                <button
                  key={theme}
                  type="button"
                  className="poem-tag-link"
                  onClick={() =>
                    navigate(`/library?theme=${encodeURIComponent(theme)}`)
                  }
                >
                  {themeLabel(theme)}
                </button>
              ))}
            </div>
            <span className="poem-reading-seal" aria-hidden="true">
              <span>诗</span>
              <span>笺</span>
            </span>
          </article>

          <aside className="poem-notes" aria-label="释义与赏析">
            {availableTabs.length > 0 && currentTab ? (
              <>
                <div className="notes-tablist" role="tablist" aria-label="读诗辅助">
                  {availableTabs.map((tab, index) => (
                    <button
                      key={tab.id}
                      id={`poem-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      className="notes-tab"
                      aria-selected={currentTab === tab.id}
                      aria-controls="poem-notes-panel"
                      tabIndex={currentTab === tab.id ? 0 : -1}
                      onClick={() => setActiveTab(tab.id)}
                      onKeyDown={(event) => handleTabKeyDown(event, index)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div
                  className="notes-panel"
                  id="poem-notes-panel"
                  role="tabpanel"
                  aria-labelledby={`poem-tab-${currentTab}`}
                  tabIndex={0}
                >
                  {currentTab === "translation" ? (
                    <div className="prose-block">
                      {poem.translation?.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>
                  ) : null}
                  {currentTab === "notes" ? (
                    <dl className="notes-list">
                      {poem.notes?.map((note) => (
                        <div className="note-item" key={note.term}>
                          <dt>{note.term}</dt>
                          <dd>{note.meaning}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  {currentTab === "appreciation" ? (
                    <div className="prose-block">
                      {poem.appreciation?.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <div className="notes-raw-note">
                <p className="notes-raw-eyebrow">扩展诗库 · 原文</p>
                <p>
                  此篇目前仅收录原文，译文、注释与赏析留待日后慢慢补全。
                </p>
                <p className="notes-raw-hint">
                  你仍可以复制全诗、收入诗笺，或沿着下方名句继续漫游。
                </p>
              </div>
            )}

            <figure className="notes-famous">
              <Quote size={18} aria-hidden="true" />
              <blockquote>
                <PhraseText text={poem.famousLine} />
              </blockquote>
            </figure>

            <div className="poem-reading-actions">
              <button
                type="button"
                className={cn("btn", favorite ? "btn-primary" : "btn-secondary")}
                onClick={() => void toggleFavorite(poem.id)}
                aria-pressed={favorite}
                disabled={!ready || pending}
              >
                {pending ? (
                  <LoaderCircle size={16} className="spin" aria-hidden="true" />
                ) : favorite ? (
                  <BookmarkCheck size={17} aria-hidden="true" />
                ) : (
                  <Bookmark size={17} aria-hidden="true" />
                )}
                {favorite ? "已收入诗笺" : "收入我的诗笺"}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => void handleCopy()}
              >
                <Copy size={16} aria-hidden="true" />
                复制全诗
              </button>
            </div>

            <button
              type="button"
              className="poem-more-link"
              onClick={() => navigate(`/library?poet=${encodeURIComponent(poem.authorId)}`)}
            >
              读更多 {poem.author} 的诗
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </aside>
        </div>
      </div>
    </ModalShell>
  );
}
