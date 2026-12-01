import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { LuX } from "react-icons/lu";

type FullscreenImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
};

export function FullscreenImage({
  src,
  alt = "",
  className,
  onClick,
  onKeyDown,
  ...imgProps
}: FullscreenImageProps) {
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const label = alt || "Full screen image";

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement;
    closeButtonRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open]);

  return (
    <>
      <img
        {...imgProps}
        src={src}
        alt={alt}
        role="button"
        tabIndex={0}
        className={`cursor-zoom-in ${className ?? ""}`.trim()}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(true);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      />
      {open
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={label}
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95 p-4 sm:p-8"
              onClick={() => setOpen(false)}
            >
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close full screen image"
                className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                onClick={() => setOpen(false)}
              >
                <LuX className="h-5 w-5" aria-hidden="true" />
              </button>
              <img src={src} alt={alt} className="max-h-full max-w-full object-contain" />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
