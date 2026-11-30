import React, { useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import {
  Check,
  Clipboard,
  Download,
  FileText,
  PanelsTopLeft,
  Rows2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import "katex/dist/katex.min.css";

function normalizeMathDelimiters(source) {
  return source
    .split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g)
    .map((part, index) => {
      if (index % 2 === 1) return part;
      let listContentIndent = null;
      let inDisplayMath = false;
      const markdownText = part
        .split("\n")
        .map((line) => {
          if (!line.trim()) return line;

          if (inDisplayMath) {
            if (line.includes("\\]")) inDisplayMath = false;
            return line;
          }

          const listItem = line.match(/^([ \t]*)(?:[-+*]|\d+[.)])([ \t]+)/);
          if (listItem) {
            listContentIndent = listItem[0].length;
            inDisplayMath = line.includes("\\[") && !line.includes("\\]");
            return line;
          }

          const indentation = line.match(/^[ \t]*/)[0].length;
          if (listContentIndent !== null) {
            if (indentation >= listContentIndent || line.includes("\\]")) {
              inDisplayMath = line.includes("\\[") && !line.includes("\\]");
              return line;
            }
            listContentIndent = null;
          }

          if (indentation >= 4 && /(?:\*\*[^*]+\*\*|\$[^$]+\$)/.test(line)) {
            inDisplayMath = line.includes("\\[") && !line.includes("\\]");
            return line.slice(4);
          }
          inDisplayMath = line.includes("\\[") && !line.includes("\\]");
          return line;
        })
        .join("\n");

      return markdownText
        .replace(
          /(^|\n)([ \t]*)(.*?)\\\[[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*\\\][ \t]*(?=\r?\n|$)/g,
          (_match, lineBreak, indentation, precedingText, body) => {
            const prefix = indentation;
            const equation = body
              .split(/\r?\n/)
              .map((line) => `${prefix}${line.trimStart()}`)
              .join("\n");
            const text = precedingText.trimEnd();
            const precedingLine = text ? `${indentation}${text}\n\n` : "";
            return `${lineBreak}${precedingLine}${prefix}$$\n${equation}\n${prefix}$$`;
          },
        )
        .replace(/\\\[/g, "$$")
        .replace(/\\\]/g, "$$")
        .replace(/\\\(/g, "$")
        .replace(/\\\)/g, "$");
    })
    .join("");
}

function App() {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [editorShare, setEditorShare] = useState(50);
  const [viewMode, setViewMode] = useState("side-by-side");
  const [singleView, setSingleView] = useState("original");
  const [fileName, setFileName] = useState("document");
  const [importError, setImportError] = useState("");
  const workspaceRef = useRef(null);
  const fileInputRef = useRef(null);
  const renderedText = useMemo(() => normalizeMathDelimiters(text), [text]);
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  function updateEditorShare(pointerPosition) {
    const bounds = workspaceRef.current?.getBoundingClientRect();
    if (!bounds) return;

    const position =
      viewMode === "stacked"
        ? ((pointerPosition - bounds.top) / bounds.height) * 100
        : ((pointerPosition - bounds.left) / bounds.width) * 100;
    const share = position;
    setEditorShare(Math.min(70, Math.max(30, share)));
  }

  function handleResizeKeyDown(event) {
    const resizeKeys =
      viewMode === "stacked" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
    if (resizeKeys.includes(event.key)) {
      event.preventDefault();
      const step =
        event.key === "ArrowLeft" || event.key === "ArrowUp" ? -5 : 5;
      setEditorShare((share) => Math.min(70, Math.max(30, share + step)));
    } else if (event.key === "Home") {
      event.preventDefault();
      setEditorShare(30);
    } else if (event.key === "End") {
      event.preventDefault();
      setEditorShare(70);
    }
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.error("Could not copy the source text.", error);
    }
  }

  async function importFile(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    if (!/\.(md|markdown)$/i.test(file.name)) {
      setImportError("Choose a Markdown file (.md or .markdown).");
      input.value = "";
      return;
    }

    try {
      setText(await file.text());
      setFileName(file.name.replace(/\.(md|markdown)$/i, ""));
      setImportError("");
    } catch (error) {
      console.error("Could not read the Markdown file.", error);
      setImportError("Could not read that file. Please try again.");
    }
    input.value = "";
  }

  function exportFile() {
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName || "document"}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <main className="min-h-screen px-4 py-5 text-slate-100 sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-[1500px]">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <div className="brand-mark flex h-11 w-11 items-center justify-center rounded-2xl text-white">
              <span className="text-[22px] font-semibold leading-none">ƒ</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[19px] font-semibold tracking-[-0.04em]">typeset</h1>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  studio
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-slate-400">A clearer way to write math</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              accept=".md,.markdown,text/markdown"
              className="sr-only"
              onChange={importFile}
              ref={fileInputRef}
              type="file"
            />
            <button
              className="toolbar-button"
              onClick={() => fileInputRef.current?.click()}
              type="button"
            >
              <Upload size={15} strokeWidth={1.8} />
              <span>Import .md</span>
            </button>
            <button className="toolbar-button" onClick={exportFile} type="button">
              <Download size={15} strokeWidth={1.8} />
              <span>Export .md</span>
            </button>
            <div className="hidden items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-300 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Changes render instantly
            </div>
            <button
              className="toolbar-button"
              disabled={!text}
              onClick={() => setText("")}
              title="Clear the editor"
              type="button"
            >
              <Trash2 size={15} strokeWidth={1.8} />
              <span>Clear</span>
            </button>
            <button
              className="copy-button"
              disabled={!text}
              onClick={copyText}
              type="button"
            >
              {copied ? <Check size={15} /> : <Clipboard size={15} />}
              <span>{copied ? "Copied" : "Copy source"}</span>
            </button>
          </div>
        </header>
        {importError && (
          <p aria-live="polite" className="mb-4 text-right text-xs text-rose-300">
            {importError}
          </p>
        )}

        <section className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300">
              <Sparkles size={13} />
              Your writing workspace
            </div>
            <h2 className="text-[26px] font-semibold tracking-[-0.055em] sm:text-[30px]">
              Make your math <span className="text-indigo-300">make sense.</span>
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-400">
              Write in Markdown with LaTeX notation. Your beautifully typeset preview updates as you go.
            </p>
          </div>
          <div className="mb-1 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-400">
            <FileText size={14} />
            Markdown <span className="text-slate-600">+</span> LaTeX
          </div>
        </section>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div aria-label="Workspace layout" className="view-tabs" role="tablist">
            {[
              { id: "side-by-side", label: "Side by side", Icon: PanelsTopLeft },
              { id: "stacked", label: "Original up · formatted down", Icon: Rows2 },
              { id: "single", label: "One at a time", Icon: FileText },
            ].map(({ id, label, Icon }) => (
              <button
                aria-selected={viewMode === id}
                className={`view-tab${viewMode === id ? " is-active" : ""}`}
                key={id}
                onClick={() => setViewMode(id)}
                role="tab"
                type="button"
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          {viewMode === "single" && (
            <div aria-label="Choose panel" className="view-tabs" role="tablist">
              {[
                ["original", "Original"],
                ["formatted", "Formatted"],
              ].map(([id, label]) => (
                <button
                  aria-selected={singleView === id}
                  className={`view-tab${singleView === id ? " is-active" : ""}`}
                  key={id}
                  onClick={() => setSingleView(id)}
                  role="tab"
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <section
          className={`workspace-grid grid view-${viewMode} min-h-[calc(100vh-235px)] overflow-hidden rounded-[20px] border border-slate-800 bg-slate-900 shadow-[0_12px_50px_-25px_rgba(0,0,0,0.8)]`}
          ref={workspaceRef}
          style={{
            "--editor-fr": `${editorShare}fr`,
            "--preview-fr": `${100 - editorShare}fr`,
          }}
        >
          <div className={`editor-panel flex min-h-[620px] min-w-0 flex-col border-b border-slate-800 lg:border-b-0 lg:border-r${viewMode === "single" && singleView !== "original" ? " hidden" : ""}`}>
            <div className="panel-heading flex h-[55px] shrink-0 items-center justify-between border-b border-slate-800 px-5 sm:px-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-[25px] w-[25px] items-center justify-center rounded-md bg-indigo-500/10 text-indigo-300">
                  <FileText size={13} />
                </div>
                <span className="text-[13px] font-semibold">Original</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">.md</span>
              </div>
              <span className="text-[11px] text-slate-500">Supports LaTeX math</span>
            </div>
            <div className="editor-body relative flex-1">
              <div
                aria-hidden="true"
                className="line-gutter absolute bottom-0 left-0 top-0 w-[49px] select-none overflow-hidden border-r border-slate-800 pt-[22px] text-right font-mono text-[11px] leading-[23px]"
              >
                {Array.from({ length: Math.max(1, text.split("\n").length) }, (_, index) => (
                  <div className="pr-3" key={index}>{index + 1}</div>
                ))}
              </div>
              <textarea
                aria-label="Markdown and LaTeX source editor"
                className="source-editor h-full min-h-[565px] w-full resize-none bg-transparent py-[20px] pl-[65px] pr-5 font-mono text-[12px] leading-[23px] text-slate-200 outline-none placeholder:text-slate-500 sm:pr-7 sm:text-[12.5px]"
                onChange={(event) => setText(event.target.value)}
                placeholder={"Try a small example:\n\n### Chain rule\nInline: \\(f'(x)\\)\n\n\\[\\frac{dy}{dx} = 2x\\]"}
                spellCheck="false"
                value={text}
              />
            </div>
            <footer className="flex h-[43px] shrink-0 items-center justify-between border-t border-slate-800 px-5 text-[11px] text-slate-500 sm:px-6">
              <span>{wordCount.toLocaleString()} words</span>
              <span>{text.length.toLocaleString()} characters</span>
            </footer>
          </div>

          <div
            aria-label="Resize original and formatted panels"
            aria-orientation={viewMode === "stacked" ? "horizontal" : "vertical"}
            aria-valuemax={70}
            aria-valuemin={30}
            aria-valuenow={Math.round(editorShare)}
            aria-valuetext={`Editor ${Math.round(editorShare)}%, preview ${Math.round(100 - editorShare)}%`}
            className="resize-handle"
            onKeyDown={handleResizeKeyDown}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              updateEditorShare(viewMode === "stacked" ? event.clientY : event.clientX);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                updateEditorShare(viewMode === "stacked" ? event.clientY : event.clientX);
              }
            }}
            role="separator"
            tabIndex={0}
          >
            <span aria-hidden="true" />
          </div>

          <div className={`preview-panel flex min-h-[620px] min-w-0 flex-col${viewMode === "single" && singleView !== "formatted" ? " hidden" : ""}`}>
            <div className="panel-heading flex h-[55px] shrink-0 items-center justify-between border-b border-slate-800 px-5 sm:px-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-[25px] w-[25px] items-center justify-center rounded-md bg-emerald-500/10 text-emerald-300">
                  <Sparkles size={13} />
                </div>
                <span className="text-[13px] font-semibold">Formatted</span>
              </div>
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live
              </span>
            </div>
            <div className="preview-scroll min-h-0 flex-1 overflow-auto px-6 py-7 sm:px-9 sm:py-9">
              {text.trim() ? (
                <article className="rendered-content mx-auto max-w-[760px]">
                  <ReactMarkdown
                    components={{
                      table: ({ node, ...props }) => (
                        <div
                          aria-label="Scrollable table"
                          className="markdown-table-scroll"
                          role="region"
                          tabIndex={0}
                        >
                          <table {...props} />
                        </div>
                      ),
                      pre: ({ children, ...props }) => {
                        const code = React.Children.toArray(children).find(
                          (child) => React.isValidElement(child) && child.type === "code",
                        );
                        const languageClass = code?.props.className;
                        const language =
                          typeof languageClass === "string"
                            ? languageClass.match(/(?:^|\s)language-([^\s]+)/)?.[1]
                            : null;
                        const label = language ? language.toUpperCase() : "CODE";

                        return (
                          <pre {...props}>
                            <span aria-label={`Code language: ${label}`} className="code-language-ribbon">
                              {label}
                            </span>
                            {children}
                          </pre>
                        );
                      },
                    }}
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                  >
                    {renderedText}
                  </ReactMarkdown>
                </article>
              ) : (
                <div className="flex min-h-[400px] flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-300">
                    <Sparkles size={20} />
                  </div>
                  <p className="text-sm font-medium text-slate-300">Your preview is ready</p>
                  <p className="mt-1 max-w-[240px] text-xs leading-5 text-slate-500">
                    Add some Markdown or a LaTeX equation in the editor to see it here.
                  </p>
                </div>
              )}
            </div>
            <footer className="flex h-[43px] shrink-0 items-center justify-between border-t border-slate-800 px-5 text-[11px] text-slate-500 sm:px-6">
              <span>Typeset with KaTeX</span>
              <span>Ready to share</span>
            </footer>
          </div>
        </section>
        <p className="mt-4 text-center text-[11px] text-slate-500">
          Tip: use <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-400">\( ... \)</code> for inline equations and <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-400">\[ ... \]</code> for display equations.
        </p>
      </div>
    </main>
  );
}

export default App;
