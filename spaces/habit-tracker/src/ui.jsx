import React, { useEffect, useId, useRef, useSyncExternalStore } from "react";
import {
  X,
  Check,
  LoaderCircle,
  AlertCircle,
  Languages,
  ArrowRight,
} from "lucide-react";
export function useAppStore(store) {
  const data = useSyncExternalStore(store.subscribe, store.getSnapshot);
  useEffect(() => {
    void store.load();
    const save = () => {
      void store.flush();
    };
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, [store]);
  return data;
}
export function Language({ lang, onChange }) {
  return (
    <button
      className="language"
      onClick={() => onChange(lang === "en" ? "zh-CN" : "en")}
      aria-label={lang === "en" ? "切换为中文" : "Switch to English"}
    >
      <Languages size={17} />
      <span>{lang === "en" ? "中文" : "EN"}</span>
    </button>
  );
}
export function SaveState({ phase, lang, retry }) {
  const en = lang === "en";
  return (
    <div
      className={"save-state " + (phase === "save-error" ? "error" : "")}
      role="status"
    >
      {phase === "saving" ? (
        <LoaderCircle size={14} className="spin" />
      ) : phase === "save-error" ? (
        <AlertCircle size={14} />
      ) : (
        <Check size={14} />
      )}
      <span>
        {phase === "saving"
          ? en
            ? "Saving…"
            : "保存中…"
          : phase === "save-error"
            ? en
              ? "Could not save"
              : "保存失败"
            : en
              ? "Saved"
              : "已保存"}
      </span>
      {phase === "save-error" && (
        <button onClick={retry}>{en ? "Retry" : "重试"}</button>
      )}
    </div>
  );
}
export function Loading({ phase, retry, lang = "zh-CN" }) {
  const en = lang === "en";
  return (
    <main className="loading-screen">
      {phase === "load-error" ? (
        <>
          <AlertCircle size={32} />
          <h1>{en ? "Unable to load your content" : "暂时无法读取内容"}</h1>
          <p>
            {en
              ? "Retry to load your saved content safely."
              : "请重试，已有内容不会被覆盖。"}
          </p>
          <button className="primary" onClick={retry}>
            {en ? "Retry" : "重试"}
          </button>
        </>
      ) : (
        <LoaderCircle size={30} className="spin" />
      )}
    </main>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
  className = "",
}) {
  const ref = useRef(null),
    id = useId();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"modal " + (wide ? "wide " : "") + className}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="modal-heading">
        <h2 id={id}>{title}</h2>
        <button
          className="icon-button"
          aria-label={document.documentElement.lang === "en" ? "Close" : "关闭"}
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Confirm({ lang, title, description, onClose, onConfirm }) {
  const en = lang === "en";
  return (
    <Modal title={title} onClose={onClose}>
      <p className="muted confirm-copy">{description}</p>
      <div className="form-actions">
        <button className="secondary" onClick={onClose}>
          {en ? "Cancel" : "取消"}
        </button>
        <button className="danger" onClick={onConfirm}>
          {en ? "Delete" : "删除"}
        </button>
      </div>
    </Modal>
  );
}
export function Empty({ icon: Icon, title, detail, action, onAction }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={29} strokeWidth={1.5} />
      </div>
      <h3>{title}</h3>
      <p>{detail}</p>
      {action && (
        <button className="primary" onClick={onAction}>
          {action}
          <ArrowRight size={17} />
        </button>
      )}
    </div>
  );
}
export function Field({ label, children, className = "" }) {
  return (
    <label className={"field " + className}>
      <span>{label}</span>
      {children}
    </label>
  );
}
export function useTitle(title, lang) {
  useEffect(() => {
    document.title = title;
    document.documentElement.lang = lang;
  }, [title, lang]);
}
