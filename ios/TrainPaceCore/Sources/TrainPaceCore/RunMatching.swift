import Foundation

/// A run recorded on the phone or watch.
public struct RecordedRun: Sendable {
    public let start: Date
    public let end: Date
    public let distanceKm: Double

    public init(start: Date, end: Date, distanceKm: Double) {
        self.start = start
        self.end = end
        self.distanceKm = distanceKm
    }
}

public extension Schedule {
    /// Runs that cover this share of the planned distance count as done.
    static let matchThreshold = 0.7

    /// Workouts the recorded runs complete, with the time the last run ended.
    /// Runs on the same day are added together, so a warm-up saved on its own
    /// still counts. `skipping` holds workouts the runner unticked by hand.
    func completions(from runs: [RecordedRun], skipping: Set<String> = []) -> [String: Date] {
        var result: [String: Date] = [:]
        for item in workouts where !item.isDone && !skipping.contains(item.id) {
            let sameDay = runs.filter { calendar.isDate($0.start, inSameDayAs: item.date) }
            guard let end = sameDay.map(\.end).max() else { continue }
            let total = sameDay.reduce(0) { $0 + $1.distanceKm }
            if total > 0, total >= (item.workout.distanceKm ?? 0) * Self.matchThreshold {
                result[item.id] = end
            }
        }
        return result
    }
}
