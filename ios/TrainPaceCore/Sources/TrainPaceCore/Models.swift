import Foundation

// Mirrors vite-project/src/features/plan/types.ts. The website writes these
// documents to Firestore (`user_training_plans`), so field names must match.

public enum RunDay: String, Codable, CaseIterable, Sendable {
    case mon = "Mon", tue = "Tue", wed = "Wed", thu = "Thu", fri = "Fri", sat = "Sat", sun = "Sun"

    /// Days after Monday.
    public var offset: Int { Self.allCases.firstIndex(of: self)! }
}

public enum WorkoutType: String, Codable, Sendable {
    case easy, long, tempo, interval, recovery, rest, race
}

public struct Workout: Codable, Hashable, Sendable {
    public var type: WorkoutType
    public var label: String
    public var description: String
    public var durationMin: Double
    public var distanceKm: Double?

    public init(type: WorkoutType, label: String, description: String, durationMin: Double, distanceKm: Double?) {
        self.type = type
        self.label = label
        self.description = description
        self.durationMin = durationMin
        self.distanceKm = distanceKm
    }
}

public struct TrainingDay: Codable, Hashable, Sendable {
    public var day: RunDay
    public var workout: Workout

    public init(day: RunDay, workout: Workout) {
        self.day = day
        self.workout = workout
    }
}

public struct TrainingWeek: Codable, Hashable, Sendable {
    public var weekNumber: Int
    public var phase: String
    public var days: [TrainingDay]

    public init(weekNumber: Int, phase: String, days: [TrainingDay]) {
        self.weekNumber = weekNumber
        self.phase = phase
        self.days = days
    }
}

public struct PlanPaces: Codable, Hashable, Sendable {
    public var easy: String?
    public var tempo: String?
    public var interval: String?
    public var long: String?
    public var recovery: String?

    public init(easy: String?, tempo: String?, interval: String?, long: String?, recovery: String?) {
        self.easy = easy
        self.tempo = tempo
        self.interval = interval
        self.long = long
        self.recovery = recovery
    }
}

public struct TrainingPlan: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var name: String
    public var goalRace: String
    public var raceDate: String
    public var totalWeeks: Int
    public var weeks: [TrainingWeek]
    public var paces: PlanPaces
    /// "3:Tue" -> ISO timestamp. Look keys up from `weeks`; the map can hold
    /// keys that no longer match a workout.
    public var completedWorkouts: [String: String]?

    public init(
        id: String, name: String, goalRace: String, raceDate: String, totalWeeks: Int,
        weeks: [TrainingWeek], paces: PlanPaces, completedWorkouts: [String: String]? = nil
    ) {
        self.id = id
        self.name = name
        self.goalRace = goalRace
        self.raceDate = raceDate
        self.totalWeeks = totalWeeks
        self.weeks = weeks
        self.paces = paces
        self.completedWorkouts = completedWorkouts
    }
}
