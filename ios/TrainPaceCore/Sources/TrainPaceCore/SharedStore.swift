import Foundation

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
}
