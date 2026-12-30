// Back-button handling. One browser-history "guard" entry stays on top at all times, and the app keeps its own
// stack of open layers (tab -> artist/playlist page -> sheet -> full player...). Each Back press = one popstate:
//   - something is open  -> close the top layer (and re-arm the guard)
//   - nothing is open    -> on Android minimise the app (Home is the root; Back never kills playback)
// Closing a layer from the UI only edits the stack, it never touches browser history, so there are no races.
import { useEffect, useRef } from "react";
import { App as CapApp } from "@capacitor/app";
import { isNative } from "./native.js";

const layers = []; // { fn }
let armed = false;

const arm = () => history.pushState({ hmGuard: 1 }, "");

function onPop() {
  const top = layers.pop();
  if (top) {
    top.fn();
    arm();
    return;
  }
  if (isNative) {
    try {
      CapApp.minimizeApp();
    } catch {}
    arm();
  }
  // plain browser: leave the page as usual
}

export function initBackGuard() {
  if (armed) return;
  armed = true;
  if (!history.state?.hmGuard) arm();
  window.addEventListener("popstate", onPop);
}

// add a layer; returns a token for dropEntry
export function pushEntry(onPop) {
  const e = { fn: onPop };
  layers.push(e);
  return e;
}

// the layer was closed from the UI: just forget it
export function dropEntry(token) {
  const i = layers.indexOf(token);
  if (i >= 0) layers.splice(i, 1);
}

// close the top layer (same as pressing Back)
export function goBack() {
  const top = layers.pop();
  if (top) top.fn();
}

// close everything at once (tab tapped, deep link...)
export function popAll() {
  const all = layers.splice(0, layers.length).reverse();
  all.forEach((e) => e.fn());
}

export const hasLayers = () => layers.length > 0;

// bind a sheet / modal to the Back button while `open` is true
export function useBackLayer(open, close) {
  const ref = useRef(close);
  ref.current = close;
  useEffect(() => {
    if (!open) return;
    const t = pushEntry(() => ref.current());
    return () => dropEntry(t);
  }, [open]);
}
