import Foundation

/// A run marked done outside the app, waiting for the app to save it.
public struct PendingTick: Codable, Hashable, Sendable {
    public let planID: String
    public let key: String
    public let date: Date
}

/// What the app shares with the widget through the App Group.
public struct SharedStore {
    public static let appGroup = "group.com.trainpace.app"
    private let defaults: UserDefaults

    public init(defaults: UserDefaults = UserDefaults(suiteName: appGroup) ?? .standard) {
        self.defaults = defaults
    }

    public var plan: TrainingPlan? {
        get { defaults.data(forKey: "plan").flatMap { try? JSONDecoder().decode(TrainingPlan.self, from: $0) } }
        nonmutating set { defaults.set(newValue.flatMap { try? JSONEncoder().encode($0) }, forKey: "plan") }
    }

    public var unit: DistanceUnit {
        get { defaults.string(forKey: "unit").flatMap(DistanceUnit.init) ?? .deviceDefault }
        nonmutating set { defaults.set(newValue.rawValue, forKey: "unit") }
    }

    public var pendingTicks: [PendingTick] {
        get { defaults.data(forKey: "pendingTicks").flatMap { try? JSONDecoder().decode([PendingTick].self, from: $0) } ?? [] }
        nonmutating set { defaults.set(try? JSONEncoder().encode(newValue), forKey: "pendingTicks") }
    }

    /// Marks the run on `now` as done from the widget or Siri, which can't reach
    /// the runner's account. The widget shows it at once; the app saves it later.
    /// Returns nil when there is no run that day.
    @discardableResult
    public func markTodayDone(now: Date = .now, calendar: Calendar = .plan) -> ScheduledWorkout? {
        guard var plan, let today = Schedule(plan, calendar: calendar)?.workout(on: now) else { return nil }
        guard !today.isDone else { return today }
        pendingTicks.append(PendingTick(planID: plan.id, key: today.id, date: now))
        plan.completedWorkouts = (plan.completedWorkouts ?? [:]).merging(
            [today.id: now.ISO8601Format()], uniquingKeysWith: { old, _ in old }
        )
        self.plan = plan
        return today
    }
}
