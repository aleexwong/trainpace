import SwiftUI
import TrainPaceCore

struct PlanView: View {
    @Environment(AppModel.self) private var model
    let schedule: Schedule
    /// The plan and week already scrolled to, so a tab switch keeps the position.
    @State private var scrolledTo: String?

    var body: some View {
        NavigationStack {
            ScrollViewReader { proxy in
                List(schedule.plan.weeks, id: \.weekNumber) { week in
                    let runs = schedule.workouts(inWeek: week.weekNumber)
                    Section("Week \(week.weekNumber), \(week.phase)") {
                        if runs.isEmpty { Text("No runs").foregroundStyle(.secondary) }
                        ForEach(runs) { WorkoutRow(item: $0) }
                    }
                    .id(week.weekNumber)
                }
                .listStyle(.plain)
                .onAppear {
                    guard case .active(let week) = schedule.status(now: model.now) else { return }
                    let key = "\(schedule.plan.id):\(week)"
                    guard key != scrolledTo else { return }
                    scrolledTo = key
                    proxy.scrollTo(week, anchor: .top)
                }
            }
            .navigationTitle(schedule.plan.name)
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}
