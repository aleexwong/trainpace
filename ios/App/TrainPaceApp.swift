import SwiftUI

@main
struct TrainPaceApp: App {
    @State private var model = AppModel(backend: makeBackend())
    @Environment(\.scenePhase) private var scenePhase

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .onChange(of: scenePhase) { _, phase in
                    if phase == .active { model.refresh() }
                }
        }
    }

    private static func makeBackend() -> PlanBackend {
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-demo") || !FirebaseBackend.isConfigured {
            return DemoBackend()
        }
        #endif
        return FirebaseBackend()
    }
}
