"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Code2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MarkdownPreview } from "./markdown-preview";
import { flowchartCode, validateFlowchartSource } from "./flowchart-source";

export function FlowchartBlockEditor({
  source,
  onChange,
  onRemove,
}: {
  source: string;
  onChange: (source: string) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => flowchartCode(source));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const attempt = useRef(0);
  const editButton = useRef<HTMLButtonElement>(null);
  const change = useRef(onChange);
  const empty = !source.trim();
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);
  useEffect(
    () => () => {
      attempt.current++;
    },
    [],
  );
  // A newly pasted diagram becomes a preview after validation, without a second panel.
  useEffect(() => {
    if (!empty || !draft.trim() || open) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setBusy(true);
      void validateFlowchartSource(draft)
        .then((markdown) => {
          if (active) {
            setError("");
            change.current(markdown);
          }
        })
        .catch(() => {
          if (active) setError(t("documentation.invalidFlowchart"));
        })
        .finally(() => {
          if (active) setBusy(false);
        });
    }, 600);
    return () => {
      active = false;
      window.clearTimeout(timer);
      setBusy(false);
    };
  }, [draft, empty, open, t]);
  const setModal = (next: boolean) => {
    attempt.current++;
    setBusy(false);
    setError("");
    setDraft(flowchartCode(source));
    setOpen(next);
  };
  const apply = async () => {
    const serial = ++attempt.current;
    setBusy(true);
    setError("");
    try {
      const markdown = await validateFlowchartSource(draft);
      if (serial !== attempt.current) return;
      change.current(markdown);
      setOpen(false);
    } catch {
      if (serial === attempt.current)
        setError(t("documentation.invalidFlowchart"));
    } finally {
      if (serial === attempt.current) setBusy(false);
    }
  };
  const codeInput = (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <label htmlFor={id} className="text-xs font-medium">
        {t("documentation.source")}
      </label>
      <textarea
        id={id}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setError("");
        }}
        placeholder={t("documentation.codePlaceholder")}
        spellCheck={false}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className="min-h-[220px] w-full flex-1 resize-y border bg-background p-3 font-mono text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
  return (
    <section
      contentEditable={false}
      className="my-4 min-w-0 space-y-3 border p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-sm">{t("documentation.blockTitle")}</strong>
        <div className="flex items-center gap-2">
          {busy && (
            <Loader2
              className="size-3.5 animate-spin"
              aria-label={t("common.loading")}
            />
          )}
          {!empty && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              ref={editButton}
              onClick={() => setModal(true)}
            >
              <Code2 className="size-3.5" />
              {t("documentation.editCode")}
            </Button>
          )}
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            {t("documentation.removeBlock")}
          </Button>
        </div>
      </div>
      {empty ? codeInput : <MarkdownPreview key={source} source={source} />}
      <Dialog open={open} onOpenChange={setModal}>
        <DialogContent
          className="flex max-h-[85dvh] flex-col overflow-y-auto rounded-none sm:max-w-4xl"
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            editButton.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("documentation.editCode")}</DialogTitle>
            <DialogDescription>{t("documentation.codeHelp")}</DialogDescription>
          </DialogHeader>
          {open && codeInput}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setModal(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              disabled={busy || !draft.trim()}
              onClick={() => void apply()}
            >
              {busy && <Loader2 className="size-3.5 animate-spin" />}
              {t("documentation.applyCode")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
