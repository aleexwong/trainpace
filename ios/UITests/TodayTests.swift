import XCTest

final class TodayTests: XCTestCase {
    /// A run in a list: its label ends with the distance.
    private let runRow = NSPredicate(format: "label MATCHES %@", ".* [0-9.]+ (km|mi)")
    private let done = NSPredicate(format: "value == 'Done'")

    override func setUp() { continueAfterFailure = false }

    @MainActor
    private func launch(_ arguments: [String] = ["-demo"]) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = arguments
        app.launch()
        return app
    }

    @MainActor
    func testMarkingTodaysRunDoneAndNotDone() {
        let app = launch()
        let mark = app.buttons["Mark done"]
        XCTAssertTrue(mark.waitForExistence(timeout: 20))
        mark.tap()
        let markedDone = app.buttons["Done"]
        XCTAssertTrue(markedDone.waitForExistence(timeout: 5))
        markedDone.tap()
        XCTAssertTrue(mark.waitForExistence(timeout: 5))
    }

    @MainActor
    func testTickingARunInTheListShowsOnThePlanTab() {
        let app = launch()
        let row = app.buttons.matching(runRow).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 20))
        XCTAssertEqual(row.value as? String, "Not done")
        let name = row.label
        row.tap()
        expectation(for: done, evaluatedWith: row)
        waitForExpectations(timeout: 5)

        // The label has the date, so this is the same run.
        app.tabBars.buttons["Plan"].tap()
        let planRow = app.buttons[name]
        XCTAssertTrue(planRow.waitForExistence(timeout: 5))
        XCTAssertEqual(planRow.value as? String, "Done")
        planRow.tap()
        expectation(for: NSPredicate(format: "value == 'Not done'"), evaluatedWith: planRow)
        waitForExpectations(timeout: 5)
    }

    @MainActor
    func testPlanTabOpensAtTheCurrentWeek() {
        let app = launch()
        let plan = app.tabBars.buttons["Plan"]
        XCTAssertTrue(plan.waitForExistence(timeout: 20))
        plan.tap()
        // The sample plan is always in week 3.
        let current = app.staticTexts["Week 3, Base Building"]
        XCTAssertTrue(current.waitForExistence(timeout: 5))
        XCTAssertTrue(current.isHittable)
        let first = app.staticTexts["Week 1, Base Building"]
        XCTAssertFalse(first.exists && first.isHittable)
    }

    @MainActor
    func testChangingUnitsUpdatesDistancesAndIsKept() {
        var app = launch()
        choose("Kilometers", in: app)
        assertTodaysDistance(isIn: "km", app)

        app.terminate()
        app = launch()
        assertTodaysDistance(isIn: "km", app)

        // Ends in miles, the simulator's default, for the screenshots.
        choose("Miles", in: app)
        assertTodaysDistance(isIn: "mi", app)
    }

    @MainActor
    private func choose(_ unit: String, in app: XCUIApplication) {
        let settings = app.tabBars.buttons["Settings"]
        XCTAssertTrue(settings.waitForExistence(timeout: 20))
        settings.tap()
        let picker = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Distance'")).firstMatch
        XCTAssertTrue(picker.waitForExistence(timeout: 5))
        picker.tap()
        let option = app.buttons[unit]
        XCTAssertTrue(option.waitForExistence(timeout: 5))
        option.tap()
        app.tabBars.buttons["Today"].tap()
    }

    /// The sample plan has a run every day, so Today always shows a distance.
    @MainActor
    private func assertTodaysDistance(isIn unit: String, _ app: XCUIApplication) {
        let distance = app.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "[0-9.]+ \(unit)"))
        XCTAssertTrue(distance.firstMatch.waitForExistence(timeout: 20))
    }

    @MainActor
    func testRunMarkedDoneFromTheWidgetIsSaved() {
        XCTAssertTrue(launch(["-demo", "-widgetTick"]).buttons["Done"].waitForExistence(timeout: 20))
    }

    @MainActor
    func testTryingAgainAfterALoadError() {
        let app = launch(["-demo", "-loadError"])
        let retry = app.buttons["Try again"]
        XCTAssertTrue(retry.waitForExistence(timeout: 20))
        XCTAssertFalse(app.staticTexts["No training plan"].exists)
        retry.tap()
        XCTAssertTrue(app.buttons["Mark done"].waitForExistence(timeout: 5))
    }

    @MainActor
    func testSigningInAndOut() {
        let app = launch(["-demo", "-signedOut"])
        let email = app.textFields["Email"]
        XCTAssertTrue(email.waitForExistence(timeout: 20))
        XCTAssertFalse(app.buttons["Sign in"].isEnabled)
        email.tap()
        email.typeText("runner@example.com")
        app.secureTextFields["Password"].tap()
        app.secureTextFields["Password"].typeText("long-enough-password")
        app.buttons["Sign in"].tap()
        app.tabBars.buttons["Settings"].tap()
        app.buttons["Sign out"].tap()
        XCTAssertTrue(email.waitForExistence(timeout: 5))
    }
}
