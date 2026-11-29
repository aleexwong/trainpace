function mountRunningLog(raceData, courseData) {
  const byId = id => document.getElementById(id);
  const runningStorage = "trainpace-running-history-v1";
  const seedIds = new Set(raceData.runs.map(run => run.start));
  const benchmark = raceData.runs[1];
  const benchmarkPace = benchmark.elapsed / HALF;
  const benchmarkLabel = timeString(benchmarkPace);
  const files = byId("files");
  const importButton = byId("import-btn");
  let expanded = false;

  function getStoredRuns() {
    try {
      const stored = JSON.parse(localStorage.getItem(runningStorage) ?? "[]");
      return Array.isArray(stored) ? stored.filter(run => run &&
        Number.isFinite(run.start) && run.start > 0 && !seedIds.has(run.start) &&
        Number.isFinite(run.elapsed) && run.elapsed > 0 &&
        Number.isFinite(run.metres) && run.metres > 0 &&
        (run.fastestKm === null || Number.isFinite(run.fastestKm))) : [];
    } catch {
      return [];
    }
  }

  const imported = new Map(getStoredRuns().map(run => [run.start, run]));

  function saveSummaries() {
    try {
      localStorage.setItem(runningStorage, JSON.stringify([...imported.values()]));
      return true;
    } catch {
      return false;
    }
  }

  function timeString(seconds) {
    const value = Math.round(seconds);
    const minutes = Math.floor(value / 60);
    const rest = String(value % 60).padStart(2, "0");
    if (minutes < 60) return `${minutes}:${rest}`;
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${rest}`;
  }
  const dateFormat = new Intl.DateTimeFormat("en-CA", {year: "numeric", month: "short", day: "numeric"});
  const dateOf = run => new Date((run.start + FIT_EPOCH) * 1000);
  const dateLabel = run => run.label ? `May ${run === benchmark ? 3 : 4}, ${run === benchmark ? 2026 : 2025}` : dateFormat.format(dateOf(run));
  const dist = run => (run.metres / 1000).toFixed(2);
  const pace = run => timeString(run.elapsed / (run.metres / 1000));
  const allRuns = () => [...raceData.runs, ...imported.values()].sort((a,b) => a.start - b.start);

  function makeElement(tag, contents, className) {
    const element = document.createElement(tag);
    element.textContent = contents;
    if (className) element.className = className;
    return element;
  }

  function writeCard(id, heading, metric, detail) {
    const value = makeElement("p", metric, "stat");
    if (metric === "—") value.setAttribute("data-empty", "");
    byId(id).replaceChildren(makeElement("h3", heading), value, makeElement("p", detail, "detail"));
  }

  function writeMilestones(runs) {
    const first = runs[0];
    const earlier = first.start < raceData.runs[0].start;
    const middle = comparableRun(first, runs, benchmark.start);
    const latest = runs.at(-1);
    byId("intro").textContent = earlier
      ? `Your recorded history starts on ${dateLabel(first)}.`
      : "Compare your early runs with the pace you held at BMO.";
    writeCard("first-card", "Earliest loaded run", `${dist(first)} km`,
      `${dateLabel(first)} · ${first.label ?? "Recorded run"} · ${timeString(first.elapsed)} elapsed`);
    if (middle) {
      writeCard("middle-card", "Similar-distance run", `${pace(first)} → ${pace(middle)}/km`,
        `${dateLabel(middle)} · ${dist(middle)} km. Route and effort can differ.`);
    } else {
      writeCard("middle-card", "Similar-distance run", "—",
        "Needs a later run within 10% of your earliest run’s distance, before BMO 2026.");
    }
    if (earlier && first.fastestKm !== null) {
      const difference = Math.round(first.fastestKm) - Math.round(benchmarkPace);
      const comparison = difference === 0 ? "about the same as" : difference < 0 ? "faster than" : "slower than";
      writeCard("pace-card", "Earliest run’s fastest km", `${timeString(first.fastestKm)} vs ${benchmarkLabel}`,
        `That kilometre was ${comparison} the average pace you held for the 2026 BMO half.`);
    } else {
      const details = latest.start > benchmark.start
        ? `Latest loaded run: ${dist(latest)} km at ${pace(latest)}/km. Effort level is unknown. Your BMO pace was ${benchmarkLabel}/km.`
        : earlier
          ? "The earliest run needs denser distance samples for a kilometre comparison."
          : "Import a run from before BMO 2025 to compare its fastest kilometre.";
      writeCard("pace-card", "BMO 2026 race pace", `${benchmarkLabel}/km`, details);
    }
  }

  function render() {
    const runs = allRuns();
    writeMilestones(runs);
    const list = byId("timeline");
    const recent = [...runs].reverse();
    const visible = expanded ? recent : recent.slice(0, 8);
    list.replaceChildren(...visible.map(run => {
      const row = document.createElement("li");
      const time = makeElement("time", dateLabel(run));
      time.dateTime = dateOf(run).toISOString();
      row.append(time, makeElement("strong", run.label ?? "Recorded run"),
        makeElement("small", `${dist(run)} km · ${timeString(run.elapsed)}`, "run-numbers"));
      return row;
    }));
    byId("more-btn").hidden = runs.length <= 8;
    byId("more-btn").textContent = expanded ? "Show recent runs" : `Show all ${runs.length} runs`;
    byId("clear-btn").hidden = imported.size === 0;
  }

  function setStatus(message, detail = "") {
    byId("status").replaceChildren(makeElement("strong", message), document.createTextNode(` ${detail}`));
  }

  importButton.addEventListener("click", () => files.click());
  files.addEventListener("change", async () => {
    const selected = Array.from(files.files);
    if (!selected.length) return;
    files.value = "";
    importButton.disabled = true;
    byId("clear-btn").disabled = true;
    setStatus("Reading FIT files…");
    let added = 0;
    let duplicates = 0;
    const errors = [];
    for (const file of selected) {
      try {
        if (file.size > 50 * 1024 * 1024) throw new Error("File is larger than 50 MB.");
        for (const run of importFit(await file.arrayBuffer())) {
          if (seedIds.has(run.start) || imported.has(run.start)) {
            duplicates++;
            continue;
          }
          imported.set(run.start, run);
          added++;
        }
      } catch (error) {
        errors.push(`${file.name} · ${error.message}`);
      }
    }
    const saved = !added || saveSummaries();
    const notes = [
      duplicates ? `${duplicates} already in the library.` : "",
      errors.length ? `${errors.length} ${errors.length === 1 ? "file" : "files"} skipped.` : "",
      !saved ? "This browser could only keep new runs until you close or reload this page." : "",
    ].filter(Boolean);
    byId("issues").replaceChildren(...errors.map(error => makeElement("li", error)));
    render();
    setStatus(added ? `Added ${added} ${added === 1 ? "run" : "runs"}.` : "Library unchanged.", notes.join(" "));
    importButton.disabled = false;
    byId("clear-btn").disabled = false;
  });

  byId("clear-btn").addEventListener("click", () => {
    if (!window.confirm("Clear the runs you imported into this browser? Your original FIT files and the two BMO runs will stay.")) return;
    imported.clear();
    saveSummaries();
    render();
    byId("issues").replaceChildren();
    setStatus("Imported runs cleared.", "Your two BMO runs are still loaded.");
  });
  byId("more-btn").addEventListener("click", () => {
    expanded = !expanded;
    render();
  });

  function splitDifference(seconds) {
    const rounded = Math.round(Math.abs(seconds));
    if (!rounded) return "Within 1 sec";
    return `${rounded < 60 ? rounded + " sec" : timeString(rounded)} ${seconds < 0 ? "gained" : "lost"}`;
  }

  function renderRaceSplits() {
    const splits = raceData.splits.map(split => ({
      ...split, delta: split.time2026 - split.time2025,
    }));
    const byDifference = [...splits].sort((a, b) => a.delta - b.delta);
    const keySplits = new Set([...byDifference.slice(0, 3), byDifference.at(-1)]);
    for (const split of splits) {
      const row = document.createElement("tr");
      const label = makeElement("th", split.label);
      label.scope = "row";
      row.append(label, makeElement("td", splitDifference(split.delta), "difference"),
        makeElement("td", timeString(split.time2025)), makeElement("td", timeString(split.time2026)));
      byId("all-splits").append(row);
      if (keySplits.has(split)) {
        const summary = document.createElement("tr");
        summary.append(label.cloneNode(true), makeElement("td", splitDifference(split.delta), "difference"));
        byId("key-splits").append(summary);
      }
    }
  }

  renderRaceSplits();

  const canvas = byId("gap-chart");
  function drawGapChart() {
    const {width, height} = canvas.getBoundingClientRect();
    if (width < 1) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    const left = 40;
    const right = width - 16;
    const top = 20;
    const bottom = height - 28;
    const x = km => left + (right - left) * km / HALF;
    const deltas = raceData.gaps.map(([, seconds]) => seconds);
    const step = (Math.max(...deltas) - Math.min(...deltas)) > 300 ? 120 : 60;
    const upper = (Math.ceil(Math.max(...deltas) / step) + .25) * step;
    const lower = (Math.floor(Math.min(...deltas) / step) - .25) * step;
    const y = seconds => top + (bottom - top) * (upper - seconds) / (upper - lower);
    function line(x1, y1, x2, y2, color) {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.font = "11px ui-monospace, monospace";
    ctx.fillStyle = "#62655e";
    ctx.textAlign = "right";
    for (let tick = Math.ceil(lower / step) * step; tick <= upper; tick += step) {
      line(left, y(tick), right, y(tick), tick === 0 ? "#999c94" : "#dedfd9");
      const tickLabel = tick === 0 ? "0:00" : `${tick > 0 ? "+" : "−"}${timeString(Math.abs(tick))}`;
      ctx.fillText(tickLabel, left - 8, y(tick) + 4);
    }
    for (const tick of [0, 5, 10, 15, HALF]) {
      ctx.textAlign = tick === HALF ? "right" : "center";
      ctx.fillText(tick === HALF ? "Finish" : `${tick} km`, x(tick), height - 7);
    }
    ctx.strokeStyle = "#9d3c26";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    raceData.gaps.forEach(([km, seconds], index) => {
      if (index === 0) ctx.moveTo(x(km), y(seconds));
      else ctx.lineTo(x(km), y(seconds));
    });
    ctx.stroke();
    ctx.fillStyle = "#9d3c26";
    const checkpoints = [raceData.gaps[16], raceData.gaps.at(-1)];
    for (const [km, seconds] of checkpoints) {
      const caption = gapLabel(seconds);
      ctx.beginPath();
      ctx.arc(x(km), y(seconds), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = "right";
      ctx.fillText(caption, x(km) - 8, Math.max(12, y(seconds) - 10));
    }
  }

  for (const link of document.querySelectorAll("nav a")) {
    link.addEventListener("click", () => {
      document.querySelector("nav a[aria-current]")?.removeAttribute("aria-current");
      link.setAttribute("aria-current", "location");
    });
  }
  function gapLabel(seconds) {
    return Math.round(Math.abs(seconds)) === 0 ? "Even" :
      `${timeString(Math.abs(seconds))} ${seconds < 0 ? "ahead" : "behind"}`;
  }
  const finishGap = raceData.gaps.at(-1)[1];
  const lateChange = raceData.gaps[21][1] - raceData.gaps[18][1];
  byId("benchmark-time").textContent = timeString(benchmark.elapsed);
  byId("benchmark-pace").textContent = `${benchmarkLabel}/km over the half-marathon distance`;
  byId("race-difference").textContent = Math.round(Math.abs(finishGap)) === 0 ? "even finish" :
    `${Math.round(Math.abs(finishGap)) < 60 ? Math.round(Math.abs(finishGap)) + " sec" : timeString(Math.abs(finishGap))} ${finishGap < 0 ? "faster" : "slower"}`;
  byId("race-summary").textContent = `Km 18–21: ${splitDifference(lateChange).toLowerCase()} in 2026.`;
  const progress = `${gapLabel(raceData.gaps[16][1])} at 16 km · ${gapLabel(finishGap)} at the finish`;
  byId("race-chart-summary").textContent = progress;
  canvas.setAttribute("aria-label", `Cumulative 2026 time gap versus 2025. ${progress}.`);
  new ResizeObserver(drawGapChart).observe(canvas);
  render();
  if (imported.size) setStatus(`${allRuns().length} runs loaded.`, "Includes your saved activity summaries.");

  const mapCanvas = byId("course-map");
  const elevationCanvas = byId("elevation-profile");
  const courseControls = byId("course-controls");
  const selection = byId("course-selection");
  const northScale = Math.cos(49.28 * Math.PI / 180);
  let selectedSection = "late";

  function prepareCanvas(canvas) {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return null;
    const density = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const ctx = canvas.getContext("2d");
    ctx.scale(density, density);
    return {ctx, width, height};
  }

  function strokePath(ctx, points, project, color, thickness) {
    if (!points.length) return;
    ctx.beginPath();
    points.forEach((point, index) => {
      const [x, y] = project(point);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  function drawCourseMap(segment, full) {
    const surface = prepareCanvas(mapCanvas);
    if (!surface) return;
    const {ctx, width, height} = surface;
    const view = full ? [-123.153, 49.240, -123.100, 49.310] : [-123.151, 49.285, -123.114, 49.310];
    const [west, south, east, north] = view;
    const scale = Math.min((width - 48) / ((east - west) * northScale), (height - 52) / (north - south));
    const longitude = (west + east) / 2;
    const latitude = (north + south) / 2;
    const project = ([lon, lat]) => [width / 2 + (lon - longitude) * northScale * scale, height / 2 - (lat - latitude) * scale];
    const routePoint = ([, lon, lat]) => project([lon, lat]);

    ctx.fillStyle = "#e6edef";
    ctx.fillRect(0, 0, width, height);
    function polygon(rings, color) {
      ctx.beginPath();
      for (const ring of rings) {
        ring.forEach((point, index) => {
          const [x, y] = project(point);
          if (index === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
      }
      ctx.fillStyle = color;
      ctx.fill("evenodd");
    }
    polygon(courseData.land, "#f5f3ed");
    courseData.park.forEach(rings => polygon(rings, "#dfe7d9"));

    strokePath(ctx, courseData.track, routePoint, "#f9f8f5", 6);
    strokePath(ctx, courseData.track, routePoint, "#626c68", 2.5);
    if (!full) {
      const highlight = courseData.track.filter(([km]) => km >= segment.lo && km <= segment.hi);
      strokePath(ctx, highlight, routePoint, "#f9f8f5", 8);
      strokePath(ctx, highlight, routePoint, "#9d3c26", 5);
    }

    function label(text, x, y, color = "#424e48", align = "left") {
      if (x < 10 || x > width - 10 || y < 14 || y > height - 10) return;
      ctx.textAlign = align;
      const textWidth = ctx.measureText(text).width;
      if ((align === "left" && x + textWidth > width - 6) ||
          (align === "right" && x - textWidth < 6) ||
          (align === "center" && (x - textWidth / 2 < 6 || x + textWidth / 2 > width - 6))) return;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f8f8f2";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }

    ctx.font = "600 12px -apple-system, sans-serif";
    const landmarks = full ? [
      ["Stanley Park", -123.143, 49.303],
      ["False Creek", -123.125, 49.270],
    ] : [
      ["Stanley Park", -123.145, 49.305],
      ["Brockton Point", -123.121, 49.302],
      ["Coal Harbour", -123.123, 49.2945],
      ["West End", -123.137, 49.2863],
    ];
    for (const [text, lon, lat] of landmarks) label(text, ...project([lon, lat]), "#424e48", "center");

    ctx.font = "11px ui-monospace, monospace";
    const markers = full ? [
      [0, "Start", 8, 0, "left"],
      [5, "5 km", 8, -6, "left"],
      [10, "10 km", -8, 10, "right"],
      [15, "15 km", 6, -8, "left"],
      [HALF, "Finish", 8, 8, "left"],
    ] : [
      [14, "14", -8, 8, "right"],
      [18, "18", 8, 3, "left"],
      [19, "19", 2, -10, "center"],
      [20, "20", -8, 4, "right"],
      [21, "21", 0, 14, "center"],
      [HALF, "Finish", 8, 0, "left"],
    ];
    for (const [km, text, dx, dy, align] of markers) {
      const point = courseData.track.find(row => row[0] === km);
      const [x, y] = routePoint(point);
      const featured = !full && km >= segment.lo && km <= segment.hi;
      ctx.beginPath();
      ctx.arc(x, y, featured ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = featured ? "#9d3c26" : "#545e59";
      ctx.fill();
      ctx.strokeStyle = "#f9f8f5";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      label(text, x + dx, y + dy, featured ? "#8b341f" : "#424e48", align);
    }
    label("↑ N", width - 12, 20, "#424e48", "right");
  }

  function drawElevation(segment, full) {
    const surface = prepareCanvas(elevationCanvas);
    if (!surface) return;
    const {ctx, width, height} = surface;
    const left = 44, right = width - 16, top = 16, bottom = height - 28;
    const start = full ? 0 : 14;
    const elevations = courseData.track.filter(([km]) => km >= start).flatMap(row => row.slice(3));
    const tick = full ? 25 : 10;
    const floor = Math.min(0, Math.floor(Math.min(...elevations) / tick) * tick);
    const ceiling = Math.max(tick, Math.ceil(Math.max(...elevations) / tick) * tick);
    const points = courseData.track.filter(([km]) => km >= start);
    const x = km => left + (km - start) / (HALF - start) * (right - left);
    const y = metres => bottom - (metres - floor) / (ceiling - floor) * (bottom - top);
    if (!full) {
      ctx.fillStyle = "#f2e6df";
      ctx.fillRect(x(segment.lo), top, x(segment.hi) - x(segment.lo), bottom - top);
    }
    ctx.font = "11px ui-monospace, monospace";
    ctx.fillStyle = "#62655e";
    ctx.textAlign = "right";
    for (let value = floor; value <= ceiling; value += tick) {
      strokePath(ctx, [[left, y(value)], [right, y(value)]], point => point, "#d7d8d2", 1);
      ctx.fillText(`${value} m`, left - 8, y(value) + 4);
    }
    for (const km of (full ? [0, 5, 10, 15, HALF] : [14, 16, 18, 20, HALF])) {
      ctx.textAlign = km === HALF ? "right" : "center";
      const caption = km === HALF ? (width < 420 ? "21.1" : "Finish") : `${km} km`;
      ctx.fillText(caption, x(km), height - 7);
    }
    ctx.setLineDash([4, 4]);
    strokePath(ctx, points, row => [x(row[0]), y(row[3])], "#747a72", 1.5);
    ctx.setLineDash([]);
    strokePath(ctx, points, row => [x(row[0]), y(row[4])], "#303d35", 2);
    if (!full) {
      const highlight = points.filter(([km]) => km >= segment.lo && km <= segment.hi);
      strokePath(ctx, highlight, row => [x(row[0]), y(row[4])], "#9d3c26", 2.5);
    }
  }

  function currentCourseSegment() {
    return courseData.segments.find(segment => String(segment.lo) === selectedSection) ?? {lo: 18, hi: 21};
  }

  function renderCourseFigures() {
    const full = selectedSection === "full";
    const segment = currentCourseSegment();
    drawCourseMap(segment, full);
    drawElevation(segment, full);
  }

  function renderCourseSelection() {
    const segment = currentCourseSegment();
    let title = "Brockton Point to West Georgia";
    let description = `${splitDifference(lateChange)} from km 18–21 · Seawall flats, then the climb into downtown`;
    if (selectedSection === "full") {
      title = "Queen Elizabeth Park to West Pender";
      description = "21.1 km through False Creek, the West End and Stanley Park";
    } else if (segment.place) {
      title = segment.place;
      const net = segment.net === 0 ? "roughly flat net" : `about ${Math.abs(segment.net)} m net ${segment.net > 0 ? "uphill" : "downhill"}`;
      description = `${splitDifference(segment.delta)} · ${net} in the 2026 recording · ${segment.description}`;
    }
    byId("course-map-legend").textContent = selectedSection === "full" ? "2026 GPS route" : "Red marks the selected kilometres";
    selection.replaceChildren(makeElement("strong", title), document.createTextNode(` — ${description}`));
    mapCanvas.setAttribute("aria-label", `Map showing ${title}. ${description}.`);
    elevationCanvas.setAttribute("aria-label", `Elevation profiles for the 2025 and 2026 races. Selected section: ${title}.`);
    for (const button of courseControls.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.section === selectedSection));
    }
    renderCourseFigures();
  }

  courseControls.addEventListener("click", event => {
    const button = event.target.closest("button[data-section]");
    if (!button) return;
    selectedSection = button.dataset.section;
    renderCourseSelection();
  });
  const courseResize = new ResizeObserver(renderCourseFigures);
  courseResize.observe(mapCanvas);
  courseResize.observe(elevationCanvas);
  renderCourseSelection();
}
