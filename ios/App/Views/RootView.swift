import SwiftUI

extension Color {
    /// Fill for the primary button. White text on the accent colour is only 3.8:1.
    static let buttonFill = Color(red: 0x04 / 255, green: 0x78 / 255, blue: 0x57 / 255)
}

struct RootView: View {
    @Environment(AppModel.self) private var model
    @State private var tab = ProcessInfo.processInfo.arguments.contains("-planTab") ? "plan" : "today"

    var body: some View {
        @Bindable var model = model
        Group {
            switch model.phase {
            case .loading:
                if let message = model.loadError { LoadErrorView(message: message) } else { ProgressView() }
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
        .onChange(of: model.phase) { _, phase in
            if phase == .signedOut { tab = "today" }
        }
        .alert(
            model.errorMessage ?? "",
            isPresented: Binding(get: { model.errorMessage != nil }, set: { if !$0 { model.errorMessage = nil } })
        ) { Button("OK") {} }
    }
}

private struct LoadErrorView: View {
    @Environment(AppModel.self) private var model
    let message: String

    var body: some View {
        ContentUnavailableView {
            Label(message, systemImage: "exclamationmark.triangle")
        } actions: {
            Button("Try again") { model.retry() }
                .buttonStyle(.borderedProminent)
                .tint(Color.buttonFill)
            Button { model.signOut() } label: {
                Text("Sign out").frame(minWidth: 44, minHeight: 44)
            }
        }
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
                .tint(Color.buttonFill)
            Button { model.signOut() } label: {
                Text("Sign out").frame(minWidth: 44, minHeight: 44)
            }
        }
    }
}
