import XCTest

final class TodayTests: XCTestCase {
    override func setUp() { continueAfterFailure = false }

    @MainActor
    func testMarkingTodaysRunDoneAndNotDone() {
        let app = XCUIApplication()
        app.launchArguments = ["-demo"]
        app.launch()
        let mark = app.buttons["Mark done"]
        XCTAssertTrue(mark.waitForExistence(timeout: 20))
        mark.tap()
        let done = app.buttons["Done"]
        XCTAssertTrue(done.waitForExistence(timeout: 5))
        done.tap()
        XCTAssertTrue(mark.waitForExistence(timeout: 5))
    }

    @MainActor
    func testSigningInAndOut() {
        let app = XCUIApplication()
        app.launchArguments = ["-demo", "-signedOut"]
        app.launch()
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
