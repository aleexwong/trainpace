const form = document.getElementById("compare-form");
const loadStatus = document.getElementById("compare-status");

form.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  loadStatus.textContent = "Reading FIT files…";
  try {
    const files = [2025, 2026].map(year => document.getElementById(`race-${year}`).files[0]);
    if (files.some(file => !file || file.size > 50 * 1024 * 1024)) {
      throw new Error("Choose two FIT files under 50 MB each.");
    }
    const [first, second] = await Promise.all(files.map(file => file.arrayBuffer()));
    const {raceData, courseData} = makeComparison(first, second);
    mountRunningLog(raceData, courseData);
    form.reset();
    document.getElementById("compare-setup").hidden = true;
    document.getElementById("running-log").hidden = false;
    document.getElementById("log-nav").hidden = false;
    document.getElementById("import-btn").hidden = false;
    document.getElementById("page-title").setAttribute("tabindex", "-1");
    document.getElementById("page-title").focus();
  } catch (error) {
    loadStatus.textContent = error instanceof Error ? error.message : "The race files could not be loaded.";
  } finally {
    submit.disabled = false;
  }
});
