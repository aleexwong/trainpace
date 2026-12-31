import SwiftUI
import TrainPaceCore

struct PlanView: View {
    @Environment(AppModel.self) private var model
    let schedule: Schedule

    var body: some View {
        NavigationStack {
            ScrollViewReader { proxy in
                List(schedule.plan.weeks, id: \.weekNumber) { week in
                    Section("Week \(week.weekNumber), \(week.phase)") {
                        ForEach(schedule.workouts(inWeek: week.weekNumber)) { WorkoutRow(item: $0) }
                    }
                    .id(week.weekNumber)
                }
                .listStyle(.plain)
                .onAppear {
                    if case .active(let week) = schedule.status(now: model.now) {
                        proxy.scrollTo(week, anchor: .top)
                    }
                }
            }
            .navigationTitle(schedule.plan.name)
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}
