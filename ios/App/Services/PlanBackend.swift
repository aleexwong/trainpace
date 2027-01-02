import Foundation
import TrainPaceCore

enum BackendEvent {
    case signedOut
    /// An account is signed in and its plans are on their way.
    case signedIn
    case plans([TrainingPlan])
    /// The plans couldn't be read. `.plans` can still follow.
    case loadFailed(String)
    /// A change couldn't be saved.
    case saveFailed(String)
}

/// Where plans come from: Firestore, or sample data in debug builds.
@MainActor
protocol PlanBackend: AnyObject {
    func start(_ onEvent: @escaping @MainActor (BackendEvent) -> Void)
    /// Reads the plans again after `.loadFailed`.
    func reload()
    func signIn(email: String, password: String) async throws
    func resetPassword(email: String) async throws
    func signOut() throws
    /// Pass nil to mark the workouts as not done.
    func setCompleted(_ changes: [String: Date?], planID: String)
}
