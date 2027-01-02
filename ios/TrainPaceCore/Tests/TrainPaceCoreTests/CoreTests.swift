import XCTest
@testable import TrainPaceCore

final class CoreTests: XCTestCase {
    // New York changes its clocks, so date bugs around that show up here.
    let calendar: Calendar = {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "America/New_York")!
        return c
    }()

    func at(_ y: Int, _ m: Int, _ d: Int, _ h: Int = 12) -> Date {
        calendar.date(from: DateComponents(year: y, month: m, day: d, hour: h))!
    }

    func plan(
        race: String = "2026-12-22", weeks: Int = 6, done: [String: String]? = nil,
        paces: PlanPaces = PlanPaces(easy: "5:30–6:00", tempo: "4:40", interval: "4:10", long: "5:40", recovery: "6:20")
    ) -> TrainingPlan {
        TrainingPlan(
            id: race, name: "Test", goalRace: "Half Marathon", raceDate: race, totalWeeks: weeks,
            weeks: (1...weeks).map { n in
                TrainingWeek(weekNumber: n, phase: "Base Building", days: [
                    TrainingDay(day: .mon, workout: Workout(type: .rest, label: "Rest", description: "", durationMin: 0, distanceKm: nil)),
                    TrainingDay(day: .tue, workout: Workout(type: .easy, label: "Easy Run", description: "", durationMin: 60, distanceKm: 10)),
                    TrainingDay(day: .sun, workout: Workout(type: .long, label: "Long Run", description: "", durationMin: 90, distanceKm: 16)),
                ])
            },
            paces: paces, completedWorkouts: done
        )
    }

    // MARK: Decoding

    func testDecodesAWebsiteDocument() throws {
        let json = """
        {"id":"p1","userId":"u","name":"Half","goalRace":"Half Marathon","raceDate":"2026-12-22",
         "fitnessLevel":"beginner","totalWeeks":1,"createdAt":{"seconds":1},
         "weeks":[{"weekNumber":1,"phase":"Race Week","totalKm":5,"weeklyFocus":"Rest",
           "days":[{"day":"Tue","workout":{"type":"race","label":"Race Day","description":"Go","durationMin":120,"distanceKm":21.1}},
                   {"day":"Wed","workout":{"type":"rest","label":"Rest","description":"","durationMin":0}}]}],
         "paces":{"easy":"6:03–7:14","tempo":"5:00","interval":"4:30","long":"6:20","recovery":"7:00"},
         "completedWorkouts":{"1:Tue":"2026-12-22T15:00:00.000Z"}}
        """
        let plan = try JSONDecoder().decode(TrainingPlan.self, from: Data(json.utf8))
        let schedule = try XCTUnwrap(Schedule(plan, calendar: calendar))
        XCTAssertEqual(schedule.workouts.map(\.id), ["1:Tue"])
        XCTAssertTrue(schedule.workouts[0].isDone)
    }

    func testDecodesADocumentWithoutAnID() throws {
        let json = """
        {"name":"5K","goalRace":"5K","raceDate":"2026-12-22","totalWeeks":8,"weeks":[],
         "paces":{"easy":"7:00","tempo":"6:00","interval":"5:30","long":"7:30","recovery":"7:30"}}
        """
        let plan = try JSONDecoder().decode(TrainingPlan.self, from: Data(json.utf8))
        XCTAssertEqual(plan.id, "")
        XCTAssertEqual(plan.totalWeeks, 8)
        XCTAssertNil(plan.completedWorkouts)
    }

    // MARK: Dates

    func testCountsDaysWhenAClockChangeSkipsMidnight() throws {
        // In Chile, 8 September 2024 started at 01:00.
        var chile = Calendar(identifier: .gregorian)
        chile.timeZone = try XCTUnwrap(TimeZone(identifier: "America/Santiago"))
        let schedule = try XCTUnwrap(Schedule(plan(race: "2024-09-29", weeks: 4), calendar: chile))
        func september(_ day: Int) throws -> Date {
            try XCTUnwrap(chile.date(from: DateComponents(year: 2024, month: 9, day: day, hour: 9)))
        }
        XCTAssertEqual(schedule.days(from: try september(8), to: try september(9)), 1)
        XCTAssertEqual(schedule.days(from: try september(9), to: try september(8)), -1)
        XCTAssertEqual(schedule.daysToRace(now: try september(8)), 21)
    }

    func testRaceDayLandsOnTheRaceDateForEveryWeekday() throws {
        for (index, day) in RunDay.allCases.enumerated() {
            var p = plan(race: "2026-12-\(21 + index)")
            p.weeks[5].days = [TrainingDay(day: day, workout: Workout(type: .race, label: "Race Day", description: "", durationMin: 0, distanceKm: 21.1))]
            let schedule = try XCTUnwrap(Schedule(p, calendar: calendar))
            XCTAssertEqual(schedule.workouts.last?.date, at(2026, 12, 21 + index), "\(day)")
            XCTAssertEqual(schedule.start, at(2026, 11, 16, 0))
        }
    }

    func testDatesStayOnTheSameDayAcrossAClockChange() throws {
        // Clocks go forward on 14 March 2027.
        let schedule = try XCTUnwrap(Schedule(plan(race: "2027-03-29", weeks: 4), calendar: calendar))
        XCTAssertEqual(schedule.workouts.first?.date, at(2027, 3, 9))
        XCTAssertEqual(schedule.workout(on: at(2027, 3, 14, 23))?.id, "1:Sun")
        XCTAssertEqual(schedule.days(from: at(2027, 3, 13), to: at(2027, 3, 15)), 2)
        XCTAssertEqual(schedule.status(now: at(2027, 3, 15, 0)), .active(weekNumber: 2))
    }

    func testStatus() throws {
        let schedule = try XCTUnwrap(Schedule(plan(), calendar: calendar))
        XCTAssertEqual(schedule.status(now: at(2026, 11, 13, 22)), .beforeStart(daysUntilStart: 3))
        XCTAssertEqual(schedule.status(now: at(2026, 11, 16, 0)), .active(weekNumber: 1))
        XCTAssertEqual(schedule.status(now: at(2026, 12, 22, 23)), .active(weekNumber: 6))
        XCTAssertEqual(schedule.status(now: at(2026, 12, 23, 0)), .finished)
    }

    func testRejectsUnreadableRaceDates() {
        for race in ["", "invalid", "2026-02-31", "2026-12"] {
            XCTAssertNil(Schedule(plan(race: race), calendar: calendar), race)
        }
    }

    func testNextWorkoutSkipsTodayAndDoneRuns() throws {
        let schedule = try XCTUnwrap(Schedule(plan(done: ["1:Sun": "x"]), calendar: calendar))
        XCTAssertEqual(schedule.nextWorkout(after: at(2026, 11, 17))?.id, "2:Tue")
    }

    func testActivePlanPrefersTheOneInProgress() {
        let now = at(2026, 12, 1)
        let past = plan(race: "2026-11-01"), current = plan(), later = plan(race: "2027-06-06")
        XCTAssertEqual(activeSchedule(in: [later, past, current], now: now, calendar: calendar)?.plan.id, current.id)
        XCTAssertEqual(activeSchedule(in: [later, past], now: now, calendar: calendar)?.plan.id, later.id)
        XCTAssertNil(activeSchedule(in: [past], now: now, calendar: calendar))
    }

    func testActivePlanKeepsTheGivenOrderForTheSameRaceDate() {
        var newest = plan(), older = plan()
        newest.id = "newest"
        older.id = "older"
        XCTAssertEqual(activeSchedule(in: [newest, older], now: at(2026, 12, 1), calendar: calendar)?.plan.id, "newest")
    }

    // MARK: Units (same values as planUnits.test.ts)

    func testDistances() {
        XCTAssertEqual(DistanceUnit.mi.format(km: 16.1), "10 mi")
        XCTAssertEqual(DistanceUnit.mi.format(km: 5), "3.1 mi")
        XCTAssertEqual(DistanceUnit.km.format(km: 16.1), "16.1 km")
    }

    func testPaces() {
        XCTAssertEqual(PaceRange("5:00")?.format(.mi), "8:03 /mi")
        XCTAssertEqual(PaceRange("5:00–6:00")?.format(.mi), "8:03–9:39 /mi")
        XCTAssertEqual(PaceRange("6:00-6:30 min/km")?.format(.km), "6:00–6:30 /km")
        XCTAssertEqual(PaceRange("8:03-8:03 min/mi")?.format(.km), "5:00 /km")
        XCTAssertEqual(PaceRange("2:10-2:20 min/km")?.format(.km), "2:10–2:20 /km")
        XCTAssertEqual(PaceRange("1:45")?.format(.km), "1:45 /km")
        for bad in ["1:39", "0:28-0:31 min/km", "fast", "25:00"] { XCTAssertNil(PaceRange(bad), bad) }
    }

    func testOldPlansSavedInMilesAreNotConvertedTwice() {
        let old = plan(paces: PlanPaces(
            easy: "8:03-9:39 min/miles", tempo: "8:03-8:03 min/miles", interval: "8:03-8:03 min/miles",
            long: "8:03-9:39 min/miles", recovery: "8:33"
        ))
        XCTAssertEqual(old.pace(for: .easy)?.format(.mi), "8:03–9:39 /mi")
        XCTAssertEqual(old.pace(for: .recovery)?.format(.km), "5:19 /km")
        XCTAssertNil(old.pace(for: .race))
    }

    // MARK: Matching recorded runs

    func run(_ day: Int, km: Double, hour: Int = 7) -> RecordedRun {
        RecordedRun(start: at(2026, 11, day, hour), end: at(2026, 11, day, hour + 1), distanceKm: km)
    }

    func testRunsCompleteTheWorkoutOnTheirDay() throws {
        let schedule = try XCTUnwrap(Schedule(plan(), calendar: calendar))
        // Tuesday 17 November is a 10 km run.
        XCTAssertEqual(schedule.completions(from: [run(17, km: 9.8)]), ["1:Tue": at(2026, 11, 17, 8)])
        XCTAssertEqual(schedule.completions(from: [run(17, km: 3)]), [:])
        XCTAssertEqual(schedule.completions(from: [run(18, km: 10)]), [:])
        XCTAssertEqual(
            schedule.completions(from: [run(17, km: 3), run(17, km: 5, hour: 18)]),
            ["1:Tue": at(2026, 11, 17, 19)]
        )
    }

    func testRunsNeverOverrideDoneOrUntickedWorkouts() throws {
        let done = try XCTUnwrap(Schedule(plan(done: ["1:Tue": "x"]), calendar: calendar))
        XCTAssertEqual(done.completions(from: [run(17, km: 10)]), [:])
        let open = try XCTUnwrap(Schedule(plan(), calendar: calendar))
        XCTAssertEqual(open.completions(from: [run(17, km: 10)], skipping: ["1:Tue"]), [:])
    }

    func testARunSavedByTwoAppsCountsOnce() throws {
        let schedule = try XCTUnwrap(Schedule(plan(), calendar: calendar))
        XCTAssertEqual(schedule.completions(from: [run(17, km: 5), run(17, km: 5.1)]), [:])
        XCTAssertEqual(
            schedule.completions(from: [run(17, km: 5), run(17, km: 5.1), run(17, km: 2, hour: 18)]),
            ["1:Tue": at(2026, 11, 17, 19)]
        )
    }

    func testAShortRunDoesNotCompleteRaceDay() throws {
        // The website saves race day with distanceKm 0. This race is a half marathon.
        var p = plan(race: "2026-11-22", weeks: 1)
        p.weeks[0].days = [TrainingDay(day: .sun, workout: Workout(type: .race, label: "Race Day", description: "", durationMin: 0, distanceKm: 0))]
        let schedule = try XCTUnwrap(Schedule(p, calendar: calendar))
        XCTAssertEqual(schedule.completions(from: [run(22, km: 2)]), [:])
        XCTAssertEqual(schedule.completions(from: [run(22, km: 21.3)]), ["1:Sun": at(2026, 11, 22, 8)])
    }

    func testAMovedWorkoutMatchesRunsOnItsNewDay() throws {
        var p = plan()
        p.weeks[0].days[1].day = .wed
        let schedule = try XCTUnwrap(Schedule(p, calendar: calendar))
        XCTAssertEqual(schedule.completions(from: [run(17, km: 10)]), [:])
        XCTAssertEqual(schedule.completions(from: [run(18, km: 10)]), ["1:Wed": at(2026, 11, 18, 8)])
    }

    // MARK: Widget store

    func testSharedPlanRoundTrip() throws {
        let defaults = try XCTUnwrap(UserDefaults(suiteName: "CoreTests"))
        defer { defaults.removePersistentDomain(forName: "CoreTests") }
        let store = SharedStore(defaults: defaults)
        store.plan = plan()
        XCTAssertEqual(store.plan, plan())
        store.plan = nil
        XCTAssertNil(store.plan)
    }

    func testMarkingTodayDoneOutsideTheApp() throws {
        let defaults = try XCTUnwrap(UserDefaults(suiteName: "CoreTestsPending"))
        defer { defaults.removePersistentDomain(forName: "CoreTestsPending") }
        let store = SharedStore(defaults: defaults)
        XCTAssertNil(store.markTodayDone(now: at(2026, 11, 17), calendar: calendar))
        store.plan = plan()

        // Wednesday is a rest day. Tuesday has a run, and a second tap changes nothing.
        XCTAssertNil(store.markTodayDone(now: at(2026, 11, 18), calendar: calendar))
        XCTAssertEqual(store.pendingTicks, [])
        for _ in 1...2 {
            XCTAssertEqual(store.markTodayDone(now: at(2026, 11, 17), calendar: calendar)?.id, "1:Tue")
        }
        XCTAssertEqual(store.pendingTicks, [PendingTick(planID: plan().id, key: "1:Tue", date: at(2026, 11, 17))])
        XCTAssertEqual(store.plan?.completedWorkouts?.keys.sorted(), ["1:Tue"])
    }
}
