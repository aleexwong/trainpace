import Foundation
import Observation
import TrainPaceCore
import WidgetKit

@MainActor
@Observable
final class AppModel {
    enum Phase { case loading, signedOut, ready }

    private(set) var phase = Phase.loading
    /// Why the plans couldn't be loaded. Only set while `phase` is `.loading`.
    private(set) var loadError: String?
    private(set) var schedule: Schedule?
    private(set) var now = Date.now
    private(set) var healthConnected = UserDefaults.standard.bool(forKey: "healthConnected")
    var errorMessage: String?
    var unit: DistanceUnit {
        didSet {
            shared.unit = unit
            WidgetCenter.shared.reloadAllTimelines()
        }
    }

    @ObservationIgnored private let backend: PlanBackend
    @ObservationIgnored private let shared = SharedStore()
    @ObservationIgnored private let health = HealthRuns()
    @ObservationIgnored private var plans: [TrainingPlan] = []
    @ObservationIgnored private var needsReload = false

    init(backend: PlanBackend) {
        self.backend = backend
        unit = shared.unit
        backend.start { [weak self] in self?.handle($0) }
    }

    private func handle(_ event: BackendEvent) {
        switch event {
        case .signedOut:
            plans = []
            loadError = nil
            needsReload = false
            shared.pendingTicks = []
            phase = .signedOut
            updateSchedule()
            // The next account must ask before it uses the runs on this phone.
            healthConnected = false
            UserDefaults.standard.removeObject(forKey: "healthConnected")
        case .signedIn:
            // The widget keeps its plan: this also happens each time the app starts.
            plans = []
            schedule = nil
            loadError = nil
            needsReload = false
            phase = .loading
        case .plans(let plans):
            let previousPlan = schedule?.plan.id
            self.plans = plans
            loadError = nil
            needsReload = false
            phase = .ready
            updateSchedule()
            savePendingTicks()
            if schedule?.plan.id != previousPlan { Task { await syncHealth() } }
        case .loadFailed(let message):
            if phase == .loading {
                loadError = message
            } else if !needsReload {
                errorMessage = message
            }
            needsReload = true
        case .saveFailed(let message):
            errorMessage = message
        }
    }

    private func updateSchedule() {
        now = .now
        schedule = activeSchedule(in: plans, now: now)
        if shared.plan != schedule?.plan {
            shared.plan = schedule?.plan
            WidgetCenter.shared.reloadAllTimelines()
        }
    }

    /// Loads the plans again after `loadError`.
    func retry() {
        loadError = nil
        needsReload = false
        backend.reload()
    }

    /// Called when the app opens: the day may have changed and there may be new runs.
    func refresh() {
        if needsReload { retry() }
        guard phase == .ready else { return }
        savePendingTicks()
        updateSchedule()
        Task { await syncHealth() }
    }

    // MARK: Account

    func signIn(email: String, password: String) async throws {
        try await backend.signIn(email: email, password: password)
    }

    func resetPassword(email: String) async throws { try await backend.resetPassword(email: email) }

    func signOut() {
        do { try backend.signOut() } catch { errorMessage = "Couldn't sign out. Try again." }
    }

    // MARK: Progress

    func toggle(_ item: ScheduledWorkout) {
        guard let plan = schedule?.plan else { return }
        settle([item.id: .now], planID: plan.id)
        backend.setCompleted([item.id: item.isDone ? nil : .now], planID: plan.id)
    }

    /// Saves runs marked done from the widget or Siri to the runner's account.
    private func savePendingTicks() {
        let pending = shared.pendingTicks
        guard !pending.isEmpty else { return }
        shared.pendingTicks = []
        for tick in pending where plans.contains(where: { $0.id == tick.planID }) {
            settle([tick.key: tick.date], planID: tick.planID)
            backend.setCompleted([tick.key: tick.date], planID: tick.planID)
        }
    }

    /// When each workout was last ticked or unticked by hand on this phone, or the
    /// end of the run that ticked it. Apple Health may only tick it again for runs
    /// that ended later, so a workout that the runner unticks stays unticked.
    private func settledDates(_ planID: String) -> [String: Date] {
        UserDefaults.standard.dictionary(forKey: "settled.\(planID)") as? [String: Date] ?? [:]
    }

    private func settle(_ changes: [String: Date], planID: String) {
        let dates = settledDates(planID).merging(changes) { $1 }
        UserDefaults.standard.set(dates, forKey: "settled.\(planID)")
    }

    // MARK: Apple Health

    var canConnectHealth: Bool { HealthRuns.isAvailable && !healthConnected }

    func connectHealth() async {
        do {
            try await health.requestAccess()
            healthConnected = true
            UserDefaults.standard.set(true, forKey: "healthConnected")
            await syncHealth()
        } catch {
            errorMessage = "Couldn't connect to Apple Health. Try again."
        }
    }

    private func syncHealth() async {
        guard healthConnected, let before = schedule else { return }
        // Reading fails while the phone is locked. The next launch tries again.
        guard let runs = try? await health.runs(since: before.start) else { return }
        // The account or plan can change while Health reads.
        guard healthConnected, let schedule, schedule.plan.id == before.plan.id else { return }
        let settled = settledDates(schedule.plan.id)
        var done = schedule.completions(from: runs, skipping: Set(settled.keys))
        for item in schedule.workouts where !item.isDone {
            guard let date = settled[item.id] else { continue }
            done[item.id] = schedule.completions(from: runs.filter { $0.end > date })[item.id]
        }
        if !done.isEmpty {
            settle(done, planID: schedule.plan.id)
            backend.setCompleted(done.mapValues { Optional($0) }, planID: schedule.plan.id)
        }
    }

    // MARK: Apple Watch

    /// Unfinished runs from today to seven days from now, the days that Today lists.
    var watchWorkouts: [ScheduledWorkout] {
        guard let schedule, WatchWorkouts.isAvailable else { return [] }
        return schedule.workouts.filter { !$0.isDone && (0...7).contains(schedule.days(from: now, to: $0.date)) }
    }

    /// Returns true when the workouts were sent.
    func sendToWatch() async -> Bool {
        guard let schedule else { return false }
        do {
            try await WatchWorkouts().send(watchWorkouts, from: schedule, unit: unit)
            return true
        } catch {
            errorMessage = error.localizedDescription
            return false
        }
    }
}
