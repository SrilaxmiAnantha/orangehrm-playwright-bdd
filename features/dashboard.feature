@dashboard
Feature: Dashboard
  As an admin
  I want an overview page after logging in
  So that I can reach the main information quickly

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: Dashboard widgets are visible
    Then the page title is "Dashboard"
    And I see these dashboard widgets:
      | widget                   |
      | Time at Work             |
      | My Actions               |
      | Quick Launch             |
      | Buzz Latest Posts        |
      | Employees on Leave Today |

  @regression
  Scenario: Main menu shows the admin modules
    Then the main menu contains:
      | item      |
      | Admin     |
      | PIM       |
      | Leave     |
      | My Info   |
      | Directory |
      | Dashboard |
