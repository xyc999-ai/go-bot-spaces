import React, { useState, useEffect } from "react";
import { ImageOff, LoaderCircle } from "lucide-react";
import mountains from "./assets/mountains.jpg";
import lake from "./assets/lake.jpg";
import coast from "./assets/coast.jpg";
export const covers = { mountains, lake, coast };
export function Photo({
  photo,
  className = "",
  alt = "",
  t,
  allowRetry = true,
}) {
  const sdk = window.goBotSpace;
  const [state, setState] = useState({
      src: typeof photo === "string" ? covers[photo] : photo?.dataUrl,
      status: photo?.assetId ? "processing" : "ready",
    }),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stop = false,
      timer;
    const load = async () => {
      if (!photo?.assetId) {
        setState({
          src: typeof photo === "string" ? covers[photo] : photo?.dataUrl,
          status: "ready",
        });
        return;
      }
      setState({ status: "processing" });
      try {
        const meta = await sdk.assets.get(photo);
        if (stop) return;
        if (meta.status === "processing") {
          setState({ status: "processing" });
          timer = setTimeout(load, 1800);
        } else if (meta.status === "failed") {
          setState({ status: "failed" });
        } else
          setState({
            status: "ready",
            src: sdk.assets.url(
              photo,
              meta.hasThumbnail ? "thumbnail" : "original",
            ),
          });
      } catch {
        if (!stop) setState({ status: "failed" });
      }
    };
    void load();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [photo, attempt, sdk]);
  if (state.status === "processing")
    return (
      <span className={"photo-state " + className} role="status">
        <LoaderCircle className="spin" size={20} />
        <span>{t.uploading}</span>
      </span>
    );
  if (state.status === "failed")
    return (
      <span className={"photo-state " + className}>
        <ImageOff size={22} />
        <span>{t.photoError}</span>
        {photo?.assetId && allowRetry && (
          <button
            type="button"
            onClick={async () => {
              try {
                await sdk.assets.retry(photo);
              } catch {}
              setAttempt((a) => a + 1);
            }}
          >
            {t.retry}
          </button>
        )}
      </span>
    );
  return (
    <img
      className={className}
      src={state.src || mountains}
      alt={alt}
      loading="lazy"
      onError={() => setState({ status: "failed" })}
    />
  );
}
export async function previewPhoto(file, t) {
  if (!file || !file.type.startsWith("image/")) throw Error(t.uploadError);
  if (file.size > 6 * 1024 * 1024) throw Error(t.localPhotoLimit);
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1400 / Math.max(image.width, image.height)),
      canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return { dataUrl: canvas.toDataURL("image/jpeg", 0.8) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function PhotoPicker({
  t,
  onPick,
  label = t.addPhoto,
  disabled = false,
  onBusyChange = () => {},
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const sdk = window.goBotSpace;
  async function choose(file) {
    setBusy(true);
    onBusyChange(true);
    setError("");
    try {
      const photo = sdk
        ? await sdk.assets.pick({ kind: "image" })
        : await previewPhoto(file, t);
      if (photo) onPick(photo);
    } catch (e) {
      setError(sdk ? t.uploadError : e.message);
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }
  return (
    <div className="photo-picker">
      {sdk ? (
        <button
          type="button"
          className="secondary"
          disabled={disabled || busy}
          onClick={() => choose()}
        >
          {busy ? <LoaderCircle size={16} className="spin" /> : null}
          {busy ? t.uploading : label}
        </button>
      ) : (
        <label
          className={
            "secondary file-picker " + (disabled || busy ? "disabled" : "")
          }
        >
          <span>{busy ? t.uploading : label}</span>
          <input
            type="file"
            accept="image/*"
            disabled={disabled || busy}
            aria-label={t.photoPick}
            onChange={(e) => {
              if (e.target.files[0]) void choose(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
