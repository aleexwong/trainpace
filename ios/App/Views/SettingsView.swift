import SwiftUI
import TrainPaceCore

struct SettingsView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        NavigationStack {
            Form {
                Picker("Distance", selection: $model.unit) {
                    Text("Kilometers").tag(DistanceUnit.km)
                    Text("Miles").tag(DistanceUnit.mi)
                }
                Section { Button("Sign out", role: .destructive) { model.signOut() } }
            }
            .navigationTitle("Settings")
        }
    }
}
