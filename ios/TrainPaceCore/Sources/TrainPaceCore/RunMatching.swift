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
    /// still counts. Workouts without a distance are left for the runner to tick.
    /// `skipping` holds workouts the runner unticked by hand.
    func completions(from runs: [RecordedRun], skipping: Set<String> = []) -> [String: Date] {
        var result: [String: Date] = [:]
        for item in workouts where !item.isDone && !skipping.contains(item.id) {
            guard let planned = plan.distanceKm(for: item.workout) else { continue }
            let sameDay = withoutCopies(runs.filter { calendar.isDate($0.start, inSameDayAs: item.date) })
            guard let end = sameDay.map(\.end).max() else { continue }
            let total = sameDay.reduce(0) { $0 + $1.distanceKm }
            if total >= planned * Self.matchThreshold {
                result[item.id] = end
            }
        }
        return result
    }

    /// Two apps can each save the same run to Apple Health. Of runs that overlap
    /// in time, only the longest counts.
    private func withoutCopies(_ runs: [RecordedRun]) -> [RecordedRun] {
        var kept: [RecordedRun] = []
        for run in runs.sorted(by: { $0.distanceKm > $1.distanceKm })
        where !kept.contains(where: { $0.start < run.end && run.start < $0.end }) {
            kept.append(run)
        }
        return kept
    }
}
