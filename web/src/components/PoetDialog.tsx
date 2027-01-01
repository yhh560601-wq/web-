import { ArrowRight, ArrowUpRight, LoaderCircle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAsyncData } from "../hooks/useAsyncData";
import { api } from "../lib/api";
import { hashString } from "../lib/format";
import { useDialog } from "../state/DialogContext";
import { ModalShell } from "./ModalShell";
import { StatePanel } from "./StatePanel";
import { PhraseText } from "./VerseText";

export function PoetDialog({ poetId }: { poetId: string }) {
  const navigate = useNavigate();
  const { closeDialog, openPoem } = useDialog();
  const { data, loading, error, reload } = useAsyncData(
    (signal) => api.getPoet(poetId, signal),
    [poetId],
  );

  const closeButton = (
    <button
      type="button"
      className="modal-close"
      onClick={closeDialog}
      aria-label="关闭诗人面板"
    >
      <X size={20} aria-hidden="true" />
    </button>
  );

  if (loading && !data) {
    return (
      <ModalShell
        onClose={closeDialog}
        label="正在展开诗人小传"
        className="poet-modal poet-modal--state"
      >
        {closeButton}
        <div className="dialog-state dialog-state--loading" role="status" aria-live="polite">
          <span className="dialog-state-glyph" aria-hidden="true">
            人
          </span>
          <p className="dialog-state-title">正在展开诗人小传…</p>
          <LoaderCircle size={18} className="spin dialog-state-spinner" aria-hidden="true" />
        </div>
      </ModalShell>
    );
  }

  if ((error && !data) || !data) {
    return (
      <ModalShell
        onClose={closeDialog}
        label="诗人小传"
        className="poet-modal poet-modal--state"
      >
        {closeButton}
        <div className="dialog-state">
          <StatePanel
            glyph="叹"
            title="这份诗人小传暂时没有展开"
            description={error ?? "没有找到这位诗人的资料。"}
            actionLabel="重新展开"
            onAction={reload}
            tone="error"
            compact
          />
        </div>
      </ModalShell>
    );
  }

  const { poet, poems } = data;
  const tone = hashString(poet.id) % 5;

  return (
    <ModalShell
      onClose={closeDialog}
      label={`${poet.name} · 诗人小传`}
      className="poet-modal"
    >
      {closeButton}
      <div className="poet-dialog">
        <aside className="poet-profile" data-tone={tone}>
          <span className="poet-profile-watermark" aria-hidden="true">
            {poet.name.slice(0, 1)}
          </span>
          <p className="poet-profile-eyebrow">诗人小传</p>
          <span className="poet-profile-monogram" aria-hidden="true">
            {poet.name.slice(0, 1)}
          </span>
          <h2 className="poet-profile-name">{poet.name}</h2>
          <p className="poet-profile-meta">
            {poet.dynasty}
            {poet.title ? ` · ${poet.title}` : ""}
          </p>
          <blockquote className="poet-profile-quote">
            <PhraseText text={`“${poet.quote}”`} />
          </blockquote>
          <p className="poet-profile-count">诗笺收录 {poet.poemCount} 首</p>
        </aside>

        <section className="poet-works" aria-label={`${poet.name}的诗作`}>
          <p className="poet-works-eyebrow">其人其诗</p>
          <h3 className="poet-works-title">把一生，写进诗里</h3>
          <p className="poet-bio-text">{poet.bio}</p>

          <div className="poet-works-head">
            <h4>其诗 · {poet.poemCount} 首</h4>
            <span>点击篇目细读</span>
          </div>
          {poems.length > 0 ? (
            <div className="poet-poem-list">
              {poems.map((poem) => (
                <button
                  key={poem.id}
                  type="button"
                  className="poet-poem-item"
                  onClick={() => openPoem(poem.id)}
                >
                  <span className="poet-poem-info">
                    <span className="poet-poem-title">{poem.title}</span>
                    <span className="poet-poem-line">{poem.famousLine}</span>
                  </span>
                  <ArrowUpRight size={18} aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : (
            <p className="poet-no-poems">诗笺中暂未收录这位诗人的作品。</p>
          )}

          {poems.length > 0 ? (
            <button
              type="button"
              className="btn btn-secondary poet-all-link"
              onClick={() =>
                navigate(`/library?poet=${encodeURIComponent(poet.id)}`)
              }
            >
              在诗库中查看全部
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : null}
        </section>
      </div>
    </ModalShell>
  );
}
