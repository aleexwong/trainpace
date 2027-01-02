import Foundation

private let kmPerMile = 1.609344

public enum DistanceUnit: String, CaseIterable, Sendable {
    case km, mi

    public static var deviceDefault: DistanceUnit {
        Locale.current.measurementSystem == .metric ? .km : .mi
    }

    /// Plans are stored in km. This converts for display only.
    public func format(km: Double) -> String {
        let value = self == .mi ? km / kmPerMile : km
        let text = String(format: "%.1f", value)
        return "\(text.hasSuffix(".0") ? String(text.dropLast(2)) : text) \(rawValue)"
    }
}

/// A target pace in seconds per km.
public struct PaceRange: Hashable, Sendable {
    public let fast: Int
    public let slow: Int

    /// Reads "6:49–7:23" or "10:58-11:53 min/miles". Returns nil for text that
    /// isn't a possible running pace, with the limits of importedPaceToKm in
    /// plan-math.ts.
    public init?(_ text: String, perMile: Bool = false) {
        let isPerMile = perMile || text.range(of: #"/\s*mi"#, options: [.regularExpression, .caseInsensitive]) != nil
        let seconds = text.matches(of: #/(\d{1,2}):(\d{2})/#).map { match -> Int in
            let total = Double(Int(match.1)! * 60 + Int(match.2)!)
            return Int((isPerMile ? total / kmPerMile : total).rounded())
        }
        guard let fast = seconds.prefix(2).min(), let slow = seconds.prefix(2).max(),
              fast >= 100, slow <= 1200 else { return nil }
        self.fast = fast
        self.slow = slow
    }

    public func format(_ unit: DistanceUnit) -> String {
        func clock(_ perKm: Int) -> String {
            let total = unit == .mi ? Int((Double(perKm) * kmPerMile).rounded()) : perKm
            return String(format: "%d:%02d", total / 60, total % 60)
        }
        let range = fast == slow ? clock(fast) : "\(clock(fast))–\(clock(slow))"
        return "\(range) /\(unit.rawValue)"
    }

    /// Metres per second, slowest to fastest.
    public var speed: ClosedRange<Double> { 1000 / Double(slow) ... 1000 / Double(fast) }
}

public extension TrainingPlan {
    func pace(for type: WorkoutType) -> PaceRange? {
        let text: String? = switch type {
        case .easy: paces.easy
        case .long: paces.long
        case .tempo: paces.tempo
        case .interval: paces.interval
        case .recovery: paces.recovery
        case .rest, .race: nil
        }
        guard let text else { return nil }
        // Old plans kept the unit on every pace except recovery, which follows
        // the easy pace. See displayPlanPaces in planUnits.ts.
        let easyPerMile = paces.easy?.range(of: #"/\s*mi"#, options: [.regularExpression, .caseInsensitive]) != nil
        return PaceRange(text, perMile: easyPerMile && !text.contains("/"))
    }
}
