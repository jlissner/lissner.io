/** @vitest-environment jsdom */
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { ViewerStillImageFrame } from "./viewer-still-image-frame";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe("ViewerStillImageFrame", () => {
  it("keeps the photo mounted when the face overlay appears", () => {
    // Bug: tagging remounted the image, so the assign bar used a detached
    // 0×0 rect and the person selector sat at the top-left of the screen.
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    const photoEl = createElement("img", { alt: "photo" });

    act(() => {
      root.render(createElement(ViewerStillImageFrame, { children: photoEl }));
    });
    const photo = host.querySelector("img");

    act(() => {
      root.render(
        createElement(ViewerStillImageFrame, {
          children: photoEl,
          faceOverlay: createElement("div", null, "overlay"),
        }),
      );
    });

    expect(photo).not.toBeNull();
    expect(host.querySelector("img")).toBe(photo);
    root.unmount();
    host.remove();
  });
});
