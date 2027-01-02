import AppIntents
import TrainPaceCore
import WidgetKit

extension Notification.Name {
    /// Posted when Siri or a shortcut marks a run done while the app is running.
    static let runMarkedDone = Notification.Name("runMarkedDone")
}

/// Used by Siri, Shortcuts and the widget's button.
struct MarkRunDoneIntent: AppIntent {
    static let title: LocalizedStringResource = "Mark today's run done"

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let run = SharedStore().markTodayDone()
        WidgetCenter.shared.reloadAllTimelines()
        await MainActor.run { NotificationCenter.default.post(name: .runMarkedDone, object: nil) }
        guard let run else { return .result(dialog: "You have no run today.") }
        return .result(dialog: "\(run.workout.label) marked done.")
    }
}

struct TodaysRunIntent: AppIntent {
    static let title: LocalizedStringResource = "Get today's run"

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let store = SharedStore()
        guard let plan = store.plan, let schedule = Schedule(plan) else {
            return .result(dialog: "Open TrainPace to load your training plan.")
        }
        guard let today = schedule.workout(on: .now) else {
            return .result(dialog: "You have no run today.")
        }
        var parts = [today.workout.label]
        if let km = plan.distanceKm(for: today.workout) { parts.append(store.unit.format(km: km)) }
        if let pace = plan.pace(for: today.workout.type) { parts.append(pace.format(store.unit)) }
        return .result(dialog: "\(parts.joined(separator: ", "))")
    }
}
