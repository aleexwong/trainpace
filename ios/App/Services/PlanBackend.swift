import Foundation
import TrainPaceCore

enum BackendEvent {
    case signedOut
    case plans([TrainingPlan])
    case failed(String)
}

/// Where plans come from: Firestore, or sample data in debug builds.
@MainActor
protocol PlanBackend: AnyObject {
    func start(_ onEvent: @escaping @MainActor (BackendEvent) -> Void)
    func signIn(email: String, password: String) async throws
    func resetPassword(email: String) async throws
    func signOut() throws
    /// Pass nil to mark the workouts as not done.
    func setCompleted(_ changes: [String: Date?], planID: String)
}
