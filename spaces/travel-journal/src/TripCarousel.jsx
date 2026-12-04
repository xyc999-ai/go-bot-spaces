import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import "./carousel.css";

// Native scrolling owns touch momentum and snapping; transforms only express focus.
export function TripCarousel({ items, title, labels, children }) {
  const trackRef = useRef(null);
  const frameRef = useRef(0);
  const activeRef = useRef(0);
  const dragRef = useRef(null);
  const suppressClick = useRef(false);
  const [active, setActive] = useState(0);
  const signature = items.map((item) => item.id).join("|");

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const slides = Array.from(track.children);
    const padding = parseFloat(getComputedStyle(track).paddingLeft);
    const stride =
      slides.length > 1
        ? slides[1].offsetLeft - slides[0].offsetLeft
        : slides[0]?.offsetWidth || 1;
    let nearest = 0,
      nearestDistance = Infinity;
    slides.forEach((slide, index) => {
      const distance = Math.abs(slide.offsetLeft - padding - track.scrollLeft);
      const proportion = Math.min(1, distance / stride);
      slide.style.setProperty(
        "--trip-scale",
        (1 - proportion * 0.105).toFixed(4),
      );
      slide.style.setProperty(
        "--trip-lift",
        (proportion * 23).toFixed(2) + "px",
      );
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = index;
      }
    });
    if (nearest !== activeRef.current) {
      activeRef.current = nearest;
      setActive(nearest);
    }
  }, []);

  const schedule = useCallback(() => {
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      update();
    });
  }, [update]);

  const goTo = useCallback((index, focus = false) => {
    const track = trackRef.current;
    if (!track) return;
    const target =
      track.children[Math.max(0, Math.min(index, track.children.length - 1))];
    if (!target) return;
    const padding = parseFloat(getComputedStyle(track).paddingLeft);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
      left: target.offsetLeft - padding,
      behavior: reduced ? "auto" : "smooth",
    });
    if (focus) target.querySelector("button")?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    track.scrollTo({ left: 0, behavior: "instant" });
    activeRef.current = 0;
    setActive(0);
    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(track);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    };
  }, [signature, update, schedule]);

  const finishDrag = (event) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag?.moved) return;
    const track = trackRef.current;
    track.classList.remove("is-dragging");
    if (track.hasPointerCapture(event.pointerId))
      track.releasePointerCapture(event.pointerId);
    update();
    goTo(activeRef.current);
  };

  return (
    <section
      className="trip-carousel"
      aria-label={labels.gallery}
      aria-roledescription={labels.carousel}
    >
      <div className="carousel-heading">
        <h2>{title}</h2>
        <div className="carousel-controls">
          <span className="carousel-count" aria-live="polite">
            {active + 1}
            <span> / {items.length}</span>
          </span>
          <button
            className="carousel-arrow"
            aria-label={labels.previous}
            disabled={active === 0}
            onClick={() => goTo(active - 1)}
          >
            <span>
              <ArrowLeft size={16} />
            </span>
          </button>
          <button
            className="carousel-arrow"
            aria-label={labels.next}
            disabled={active === items.length - 1}
            onClick={() => goTo(active + 1)}
          >
            <span>
              <ArrowRight size={16} />
            </span>
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        className="trip-track"
        tabIndex={0}
        aria-label={labels.swipe}
        onScroll={schedule}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          goTo(activeRef.current + (event.key === "ArrowRight" ? 1 : -1), true);
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          dragRef.current = {
            x: event.clientX,
            left: event.currentTarget.scrollLeft,
            moved: false,
          };
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          if (!drag) return;
          const dx = event.clientX - drag.x;
          if (!drag.moved && Math.abs(dx) < 6) return;
          if (!drag.moved) {
            drag.moved = true;
            suppressClick.current = true;
            event.currentTarget.classList.add("is-dragging");
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          event.preventDefault();
          event.currentTarget.scrollLeft = drag.left - dx;
        }}
        onPointerUp={finishDrag}
        onPointerCancel={(event) => {
          suppressClick.current = false;
          finishDrag(event);
        }}
        onClickCapture={(event) => {
          if (suppressClick.current) {
            event.preventDefault();
            event.stopPropagation();
            suppressClick.current = false;
          }
        }}
      >
        {items.map((item, index) => (
          <div
            className="trip-slide"
            key={item.id}
            role="group"
            aria-roledescription={labels.slide}
            aria-label={`${index + 1} / ${items.length}`}
            data-active={active === index}
            style={{
              "--trip-scale": index === 0 ? 1 : 0.895,
              "--trip-lift": index === 0 ? "0px" : "23px",
            }}
          >
            {children(item, index)}
          </div>
        ))}
      </div>
    </section>
  );
}
