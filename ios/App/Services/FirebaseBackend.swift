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
    private var timeout: Task<Void, Never>?
    private var uid: String?
    private var onEvent: (@MainActor (BackendEvent) -> Void)?
    private var collection: CollectionReference { Firestore.firestore().collection("user_training_plans") }

    func start(_ onEvent: @escaping @MainActor (BackendEvent) -> Void) {
        self.onEvent = onEvent
        // configure() crashes without the plist.
        guard Self.isConfigured else {
            logger.fault("GoogleService-Info.plist is missing from the app")
            onEvent(.loadFailed("This version of TrainPace can't load plans. Update the app."))
            return
        }
        FirebaseApp.configure()
        // Firebase calls these listeners on the main thread.
        _ = Auth.auth().addStateDidChangeListener { [weak self] _, user in
            MainActor.assumeIsolated { self?.userChanged(user?.uid) }
        }
    }

    private func userChanged(_ uid: String?) {
        self.uid = uid
        onEvent?(uid == nil ? .signedOut : .signedIn)
        reload()
    }

    /// Firestore stops a listener for good after an error, so this adds a new one.
    func reload() {
        listener?.remove()
        listener = nil
        timeout?.cancel()
        guard let uid else { return }
        timeout = Task { [weak self] in
            try? await Task.sleep(for: .seconds(8))
            guard !Task.isCancelled else { return }
            self?.loadFailed()
        }
        // firestore.rules allow only queries for the runner's own plans. Metadata
        // changes show when the server confirms that a runner has no plans.
        listener = collection.whereField("userId", isEqualTo: uid)
            .addSnapshotListener(includeMetadataChanges: true) { [weak self] snapshot, error in
                MainActor.assumeIsolated {
                    guard let self else { return }
                    if let snapshot {
                        self.received(snapshot)
                    } else {
                        self.logger.error("Plans listener failed: \(String(describing: error))")
                        self.loadFailed()
                    }
                }
            }
    }

    private func received(_ snapshot: QuerySnapshot) {
        // Offline with nothing saved on the phone also gives an empty list. Only
        // the server can say that there are no plans.
        if snapshot.documents.isEmpty && snapshot.metadata.isFromCache { return }
        timeout?.cancel()
        // Newest first, as on the website. Sorting here keeps plans without a
        // createdAt, which an ordered query leaves out.
        let plans = snapshot.documents.sorted { created($0) > created($1) }.compactMap(decode)
        if plans.isEmpty && !snapshot.documents.isEmpty {
            onEvent?(.loadFailed("This version of TrainPace can't read your plan. Update the app."))
        } else {
            onEvent?(.plans(plans))
        }
    }

    private func loadFailed() {
        timeout?.cancel()
        onEvent?(.loadFailed("Couldn't load your plans. Check your connection and try again."))
    }

    private func created(_ document: QueryDocumentSnapshot) -> Date {
        (document.get("createdAt") as? Timestamp)?.dateValue() ?? .distantPast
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

    func signOut() throws {
        guard FirebaseApp.app() != nil else { return }
        try Auth.auth().signOut()
    }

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
                self?.onEvent?(.saveFailed("Couldn't save that change. Try again."))
            }
        }
    }
}
