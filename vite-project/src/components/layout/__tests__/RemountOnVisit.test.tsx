// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { expect, it } from "vitest";
import { RemountOnVisit } from "../RemountOnVisit";

function Upload() {
  const [file, setFile] = useState("none");
  return (
    <button
      onClick={() => {
        setFile("route.gpx");
        window.history.replaceState(null, "", "/elevationfinder/route-abc");
      }}
    >
      {file}
    </button>
  );
}

it("keeps a fresh upload, and clears it when the menu link is used", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  window.history.replaceState(null, "", "/elevation-finder");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <BrowserRouter>
        <Link to="/elevation-finder">Elevation Finder</Link>
        <Routes>
          <Route path="/elevation-finder" element={<RemountOnVisit><Upload /></RemountOnVisit>} />
        </Routes>
      </BrowserRouter>
    )
  );
  const button = () => container.querySelector("button")!;
  await act(async () => button().click());
  expect(button().textContent).toBe("route.gpx");

  await act(async () => container.querySelector("a")!.click());
  expect(window.location.pathname).toBe("/elevation-finder");
  expect(button().textContent).toBe("none");
  await act(async () => root.unmount());
});
