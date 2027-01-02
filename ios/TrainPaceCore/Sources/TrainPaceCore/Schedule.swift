import Foundation

// Port of vite-project/src/features/plan/utils/planSchedule.ts. Race day falls
// in the final week; every other week is counted back from there. Dates are
// pinned to local noon so a clock change never moves a workout to another day.

public struct ScheduledWorkout: Hashable, Identifiable, Sendable {
    public let weekNumber: Int
    public let day: RunDay
    public let workout: Workout
    public let date: Date
    public let isDone: Bool

    /// The key used in `completedWorkouts`, for example "3:Tue".
    public var id: String { "\(weekNumber):\(day.rawValue)" }
}

public enum PlanStatus: Equatable, Sendable {
    case beforeStart(daysUntilStart: Int)
    case active(weekNumber: Int)
    case finished
}

public struct Schedule: Sendable {
    public let plan: TrainingPlan
    public let calendar: Calendar
    public let raceDay: Date
    /// Midnight at the start of week 1, so that it includes Monday morning runs.
    public let start: Date
    /// Every run in date order. Rest days are left out.
    public let workouts: [ScheduledWorkout]

    /// Fails when the plan has no weeks or its race date can't be read.
    public init?(_ plan: TrainingPlan, calendar: Calendar = .plan) {
        guard !plan.weeks.isEmpty, let race = Self.noon(plan.raceDate, calendar) else { return nil }
        let daysSinceMonday = (calendar.component(.weekday, from: race) + 5) % 7

        func date(_ week: Int, _ day: RunDay) -> Date {
            let offset = -daysSinceMonday - (plan.totalWeeks - week) * 7 + day.offset
            return calendar.date(byAdding: .day, value: offset, to: race)!
        }

        self.plan = plan
        self.calendar = calendar
        raceDay = race
        start = calendar.startOfDay(for: date(1, .mon))
        workouts = plan.weeks.flatMap { week in
            week.days.filter { $0.workout.type != .rest }.map {
                ScheduledWorkout(
                    weekNumber: week.weekNumber, day: $0.day, workout: $0.workout,
                    date: date(week.weekNumber, $0.day),
                    isDone: plan.completedWorkouts?["\(week.weekNumber):\($0.day.rawValue)"] != nil
                )
            }
        }.sorted { $0.date < $1.date }
    }

    public func status(now: Date = .now) -> PlanStatus {
        let sinceStart = days(from: start, to: now)
        if sinceStart < 0 { return .beforeStart(daysUntilStart: -sinceStart) }
        if days(from: now, to: raceDay) < 0 { return .finished }
        return .active(weekNumber: sinceStart / 7 + 1)
    }

    public func daysToRace(now: Date = .now) -> Int { days(from: now, to: raceDay) }

    public func workout(on date: Date) -> ScheduledWorkout? {
        workouts.first { calendar.isDate($0.date, inSameDayAs: date) }
    }

    /// The first run that isn't done, on a day after `date`.
    public func nextWorkout(after date: Date) -> ScheduledWorkout? {
        workouts.first { !$0.isDone && days(from: date, to: $0.date) > 0 }
    }

    public func workouts(inWeek number: Int) -> [ScheduledWorkout] {
        workouts.filter { $0.weekNumber == number }
    }

    /// Counts from noon to noon. Some clock changes skip midnight, and the day
    /// after one of those would count as 0 days later.
    public func days(from: Date, to: Date) -> Int {
        func noon(_ date: Date) -> Date {
            var parts = calendar.dateComponents([.year, .month, .day], from: date)
            parts.hour = 12
            return calendar.date(from: parts)!
        }
        return calendar.dateComponents([.day], from: noon(from), to: noon(to)).day!
    }

    private static func noon(_ text: String, _ calendar: Calendar) -> Date? {
        let parts = text.prefix(10).split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        let components = DateComponents(year: parts[0], month: parts[1], day: parts[2], hour: 12)
        guard let date = calendar.date(from: components),
              calendar.dateComponents([.year, .month, .day], from: date)
                == DateComponents(year: parts[0], month: parts[1], day: parts[2])
        else { return nil }
        return date
    }
}

public extension Calendar {
    /// Plan dates are Gregorian whatever calendar the phone is set to.
    static var plan: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .current
        return calendar
    }
}

/// The plan the runner is in now (nearest race first), else the next one to start.
/// For two plans with the same race date, the first in `plans` wins. The website
/// passes the newest plan first.
public func activeSchedule(
    in plans: [TrainingPlan], now: Date = .now, calendar: Calendar = .plan
) -> Schedule? {
    let open = plans.compactMap { Schedule($0, calendar: calendar) }
        .filter { $0.daysToRace(now: now) >= 0 }
        .sorted { $0.raceDay < $1.raceDay }
    return open.first { if case .active = $0.status(now: now) { true } else { false } } ?? open.first
}
