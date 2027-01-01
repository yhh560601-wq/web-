import { Fragment, type ReactNode } from "react";

const phrasePattern = /[^，。？！；、]+[，。？！；、]?/g;

/**
 * 在诗句的标点之后插入 <wbr>，并配合 CSS 的 word-break: keep-all，
 * 让长句只在语义停顿处换行，不把“琼楼玉宇”之类的词拆开。
 */
export function withBreakHints(text: string): ReactNode[] {
  const parts = text.match(phrasePattern) ?? [text];
  const nodes: ReactNode[] = [];
  parts.forEach((part, index) => {
    nodes.push(<Fragment key={`text-${index}`}>{part}</Fragment>);
    if (index < parts.length - 1) {
      nodes.push(<wbr key={`break-${index}`} />);
    }
  });
  return nodes;
}

/**
 * 把一个诗句或引文按标点分成不可再拆的短语块；
 * 当容器变窄时，只在“，”等停顿处折行。
 */
export function PhraseText({ text }: { text: string }) {
  const parts = text.match(phrasePattern) ?? [text];
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          <span className="phrase">{part}</span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * 词牌名与题目之间的间隔号“·”是最好的折行位置。
 * 把“虞美人·春花秋月何时了”拆为两个整体，空间不足时只在“·”后换行。
 */
export function TitleText({ title }: { title: string }) {
  const parts = title.split("·");
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? <wbr /> : null}
          <span className={part.length > 8 ? "title-chunk title-chunk--long" : "title-chunk"}>
            {part}
            {index < parts.length - 1 ? "·" : ""}
          </span>
        </Fragment>
      ))}
    </>
  );
}
