@logout
Feature: Logout
  As a logged-in user
  I want to log out
  So that nobody else can use my session

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: User logs out from the user menu
    When I log out
    Then I see the login page

  @regression
  Scenario: A logged-out user cannot open the dashboard
    When I log out
    And I try to open the dashboard directly
    Then I see the login page
