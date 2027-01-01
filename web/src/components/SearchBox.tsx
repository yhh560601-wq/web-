import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  LoaderCircle,
  Search,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import type {
  SuggestionPoem,
  SuggestionPoet,
  SuggestionsResponse,
} from "@shared/types";
import { api, getErrorMessage } from "../lib/api";
import { useMeta } from "../state/MetaContext";
import { useDialog } from "../state/DialogContext";

type SearchOption =
  | { kind: "poem"; id: string; poem: SuggestionPoem }
  | { kind: "poet"; id: string; poet: SuggestionPoet };

const fallbackHotTerms = ["明月", "春风", "相思", "山水", "王维", "李白"];

export function SearchBox() {
  const navigate = useNavigate();
  const { openPoem, openPoet } = useDialog();
  const { meta } = useMeta();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestionsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = query.trim();
  const hotTerms = meta?.hotTerms?.length ? meta.hotTerms : fallbackHotTerms;
  const options: SearchOption[] = suggestions
    ? [
        ...suggestions.poems.map(
          (poem): SearchOption => ({ kind: "poem", id: poem.id, poem }),
        ),
        ...suggestions.poets.map(
          (poet): SearchOption => ({ kind: "poet", id: poet.id, poet }),
        ),
      ]
    : [];
  const showList = Boolean(trimmedQuery && suggestions && options.length > 0);
  const showPanel = open;

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector('[aria-modal="true"]')
      ) {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions(null);
      setSuggestionError(null);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setSuggestionError(null);
    const timer = window.setTimeout(() => {
      api
        .getSuggestions(trimmed, controller.signal)
        .then((response) => {
          if (controller.signal.aborted) return;
          setSuggestions(response);
          setActiveIndex(-1);
        })
        .catch((requestError: unknown) => {
          if (controller.signal.aborted) return;
          if (
            requestError instanceof DOMException &&
            requestError.name === "AbortError"
          ) {
            return;
          }
          setSuggestions(null);
          setSuggestionError(getErrorMessage(requestError));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const finishSelection = () => {
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
  };

  const submitQuery = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    navigate(`/library?q=${encodeURIComponent(trimmed)}`);
    finishSelection();
  };

  const handleHotTerm = (term: string) => {
    setQuery(term);
    submitQuery(term);
  };

  const handleClear = () => {
    setQuery("");
    setSuggestions(null);
    setActiveIndex(-1);
    inputRef.current?.focus();
    setOpen(true);
  };

  const selectOption = (option: SearchOption) => {
    if (option.kind === "poem") openPoem(option.id);
    else openPoet(option.id);
    finishSelection();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (activeIndex >= 0 && options[activeIndex]) {
      selectOption(options[activeIndex]);
      return;
    }
    submitQuery(query);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (options.length === 0) return;
      event.preventDefault();
      setOpen(true);
      setActiveIndex((previous) => {
        if (event.key === "ArrowDown") {
          return previous < 0 ? 0 : (previous + 1) % options.length;
        }
        return previous <= 0 ? options.length - 1 : previous - 1;
      });
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
      return;
    }
    if (event.key === "Enter" && activeIndex >= 0 && options[activeIndex]) {
      event.preventDefault();
      selectOption(options[activeIndex]);
    }
  };

  const poemCount = suggestions?.poems.length ?? 0;

  return (
    <div
      className="search-box"
      ref={containerRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
          setActiveIndex(-1);
        }
      }}
    >
      <form className="search-form" role="search" onSubmit={handleSubmit}>
        <div className="search-field">
          <Search className="search-icon" size={17} aria-hidden="true" />
          <input
            ref={inputRef}
            className="search-input"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleInputKeyDown}
            placeholder="搜诗题、诗句或诗人…"
            aria-label="搜索诗题、诗句或诗人"
            role="combobox"
            aria-expanded={showPanel}
            aria-controls={
              showList ? "global-search-listbox" : "global-search-panel"
            }
            aria-autocomplete="list"
            aria-activedescendant={
              activeIndex >= 0 && options[activeIndex]
                ? `search-option-${activeIndex}`
                : undefined
            }
            autoComplete="off"
            spellCheck={false}
          />
          {query ? (
            <button
              type="button"
              className="search-clear"
              onClick={handleClear}
              aria-label="清空搜索内容"
            >
              <X size={14} aria-hidden="true" />
            </button>
          ) : (
            <kbd className="search-kbd" aria-hidden="true">
              Ctrl K
            </kbd>
          )}
        </div>
      </form>

      {showPanel ? (
        <div
          className="search-panel"
          id="global-search-panel"
          role="region"
          aria-label="搜索建议"
        >
          {!trimmedQuery ? (
            <>
              <div className="search-panel-head">
                <span>热门搜索</span>
                <span>试着从这些词开始</span>
              </div>
              <div className="search-hot">
                {hotTerms.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="search-hot-chip"
                    onClick={() => handleHotTerm(term)}
                  >
                    {term}
                  </button>
                ))}
              </div>
              <div className="search-hint">
                <span className="search-hint-mark" aria-hidden="true">
                  诗
                </span>
                <span>可搜诗题、诗句、诗人或心境，例如“明月”“王维”。</span>
              </div>
            </>
          ) : loading ? (
            <div className="search-loading" role="status">
              <LoaderCircle size={17} className="spin" aria-hidden="true" />
              <span>正在翻检诗卷…</span>
            </div>
          ) : suggestionError ? (
            <div className="search-empty">
              <strong>诗卷暂时翻不开</strong>
              <span>{suggestionError}</span>
              <button
                type="button"
                className="search-retry"
                onClick={() => submitQuery(query)}
              >
                直接搜索诗库
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          ) : options.length > 0 ? (
            <div
              className="search-results"
              id="global-search-listbox"
              role="listbox"
              aria-label="搜索建议"
            >
              {poemCount > 0 ? (
                <div className="search-group" role="group" aria-label="诗篇">
                  <p className="search-group-label" aria-hidden="true">
                    诗篇
                  </p>
                  {suggestions?.poems.map((poem, index) => {
                    const active = activeIndex === index;
                    return (
                      <button
                        key={poem.id}
                        id={`search-option-${index}`}
                        type="button"
                        role="option"
                        aria-selected={active}
                        className="search-option"
                        data-active={active}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => selectOption(options[index]!)}
                      >
                        <span className="search-option-icon" aria-hidden="true">
                          <BookOpen size={15} />
                        </span>
                        <span className="search-option-main">
                          <span className="search-option-title">{poem.title}</span>
                          <span className="search-option-line">{poem.famousLine}</span>
                        </span>
                        <span className="search-option-meta">
                          {poem.dynasty} · {poem.author}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
              {suggestions?.poets.length ? (
                <div className="search-group" role="group" aria-label="诗人">
                  <p className="search-group-label" aria-hidden="true">
                    诗人
                  </p>
                  {suggestions.poets.map((poet, poetIndex) => {
                    const index = poemCount + poetIndex;
                    const active = activeIndex === index;
                    return (
                      <button
                        key={poet.id}
                        id={`search-option-${index}`}
                        type="button"
                        role="option"
                        aria-selected={active}
                        className="search-option"
                        data-active={active}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => selectOption(options[index]!)}
                      >
                        <span className="search-poet-mark" aria-hidden="true">
                          {poet.name.slice(0, 1)}
                        </span>
                        <span className="search-option-main">
                          <span className="search-option-title">{poet.name}</span>
                          <span className="search-option-line">
                            {poet.dynasty}
                            {poet.title ? ` · ${poet.title}` : ""}
                          </span>
                        </span>
                        <span className="search-option-meta">
                          读其人
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
              <div className="search-footer">
                <span className="search-keys">↑↓ 选择 · Enter 确认 · Esc 关闭</span>
                <button
                  type="button"
                  className="search-submit"
                  onClick={() => submitQuery(query)}
                >
                  搜全部诗篇
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="search-empty">
              <strong>没有找到「{trimmedQuery}」</strong>
              <span>试试搜作者、题目，或某一句记得的诗。</span>
              <button
                type="button"
                className="search-retry"
                onClick={() => submitQuery(query)}
              >
                仍要在诗库中搜索
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
