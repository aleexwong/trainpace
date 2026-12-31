import SwiftUI

struct RootView: View {
    @Environment(AppModel.self) private var model
    @State private var tab = ProcessInfo.processInfo.arguments.contains("-planTab") ? "plan" : "today"

    var body: some View {
        @Bindable var model = model
        Group {
            switch model.phase {
            case .loading: ProgressView()
            case .signedOut: SignInView()
            case .ready:
                if let schedule = model.schedule {
                    TabView(selection: $tab) {
                        TodayView(schedule: schedule)
                            .tabItem { Label("Today", systemImage: "figure.run") }.tag("today")
                        PlanView(schedule: schedule)
                            .tabItem { Label("Plan", systemImage: "calendar") }.tag("plan")
                        SettingsView()
                            .tabItem { Label("Settings", systemImage: "gearshape") }.tag("settings")
                    }
                } else {
                    NoPlanView()
                }
            }
        }
        .alert(
            model.errorMessage ?? "",
            isPresented: Binding(get: { model.errorMessage != nil }, set: { if !$0 { model.errorMessage = nil } })
        ) { Button("OK") {} }
    }
}

private struct NoPlanView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        ContentUnavailableView {
            Label("No training plan", systemImage: "calendar")
        } description: {
            Text("Create a plan on trainpace.com and save it. It will appear here.")
        } actions: {
            Link("Create a plan", destination: URL(string: "https://trainpace.com/plan")!)
                .buttonStyle(.borderedProminent)
            Button("Sign out") { model.signOut() }
        }
    }
}
