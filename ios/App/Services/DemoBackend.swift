#if DEBUG
import Foundation
import TrainPaceCore

/// Sample data for simulators, UI tests and builds without a Firebase config.
/// Pass `-signedOut` to start on the sign-in screen, `-loadError` to fail until
/// "Try again" is tapped, or `-widgetTick` to start after a tap on the widget's button.
@MainActor
final class DemoBackend: PlanBackend {
    private var plan = DemoBackend.samplePlan()
    /// The app loads once at launch and again as it becomes active.
    private var failuresLeft = ProcessInfo.processInfo.arguments.contains("-loadError") ? 2 : 0
    private var onEvent: (@MainActor (BackendEvent) -> Void)?

    func start(_ onEvent: @escaping @MainActor (BackendEvent) -> Void) {
        self.onEvent = onEvent
        let arguments = ProcessInfo.processInfo.arguments
        if arguments.contains("-signedOut") { return onEvent(.signedOut) }
        if arguments.contains("-widgetTick") {
            SharedStore().plan = plan
            SharedStore().markTodayDone()
        }
        reload()
    }

    func reload() {
        if failuresLeft > 0 {
            failuresLeft -= 1
            onEvent?(.loadFailed("Couldn't load your plans. Check your connection and try again."))
        } else {
            onEvent?(.plans([plan]))
        }
    }
    func signIn(email: String, password: String) async throws { onEvent?(.plans([plan])) }
    func resetPassword(email: String) async throws {}
    func signOut() throws { onEvent?(.signedOut) }

    func setCompleted(_ changes: [String: Date?], planID: String) {
        for (key, date) in changes { plan.completedWorkouts?[key] = date?.ISO8601Format() }
        onEvent?(.plans([plan]))
    }

    /// A marathon plan now in week 3 of 12, with a run today.
    static func samplePlan(now: Date = .now) -> TrainingPlan {
        let calendar = Calendar.plan
        let today = (calendar.component(.weekday, from: now) + 5) % 7
        let race = calendar.date(byAdding: .day, value: 9 * 7 + 6 - today, to: now)!
        let parts = calendar.dateComponents([.year, .month, .day], from: race)
        let weeks = (1...12).map { number in
            let runs: [Int: Workout] = [
                1: Workout(type: .interval, label: "Intervals", description: "Fast repeats with easy jogging between them.", durationMin: 45, distanceKm: 8),
                3: Workout(type: .tempo, label: "Tempo Run", description: "Comfortably hard effort in the middle of the run.", durationMin: 50, distanceKm: 10),
                6: number == 12
                    ? Workout(type: .race, label: "Race Day", description: "Marathon.", durationMin: 210, distanceKm: 42.2)
                    : Workout(type: .long, label: "Long Run", description: "Steady, relaxed running.", durationMin: 120, distanceKm: Double(16 + number)),
            ]
            let easy = Workout(type: .easy, label: "Easy Run", description: "Conversational pace. You should be able to talk.", durationMin: 45, distanceKm: 8)
            let days = RunDay.allCases.compactMap { day -> TrainingDay? in
                if let run = runs[day.offset] { return TrainingDay(day: day, workout: run) }
                return day.offset == today || day.offset == 5 ? TrainingDay(day: day, workout: easy) : nil
            }
            let phase = number <= 4 ? "Base Building" : number <= 8 ? "Development" : number <= 11 ? "Taper" : "Race Week"
            return TrainingWeek(weekNumber: number, phase: phase, days: days)
        }
        return TrainingPlan(
            id: "demo", name: "Marathon Plan", goalRace: "Marathon",
            raceDate: String(format: "%04d-%02d-%02d", parts.year!, parts.month!, parts.day!),
            totalWeeks: 12, weeks: weeks,
            paces: PlanPaces(easy: "5:50–6:30", tempo: "4:50", interval: "4:25", long: "5:55–6:35", recovery: "6:50"),
            completedWorkouts: ["1:Tue": "x", "1:Thu": "x", "1:Sun": "x", "2:Tue": "x", "2:Sun": "x"]
        )
    }
}
#endif
