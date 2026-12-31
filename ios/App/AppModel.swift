import Foundation
import Observation
import TrainPaceCore
import WidgetKit

@MainActor
@Observable
final class AppModel {
    enum Phase { case loading, signedOut, ready }

    private(set) var phase = Phase.loading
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

    init(backend: PlanBackend) {
        self.backend = backend
        unit = shared.unit
        backend.start { [weak self] in self?.handle($0) }
    }

    private func handle(_ event: BackendEvent) {
        switch event {
        case .signedOut:
            plans = []
            phase = .signedOut
            updateSchedule()
        case .plans(let plans):
            let firstLoad = phase != .ready
            self.plans = plans
            phase = .ready
            updateSchedule()
            if firstLoad { Task { await syncHealth() } }
        case .failed(let message):
            errorMessage = message
            if phase == .loading { phase = .ready }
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

    /// Called when the app opens: the day may have changed and there may be new runs.
    func refresh() {
        guard phase == .ready else { return }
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
        var unticked = untickedKeys(plan.id)
        if item.isDone { unticked.insert(item.id) } else { unticked.remove(item.id) }
        UserDefaults.standard.set(Array(unticked), forKey: "unticked.\(plan.id)")
        backend.setCompleted([item.id: item.isDone ? nil : .now], planID: plan.id)
    }

    /// Workouts the runner unticked, which Apple Health must not tick again.
    private func untickedKeys(_ planID: String) -> Set<String> {
        Set(UserDefaults.standard.stringArray(forKey: "unticked.\(planID)") ?? [])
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
        guard healthConnected, let start = schedule?.start else { return }
        // Reading fails while the phone is locked. The next launch tries again.
        guard let runs = try? await health.runs(since: start), let schedule else { return }
        let done = schedule.completions(from: runs, skipping: untickedKeys(schedule.plan.id))
        if !done.isEmpty {
            backend.setCompleted(done.mapValues { Optional($0) }, planID: schedule.plan.id)
        }
    }

    // MARK: Apple Watch

    /// Unfinished runs from today to six days from now.
    var watchWorkouts: [ScheduledWorkout] {
        guard let schedule, WatchWorkouts.isAvailable else { return [] }
        return schedule.workouts.filter { !$0.isDone && (0..<7).contains(schedule.days(from: now, to: $0.date)) }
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
