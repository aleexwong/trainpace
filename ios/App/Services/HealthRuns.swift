import Foundation
import HealthKit
import TrainPaceCore

/// Reads recorded runs from Apple Health.
struct HealthRuns {
    private let store = HKHealthStore()

    static var isAvailable: Bool { HKHealthStore.isHealthDataAvailable() }

    /// iOS never says whether the runner allowed reading. A refusal just looks
    /// like an empty list of runs.
    func requestAccess() async throws {
        try await store.requestAuthorization(
            toShare: [], read: [HKObjectType.workoutType(), HKQuantityType(.distanceWalkingRunning)]
        )
    }

    func runs(since start: Date) async throws -> [RecordedRun] {
        let query = HKSampleQueryDescriptor(
            predicates: [.workout(NSCompoundPredicate(andPredicateWithSubpredicates: [
                HKQuery.predicateForWorkouts(with: .running),
                HKQuery.predicateForSamples(withStart: start, end: nil),
            ]))],
            sortDescriptors: [SortDescriptor(\.startDate)]
        )
        return try await query.result(for: store).map { workout in
            // Some apps save only the total, without the distance samples that
            // the statistics are made from.
            let distance = workout.statistics(for: HKQuantityType(.distanceWalkingRunning))?.sumQuantity()
                ?? workout.totalDistance
            return RecordedRun(
                start: workout.startDate, end: workout.endDate,
                distanceKm: (distance?.doubleValue(for: .meter()) ?? 0) / 1000
            )
        }
    }
}
