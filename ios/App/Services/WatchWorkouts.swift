import Foundation
import HealthKit
import TrainPaceCore
import WorkoutKit

/// Adds planned runs to the Workout app on Apple Watch.
struct WatchWorkouts {
    static var isAvailable: Bool { WorkoutScheduler.isSupported }

    enum Failure: LocalizedError {
        case notAllowed
        var errorDescription: String? {
            "TrainPace isn't allowed to add workouts. You can change this in the Watch app, under Workout."
        }
    }

    /// Replaces the runs TrainPace sent before, so sending twice never leaves
    /// two copies of a workout.
    func send(_ workouts: [ScheduledWorkout], from schedule: Schedule, unit: DistanceUnit) async throws {
        let scheduler = WorkoutScheduler.shared
        guard await scheduler.requestAuthorization() == .authorized else { throw Failure.notAllowed }
        // WorkoutKit reads dates in the phone's own calendar, which may not be
        // Gregorian like the plan's.
        var calendar = Calendar.current
        calendar.timeZone = schedule.calendar.timeZone
        await scheduler.removeAllWorkouts()
        for item in workouts {
            var when = calendar.dateComponents([.era, .year, .month, .day], from: item.date)
            when.hour = 7
            await scheduler.schedule(WorkoutPlan(.custom(workout(item, schedule.plan, unit))), at: when)
        }
    }

    private func workout(_ item: ScheduledWorkout, _ plan: TrainingPlan, _ unit: DistanceUnit) -> CustomWorkout {
        let goal: WorkoutGoal = if let km = plan.distanceKm(for: item.workout) {
            .distance(unit == .mi ? km / 1.609344 : km, unit == .mi ? .miles : .kilometers)
        } else if item.workout.durationMin > 0 {
            .time(item.workout.durationMin, .minutes)
        } else {
            .open
        }
        var step = WorkoutStep(goal: goal)
        // Tempo and interval runs include easy running, and the plan doesn't
        // say how much. A pace alert for the whole run would be wrong there.
        if [.easy, .long, .recovery].contains(item.workout.type), let pace = plan.pace(for: item.workout.type) {
            step.alert = SpeedRangeAlert.speed(paceWindow(pace), unit: .metersPerSecond)
        }
        return CustomWorkout(
            activity: .running, location: .outdoor, displayName: item.workout.label,
            blocks: [IntervalBlock(steps: [IntervalStep(.work, step: step)], iterations: 1)]
        )
    }

    /// Gives a single target pace ten seconds of room on each side.
    private func paceWindow(_ pace: PaceRange) -> ClosedRange<Double> {
        guard pace.fast == pace.slow else { return pace.speed }
        return 1000 / Double(pace.slow + 10) ... 1000 / Double(pace.fast - 10)
    }
}
