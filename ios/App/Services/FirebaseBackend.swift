import FirebaseAuth
import FirebaseCore
import FirebaseFirestore
import Foundation
import OSLog
import TrainPaceCore

@MainActor
final class FirebaseBackend: PlanBackend {
    static var isConfigured: Bool {
        Bundle.main.url(forResource: "GoogleService-Info", withExtension: "plist") != nil
    }

    private let logger = Logger(subsystem: "com.trainpace.app", category: "plans")
    private var listener: ListenerRegistration?
    private var onEvent: (@MainActor (BackendEvent) -> Void)?
    private var collection: CollectionReference { Firestore.firestore().collection("user_training_plans") }

    func start(_ onEvent: @escaping @MainActor (BackendEvent) -> Void) {
        self.onEvent = onEvent
        FirebaseApp.configure()
        // Firebase calls these listeners on the main thread.
        _ = Auth.auth().addStateDidChangeListener { [weak self] _, user in
            MainActor.assumeIsolated { self?.userChanged(user?.uid) }
        }
    }

    private func userChanged(_ uid: String?) {
        listener?.remove()
        listener = nil
        guard let uid else {
            onEvent?(.signedOut)
            return
        }
        // Same query as the website's dashboard, so firestore.rules allow it.
        listener = collection.whereField("userId", isEqualTo: uid).addSnapshotListener { [weak self] snapshot, error in
            MainActor.assumeIsolated {
                guard let self else { return }
                if let snapshot {
                    self.onEvent?(.plans(snapshot.documents.compactMap(self.decode)))
                } else {
                    self.logger.error("Plans listener failed: \(String(describing: error))")
                    self.onEvent?(.failed("Couldn't load your plans. Check your connection and try again."))
                }
            }
        }
    }

    private func decode(_ document: QueryDocumentSnapshot) -> TrainingPlan? {
        do {
            var plan = try document.data(as: TrainingPlan.self)
            plan.id = document.documentID
            return plan
        } catch {
            logger.error("Can't read plan \(document.documentID): \(error)")
            return nil
        }
    }

    func signIn(email: String, password: String) async throws {
        try await Auth.auth().signIn(withEmail: email, password: password)
    }

    func resetPassword(email: String) async throws {
        try await Auth.auth().sendPasswordReset(withEmail: email)
    }

    func signOut() throws { try Auth.auth().signOut() }

    /// Writes one key per workout, as the website does, so ticks made on two
    /// devices merge. The listener shows the change at once, keeps it while
    /// offline, and puts the old value back if the server refuses it.
    func setCompleted(_ changes: [String: Date?], planID: String) {
        var fields: [AnyHashable: Any] = [:]
        for (key, date) in changes {
            fields[FieldPath(["completedWorkouts", key])] = date.map {
                $0.formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true)) as Any
            } ?? FieldValue.delete()
        }
        collection.document(planID).updateData(fields) { [weak self] error in
            guard let error else { return }
            MainActor.assumeIsolated {
                self?.logger.error("Saving progress failed: \(error)")
                self?.onEvent?(.failed("Couldn't save that change. Try again."))
            }
        }
    }
}
