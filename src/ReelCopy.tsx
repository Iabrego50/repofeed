import { ChevronDown, ChevronUp, BookOpen } from "lucide-react";
import type { CSSProperties } from "react";
import type { Snack } from "./data";
import { parseRichText, teaser, titleTokens } from "./lib/reel-text";

function Rich({ text }: { text: string }) {
  return (
    <>
      {parseRichText(text).map((part, i) =>
        part.em ? (
          <em key={i} className="phrase">
            {part.text}
          </em>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

/**
 * Interactive reel overlay copy — staggered reveals, key-phrase highlights,
 * and tap-to-expand detail/evidence (old RepoFeed scene-text behavior, text-only).
 * Remounts per reel via key so entrance animations replay without effect setState.
 */
export function ReelCopy({
  item,
  expanded,
  onExpanded,
}: {
  item: Snack;
  expanded: boolean;
  onExpanded: (open: boolean) => void;
}) {
  const words = titleTokens(item.title, item.detail);
  const preview = teaser(item.detail, item.title);
  const long = item.title.length > 60;

  return (
    <div
      key={item.id}
      className={"copy ready" + (expanded ? " open" : "")}
    >
      <button
        type="button"
        className="copyHit"
        aria-expanded={expanded}
        aria-label={
          expanded ? "Collapse insight detail" : "Expand insight detail"
        }
        onClick={(e) => {
          e.stopPropagation();
          onExpanded(!expanded);
        }}
      >
        <span className="topic reveal" style={{ "--i": 0 } as CSSProperties}>
          {item.topic}
        </span>
        <h1
          className={(long ? "long " : "") + "reveal"}
          style={{ "--i": 1 } as CSSProperties}
        >
          {words.map((tok) =>
            /^\s+$/.test(tok.word) ? (
              <span key={tok.index}>{tok.word}</span>
            ) : (
              <span
                key={tok.index}
                className={"word" + (tok.em ? " em" : "")}
                style={{ "--w": tok.index } as CSSProperties}
              >
                {tok.word}
              </span>
            ),
          )}
        </h1>
        {!expanded && preview && (
          <p className="excerpt reveal" style={{ "--i": 2 } as CSSProperties}>
            <Rich text={preview} />
          </p>
        )}
        {expanded && (
          <div
            className="evidenceBlock reveal"
            style={{ "--i": 2 } as CSSProperties}
          >
            <p className="evidenceLine">
              <Rich text={item.detail} />
            </p>
            {item.study && (
              <div className="sourceLine">
                <BookOpen size={14} aria-hidden />
                <span>{item.study}</span>
              </div>
            )}
          </div>
        )}
        <span className="expandHint reveal" style={{ "--i": 3 } as CSSProperties}>
          {expanded ? (
            <>
              Show less <ChevronUp size={15} aria-hidden />
            </>
          ) : (
            <>
              Tap for evidence <ChevronDown size={15} aria-hidden />
            </>
          )}
        </span>
      </button>
    </div>
  );
}
