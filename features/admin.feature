@admin
Feature: Admin - system users
  As an admin
  I want to manage who can log in
  So that every employee has the right access

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: Search system users by username and role
    Given an employee with an ESS login exists
    When I search system users for that username and the role "ESS"
    Then the results show that user with the role "ESS"
    And the results show "(1) Record Found"

  @regression
  Scenario: Search for a username that does not exist
    When I search system users for a username that does not exist
    Then the results show "No Records Found"

  @regression
  Scenario: Add a system user for a new employee, then delete it
    Given an employee exists
    When I add a system user for that employee with the role "ESS"
    And I search system users for that username and the role "ESS"
    Then the results show that user with the role "ESS"
    When I delete that system user
    Then I see the success message "Successfully Deleted"
    When I search system users for that username
    Then the results show "No Records Found"
